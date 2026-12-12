import test from 'node:test';
import assert from 'node:assert/strict';
import { IOT_LINKS, IOT_NODES, ROBOT_COMPONENTS, WIRING_HARNESS } from '../data/componentsCatalog';
import {
  DEMO_ACTION_PRESETS,
  HANDSHAKE_SAFETY_NOTE,
  mapUserMessageToAction,
} from './AIActionMapper';
import { canInterruptAction, serializeActionPayload } from './EmotionEngine';
import {
  computeTotalEstimatedMassGrams,
  getCameraPreset,
  getExplodedOffset,
  resolveComponentRenderStyle,
} from './explodedLayout';
import { FACE_EXPRESSION_LIBRARY } from './FaceAnimationEngine';
import { evaluateSynchronizedPose } from './GestureController';
import {
  getIdleBaseExpression,
  IDLE_MODE_SPECS,
  pickAutonomousIdleAction,
  SLEEPY_INACTIVITY_MS,
} from './IdleBehaviorController';
import { evaluateRobotPose, SERVO_LIMITS } from './kinematics';
import {
  createReminderAction,
  createTaskCompletedAction,
  DEFAULT_REMINDERS,
} from './ReminderBehaviorController';
import { CHARGING_COMPONENTS, WIRED_CABLE_SPEC } from '../data/chargingCatalog';
import {
  CHARGING_SAFETY_REQUIREMENTS,
  computeSimulatedTelemetry,
  CONCEPTUAL_BATTERY_SPECS,
  getChargingExplodedOffset,
  getPowerFlowStages,
  shouldShowChargingDock,
  stepChargingPercent,
} from './ChargingSystemEngine';
import { SOUND_EFFECT_CATALOG } from './SoundManager';

test('catalog defines all 16 unique exploded assembly layers in order', () => {
  assert.equal(ROBOT_COMPONENTS.length, 16);
  const layers = ROBOT_COMPONENTS.map((c) => c.layerNumber);
  assert.deepEqual(
    layers,
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
  );
});

test('total estimated prototype mass falls within 300-500g design target', () => {
  const mass = computeTotalEstimatedMassGrams();
  assert.ok(mass >= 300 && mass <= 500, `Expected mass 300-500g, got ${mass}g`);
});

test('exploded offsets are zero when assembled and separated when exploded', () => {
  const assembled = getExplodedOffset('front-shell', 0);
  assert.deepEqual(assembled, [0, 0, 0]);

  const explodedFront = getExplodedOffset('front-shell', 1);
  const explodedRear = getExplodedOffset('rear-cover', 1);
  assert.ok(explodedFront[2] > 1.0, 'Front shell should explode forward (+Z)');
  assert.ok(explodedRear[2] < -1.0, 'Rear cover should explode backward (-Z)');

  const leftArm = getExplodedOffset('robotic-arms', 1, -1);
  const rightArm = getExplodedOffset('robotic-arms', 1, 1);
  assert.ok(leftArm[0] < -0.5, 'Left arm explodes along -X');
  assert.ok(rightArm[0] > 0.5, 'Right arm explodes along +X');
});

test('render visibility rules respect internal, transparent, cutaway, and isolation modes', () => {
  const internalFront = resolveComponentRenderStyle({
    id: 'front-shell',
    viewMode: 'internal',
    selectedId: null,
    isolated: false,
    showPowerFocus: false,
    showSensorFocus: false,
  });
  assert.equal(internalFront.visible, false);

  const transparentFront = resolveComponentRenderStyle({
    id: 'front-shell',
    viewMode: 'transparent',
    selectedId: null,
    isolated: false,
    showPowerFocus: false,
    showSensorFocus: false,
  });
  assert.equal(transparentFront.visible, true);
  assert.equal(transparentFront.transparent, true);
  assert.ok(transparentFront.opacity < 0.35);

  const cutawayFront = resolveComponentRenderStyle({
    id: 'front-shell',
    viewMode: 'cutaway',
    selectedId: null,
    isolated: false,
    showPowerFocus: false,
    showSensorFocus: false,
  });
  assert.equal(cutawayFront.useCutawayClip, true);

  const isolatedSelected = resolveComponentRenderStyle({
    id: 'esp32-s3-board',
    viewMode: 'external',
    selectedId: 'esp32-s3-board',
    isolated: true,
    showPowerFocus: false,
    showSensorFocus: false,
  });
  const isolatedOther = resolveComponentRenderStyle({
    id: 'front-shell',
    viewMode: 'external',
    selectedId: 'esp32-s3-board',
    isolated: true,
    showPowerFocus: false,
    showSensorFocus: false,
  });
  assert.equal(isolatedSelected.visible, true);
  assert.equal(isolatedSelected.highlighted, true);
  assert.equal(isolatedOther.visible, false);
});

test('wiring harness covers all 5 color-coded wire categories and safe battery->BMS->PDB path', () => {
  const colors = new Set(WIRING_HARNESS.map((w) => w.colorName));
  assert.deepEqual(colors, new Set(['Red', 'Black', 'Yellow', 'Blue', 'Green']));
  const hasBmsPath = WIRING_HARNESS.some((w) => w.id === 'wire-bat-bms-pos') &&
    WIRING_HARNESS.some((w) => w.id === 'wire-bms-pdb-pos');
  assert.equal(hasBmsPath, true);
});

test('IoT architecture links all refer to valid node IDs', () => {
  const ids = new Set(IOT_NODES.map((n) => n.id));
  for (const link of IOT_LINKS) {
    assert.ok(ids.has(link.from), `Missing IoT source node: ${link.from}`);
    assert.ok(ids.has(link.to), `Missing IoT target node: ${link.to}`);
  }
});

test('kinematic pose solver enforces servo limits and activates Funny Mode', () => {
  const funnyPose = evaluateRobotPose({
    time: 1.25,
    expression: 'neutral',
    gesture: 'idle',
    funnyMode: true,
    headMotion: 'idle',
    isExploded: false,
  });
  assert.equal(funnyPose.activeExpression, 'funny');
  assert.ok(
    funnyPose.headYaw >= SERVO_LIMITS.headYaw[0] &&
      funnyPose.headYaw <= SERVO_LIMITS.headYaw[1]
  );
  assert.ok(
    funnyPose.rightArm.shoulderPitch >= SERVO_LIMITS.shoulderPitch[0] &&
      funnyPose.rightArm.shoulderPitch <= SERVO_LIMITS.shoulderPitch[1]
  );

  const explodedPose = evaluateRobotPose({
    time: 2.0,
    expression: 'happy',
    gesture: 'celebrate',
    funnyMode: true,
    headMotion: 'turn',
    isExploded: true,
  });
  assert.equal(explodedPose.headYaw, 0);
  assert.equal(explodedPose.rightArm.shoulderPitch, 0);
});

test('camera presets pull back cleanly in exploded view', () => {
  const assembledCam = getCameraPreset('default', false);
  const explodedCam = getCameraPreset('default', true);
  assert.ok(explodedCam.position[2] > assembledCam.position[2]);
});

test('face expression library contains all 20 required live expressions', () => {
  assert.equal(FACE_EXPRESSION_LIBRARY.length, 20);
  const ids = new Set(FACE_EXPRESSION_LIBRARY.map((e) => e.id));
  const required = [
    'happy',
    'cute',
    'laughing',
    'sleepy',
    'sad',
    'angry',
    'confused',
    'surprised',
    'excited',
    'shy',
    'thinking',
    'listening',
    'talking',
    'sarcastic',
    'love',
    'greeting',
    'crying-laughing',
    'error',
    'low-battery',
    'celebration',
  ];
  for (const expr of required) {
    assert.ok(ids.has(expr as (typeof FACE_EXPRESSION_LIBRARY)[number]['id']), `Missing expression: ${expr}`);
  }
});

test('action demo interface exposes all 16 required buttons and safe handshake disclosure', () => {
  assert.equal(DEMO_ACTION_PRESETS.length, 16);
  const labels = DEMO_ACTION_PRESETS.map((p) => p.label);
  assert.deepEqual(labels, [
    'HELLO',
    'GOODBYE',
    'HAPPY',
    'SAD',
    'LAUGH',
    'THINK',
    'CONFUSED',
    'THUMBS-UP',
    'HANDSHAKE',
    'CELEBRATE',
    'DANCE',
    'SLEEP',
    'LISTEN',
    'TALK',
    'FUNNY MODE',
    'RESET',
  ]);
  const handshake = DEMO_ACTION_PRESETS.find((p) => p.id === 'HANDSHAKE');
  assert.ok(handshake?.command.safety_note?.includes('Simulated safe animation'));
  assert.equal(handshake?.command.safety_note, HANDSHAKE_SAFETY_NOTE);
});

test('AIActionMapper maps all required user prompts to emotionally appropriate structured JSON', () => {
  const hello = mapUserMessageToAction('Hello');
  assert.equal(hello.face_expression, 'greeting');
  assert.equal(hello.gesture, 'greeting');

  const joke = mapUserMessageToAction('Tell me a joke');
  assert.equal(joke.sound_effect, 'laughing');
  assert.equal(joke.gesture, 'laughing');

  // Sad user must receive supportive warm response, not blindly mirror sadness
  const sad = mapUserMessageToAction('I am sad');
  assert.equal(sad.emotion, 'supportive');
  assert.notEqual(sad.face_expression, 'sad');
  assert.equal(sad.gesture, 'supportive');

  const completed = mapUserMessageToAction('I completed my task');
  assert.equal(completed.face_expression, 'celebration');
  assert.equal(completed.gesture, 'celebrate');

  // Math prompt produces thinking -> happy follow-up
  const math = mapUserMessageToAction('What is 2 + 2?');
  assert.equal(math.face_expression, 'thinking');
  assert.equal(math.gesture, 'thinking');
  assert.ok(math.follow_up);
  assert.equal(math.follow_up?.face_expression, 'happy');
  assert.ok(math.follow_up?.response_text.includes('4'));

  const confused = mapUserMessageToAction("I don't understand");
  assert.equal(confused.face_expression, 'thinking');
  assert.equal(confused.head_action, 'tilt');

  const night = mapUserMessageToAction('Good night');
  assert.equal(night.face_expression, 'sleepy');
  assert.equal(night.sound_effect, 'sleepy');

  const thanks = mapUserMessageToAction('Thank you');
  assert.equal(thanks.face_expression, 'cute');
  assert.equal(thanks.head_action, 'bow');

  const json = serializeActionPayload(hello);
  assert.ok('response_text' in json && 'face_expression' in json && 'duration_ms' in json);
});

test('EmotionEngine priority rules prevent idle from interrupting speech or reminders', () => {
  assert.equal(canInterruptAction('normal', 'idle', false), false);
  assert.equal(canInterruptAction(null, 'idle', true), false);
  assert.equal(canInterruptAction('idle', 'high', false), true);
  assert.equal(canInterruptAction('normal', 'urgent', true), true);
  assert.equal(canInterruptAction('urgent', 'normal', false), false);
});

test('ReminderBehaviorController differentiates normal vs urgent reminders and celebrates completion', () => {
  const normalRem = DEFAULT_REMINDERS.find((r) => !r.urgent)!;
  const urgentRem = DEFAULT_REMINDERS.find((r) => r.urgent)!;

  const normalAction = createReminderAction(normalRem);
  assert.equal(normalAction.priority, 'high');
  assert.equal(normalAction.reminder_icon, 'bell');
  assert.equal(normalAction.sound_effect, 'reminder');

  const urgentAction = createReminderAction(urgentRem);
  assert.equal(urgentAction.priority, 'urgent');
  assert.equal(urgentAction.reminder_icon, 'urgent');
  assert.equal(urgentAction.sound_effect, 'urgent-reminder');
  assert.equal(urgentAction.voice_style_override, 'professional');

  const doneAction = createTaskCompletedAction(normalRem);
  assert.equal(doneAction.face_expression, 'celebration');
  assert.equal(doneAction.gesture, 'celebrate');
  assert.ok(doneAction.response_text.includes('Awesome! You did it!'));
});

test('IdleBehaviorController supports all 5 modes and transitions to sleepy on inactivity', () => {
  assert.equal(IDLE_MODE_SPECS.length, 5);
  assert.equal(getIdleBaseExpression('cute', 5000), 'cute');
  assert.equal(getIdleBaseExpression('cute', SLEEPY_INACTIVITY_MS + 1000), 'sleepy');

  const disabled = pickAutonomousIdleAction({
    idleMode: 'cute',
    inactiveMs: 1000,
    tickIndex: 1,
    autonomousMovements: false,
    autonomousSounds: false,
  });
  assert.equal(disabled, null);
  assert.ok(SOUND_EFFECT_CATALOG.length >= 17);
});

test('all 12+ interactive gestures stay strictly within mechanical MG90S servo limits', () => {
  const gestures = [
    'greeting',
    'goodbye',
    'happy',
    'laughing',
    'thumbs-up',
    'thinking',
    'confused',
    'sad',
    'celebrate',
    'listening',
    'dance',
    'handshake',
    'supportive',
    'reminder-point',
  ] as const;

  for (const gesture of gestures) {
    const pose = evaluateSynchronizedPose({
      time: 1.4,
      expression: 'happy',
      gesture,
      headAction: 'idle',
      funnyMode: false,
      isExploded: false,
      isSpeaking: true,
    });
    assert.ok(pose.mouthOpen > 0, `Expected speaking mouthOpen > 0 for ${gesture}`);
    for (const arm of [pose.leftArm, pose.rightArm]) {
      assert.ok(
        arm.shoulderPitch >= SERVO_LIMITS.shoulderPitch[0] &&
          arm.shoulderPitch <= SERVO_LIMITS.shoulderPitch[1],
        `shoulderPitch out of bounds for ${gesture}`
      );
      assert.ok(
        arm.elbowFlex >= SERVO_LIMITS.elbowFlex[0] &&
          arm.elbowFlex <= SERVO_LIMITS.elbowFlex[1],
        `elbowFlex out of bounds for ${gesture}`
      );
    }
  }
});

test('charging catalog defines all 17 exploded charging assembly layers in order plus USB-C cable', () => {
  assert.equal(CHARGING_COMPONENTS.length, 17);
  assert.deepEqual(
    CHARGING_COMPONENTS.map((c) => c.layerNumber),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]
  );
  assert.equal(WIRED_CABLE_SPEC.id, 'chg-usbc-cable');

  const assembled = getChargingExplodedOffset('chg-dock-tx-coil', 0);
  assert.deepEqual(assembled, [0, 0, 0]);
  const explodedCoil = getChargingExplodedOffset('chg-dock-tx-coil', 1);
  assert.ok(explodedCoil[1] > 0.15, 'Dock Tx coil should explode upward cleanly above floor');
});

test('ChargingSystemEngine enforces conceptual/simulated labels, CC-CV taper, and docked arm lock', () => {
  assert.equal(CONCEPTUAL_BATTERY_SPECS.nominalVoltageV, 3.7);
  assert.equal(CONCEPTUAL_BATTERY_SPECS.capacityMah, 2000);
  assert.ok(CHARGING_SAFETY_REQUIREMENTS.length >= 4);

  const wiredMid = computeSimulatedTelemetry({
    percentage: 50,
    chargingState: 'charging',
    dockState: 'undocked',
    activeMethod: 'wired-usbc',
  });
  assert.equal(wiredMid.isSimulated, true);
  assert.equal(wiredMid.armMovementLocked, true);
  assert.ok(wiredMid.voltageV >= 3.2 && wiredMid.voltageV <= 4.2);

  const wiredCvTaper = computeSimulatedTelemetry({
    percentage: 92,
    chargingState: 'charging',
    dockState: 'undocked',
    activeMethod: 'wired-usbc',
  });
  assert.ok(
    wiredCvTaper.chargingCurrentMa < wiredMid.chargingCurrentMa,
    'Charging current should taper during CV phase above 80%'
  );

  const wirelessDocked = computeSimulatedTelemetry({
    percentage: 60,
    chargingState: 'charging',
    dockState: 'aligned-docked',
    activeMethod: 'wireless-qi',
  });
  assert.equal(wirelessDocked.armMovementLocked, true);
  assert.ok(wirelessDocked.inputPowerW > 0);
  assert.equal(shouldShowChargingDock('wireless', false), true);
  assert.equal(shouldShowChargingDock('dock-view', false), true);

  const stepMid = stepChargingPercent({
    currentPercent: 70,
    chargingState: 'charging',
    activeMethod: 'wired-usbc',
    dtSeconds: 1,
  });
  assert.ok(stepMid.nextPercent > 70 && stepMid.reachedFull === false);
  const stepFull = stepChargingPercent({
    currentPercent: 99.5,
    chargingState: 'charging',
    activeMethod: 'wired-usbc',
    dtSeconds: 2,
  });
  assert.equal(stepFull.nextPercent, 100);
  assert.equal(stepFull.reachedFull, true);
});

test('power flow chains define exact 8-stage wired and 12-stage wireless paths without direct coil-to-battery bypass', () => {
  const wired = getPowerFlowStages('wired');
  assert.equal(wired.length, 8);
  assert.equal(wired[0].label, 'USB-C Power Adapter');
  assert.equal(wired[7].label, 'Robot Electronics');

  const wireless = getPowerFlowStages('wireless');
  assert.equal(wireless.length, 12);
  assert.equal(wireless[0].label, 'USB-C Power Adapter');
  assert.equal(wireless[11].label, 'Robot Electronics');
  assert.ok(
    wireless.some((s) => s.label.includes('Rectifier')) &&
      wireless.some((s) => s.label.includes('Protection')),
    'Wireless chain must route through Rectifier and BMS before Battery'
  );
});

test('docked arm safety lock inhibits arm gestures and body bounce while charging', () => {
  const lockedPose = evaluateSynchronizedPose({
    time: 1.5,
    expression: 'happy',
    gesture: 'dance',
    headAction: 'nod',
    funnyMode: true,
    isExploded: false,
    isSpeaking: false,
    armMovementLocked: true,
    chargingOverlay: {
      mode: 'wireless',
      percentage: 72,
    },
  });
  assert.equal(lockedPose.bodyBobY, 0);
  assert.equal(lockedPose.leftArm.shoulderPitch, -0.12);
  assert.equal(lockedPose.rightArm.shoulderPitch, -0.12);
  assert.equal(lockedPose.chargingOverlay?.percentage, 72);
});



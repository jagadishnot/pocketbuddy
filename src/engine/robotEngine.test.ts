import test from 'node:test';
import assert from 'node:assert/strict';
import { IOT_LINKS, IOT_NODES, ROBOT_COMPONENTS, WIRING_HARNESS } from '../data/componentsCatalog';
import {
  computeTotalEstimatedMassGrams,
  getCameraPreset,
  getExplodedOffset,
  resolveComponentRenderStyle,
} from './explodedLayout';
import { evaluateRobotPose, SERVO_LIMITS } from './kinematics';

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

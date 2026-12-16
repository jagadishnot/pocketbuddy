import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMomoPrototypeMassGrams,
  MOMO_DIMENSIONS,
  MOMO_HARDWARE_COMPONENTS,
} from '../data/hardwareCatalog';
import { MOMO_EMOTION_LIBRARY } from './MomoExpressionEngine';
import {
  blendMomoAnimationState,
  clampPoseTransitionMs,
  computeMomoArmWorldPoints,
  dampMomoAnimationState,
  DEFAULT_IDLE_GESTURE,
  evaluateMomoAnimationState,
  MOMO_ARM_DIMENSIONS,
  MOMO_GESTURE_LIBRARY,
  MOMO_JOINT_LIMITS,
  MOMO_LEG_LIMITS,
} from './MomoGestureEngine';
import { MOMO_SOUNDS } from './MomoSoundEngine';
import {
  evaluateMomoTail,
  MOMO_TAIL_ACTIONS,
  MOMO_TAIL_SEGMENT_COUNT,
  TAIL_SAFE_LIMITS,
} from './MomoTailAnimationEngine';
import {
  buildCuteInteractionPlan,
  buildDemoActionPlan,
  generateMomoResponsePlan,
  MOMO_CUTE_INTERACTIONS,
  MOMO_DEMO_BUTTONS,
  MOMO_PERSONALITIES,
} from './UnifiedAIResponseEngine';
import {
  applyUserReactionFeedback,
  createDefaultMomoPreferences,
  PREFERENCE_LEARNING_DISCLOSURE,
  resolveEffectiveMotionProfile,
} from './UserPreferenceLearningEngine';
import {
  base64ToBytes,
  bytesToBase64,
  computeRmsLevel,
  downsampleFloat32,
  float32ToInt16Pcm,
  int16PcmToFloat32,
  LocalVoiceActivityTracker,
} from './pcmAudioEngine';
import { mapVoiceTranscriptToMomoBehavior } from './voiceEmotionSync';
import {
  buildGeminiLiveWsUrl,
  computeReconnectDelayMs,
  describeWebSocketClose,
  isFatalVoiceErrorCode,
} from './realtimeVoiceClient';
import { detectHeyMomoWakeWord } from './wakeWordEngine';

describe('PocketBuddy AI – Momo Hardware & Spec Catalog', () => {
  it('defines all 22 conceptual internal hardware modules within 250-400g and compact ~125mm target', () => {
    assert.equal(MOMO_HARDWARE_COMPONENTS.length, 22);
    assert.ok(MOMO_DIMENSIONS.heightMm >= 105 && MOMO_DIMENSIONS.heightMm <= 155);
    assert.ok(MOMO_DIMENSIONS.widthMm >= 75 && MOMO_DIMENSIONS.widthMm <= 115);
    assert.ok(MOMO_DIMENSIONS.depthMm >= 65 && MOMO_DIMENSIONS.depthMm <= 105);
    assert.ok(MOMO_HARDWARE_COMPONENTS.some((c) => c.id === 'hw-leg-actuators'));
    const mass = computeMomoPrototypeMassGrams();
    assert.ok(
      mass >= MOMO_DIMENSIONS.targetWeightMinG && mass <= MOMO_DIMENSIONS.targetWeightMaxG,
      `Expected mass ${mass}g to fall within ${MOMO_DIMENSIONS.targetWeightMinG}-${MOMO_DIMENSIONS.targetWeightMaxG}g`
    );
  });

  it('keeps all exploded hardware component Y coordinates strictly above the studio floor (Y >= 0.08)', () => {
    for (const comp of MOMO_HARDWARE_COMPONENTS) {
      const explodedY = comp.basePosition[1] + comp.explodeOffset[1];
      assert.ok(
        explodedY >= 0.08,
        `Component ${comp.id} exploded Y (${explodedY}) must stay >= 0.08`
      );
    }
  });
});

describe('PocketBuddy AI – Momo Expression, Gesture, Tail & Sound Libraries', () => {
  it('exposes complete libraries for emotions, personalities, gestures, tail actions, sounds, and demos', () => {
    assert.equal(MOMO_EMOTION_LIBRARY.length, 25);
    assert.equal(MOMO_PERSONALITIES.length, 5);
    assert.ok(MOMO_GESTURE_LIBRARY.length >= 16);
    assert.equal(MOMO_TAIL_ACTIONS.length, 9);
    assert.equal(MOMO_SOUNDS.length, 10);
    assert.equal(MOMO_DEMO_BUTTONS.length, 8);
  });

  it('bounds all 8 mechanical tail segments strictly within safe kinematic limits across all actions', () => {
    for (const meta of MOMO_TAIL_ACTIONS) {
      const segs = evaluateMomoTail({
        action: meta.id,
        time: 1.75,
        speed: 1.5,
        range: 1.4,
        intensity: 1.4,
      });
      assert.equal(segs.length, MOMO_TAIL_SEGMENT_COUNT);
      for (const s of segs) {
        assert.ok(
          s.pitch >= TAIL_SAFE_LIMITS.pitch[0] && s.pitch <= TAIL_SAFE_LIMITS.pitch[1],
          `Pitch out of bounds for ${meta.id}: ${s.pitch}`
        );
        assert.ok(
          s.yaw >= TAIL_SAFE_LIMITS.yaw[0] && s.yaw <= TAIL_SAFE_LIMITS.yaw[1],
          `Yaw out of bounds for ${meta.id}: ${s.yaw}`
        );
        assert.ok(
          s.roll >= TAIL_SAFE_LIMITS.roll[0] && s.roll <= TAIL_SAFE_LIMITS.roll[1],
          `Roll out of bounds for ${meta.id}: ${s.roll}`
        );
      }
    }
  });

  it('enforces safe mechanical head & arm joint bounds and cozy sleep posture', () => {
    const awake = evaluateMomoAnimationState({
      time: 2.3,
      emotion: 'excited',
      gesture: 'celebration',
      headAction: 'excited_nod',
      tailAction: 'excited_wave',
      gestureIntensity: 1.4,
      animationSpeed: 1.4,
      tailSpeed: 1.4,
      tailRange: 1.3,
      tailIntensity: 1.4,
      isSpeaking: true,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });

    assert.ok(awake.headYaw >= MOMO_JOINT_LIMITS.headYaw[0] && awake.headYaw <= MOMO_JOINT_LIMITS.headYaw[1]);
    assert.ok(awake.headPitch >= MOMO_JOINT_LIMITS.headPitch[0] && awake.headPitch <= MOMO_JOINT_LIMITS.headPitch[1]);
    assert.ok(awake.mouthOpen > 0.1, 'Speaking mouth should animate open');

    const sleeping = evaluateMomoAnimationState({
      time: 2.3,
      emotion: 'happy',
      gesture: 'wave',
      headAction: 'excited_nod',
      tailAction: 'happy_wag',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: true,
      isExploded: false,
      chargingMode: 'wireless',
      batteryPercent: 64,
    });

    assert.equal(sleeping.activeEmotion, 'sleepy');
    assert.equal(sleeping.sleepMode, true);
    assert.ok(sleeping.headPitch > 0.12, 'Sleeping head should gently droop downward');

    const damped = dampMomoAnimationState(awake, sleeping, 0.05, 8.0);
    assert.equal(damped.tailSegments.length, MOMO_TAIL_SEGMENT_COUNT);
  });
});

describe('Unified AI Response Engine & Simulated Preference Learning', () => {
  const defaultPrefs = createDefaultMomoPreferences();

  it('handles all 5 required conversational prompt examples with structured multimodal plans', () => {
    const hello = generateMomoResponsePlan({
      input: 'Hello Momo',
      personality: 'cheerful',
      preferences: defaultPrefs,
    });
    assert.equal(hello.emotion, 'happy');
    assert.equal(hello.gesture, 'wave');
    assert.equal(hello.tail_action, 'greeting_wave');

    const project = generateMomoResponsePlan({
      input: 'I completed my project!',
      personality: 'cheerful',
      preferences: defaultPrefs,
    });
    assert.equal(project.emotion, 'excited');
    assert.equal(project.gesture, 'celebration');
    assert.equal(project.tail_action, 'excited_wave');
    assert.match(project.text, /genius mode/i);

    const bored = generateMomoResponsePlan({
      input: 'I am bored',
      personality: 'cheerful',
      preferences: defaultPrefs,
    });
    assert.equal(bored.emotion, 'laughing');
    assert.equal(bored.gesture, 'dance');
    assert.equal(bored.tail_action, 'playful_rotation');

    const sad = generateMomoResponsePlan({
      input: 'I feel sad',
      personality: 'cheerful',
      preferences: defaultPrefs,
    });
    assert.equal(sad.emotion, 'reassuring');
    assert.equal(sad.gesture, 'comforting_pose');
    assert.equal(sad.tail_action, 'sad_slow');

    const night = generateMomoResponsePlan({
      input: 'Good night',
      personality: 'cheerful',
      preferences: defaultPrefs,
    });
    assert.equal(night.emotion, 'sleepy');
    assert.equal(night.gesture, 'hands_fold');
    assert.equal(night.tail_action, 'sleep_curl');
  });

  it('builds valid multimodal action plans for all 8 demo controls and all 18 cute companion interactions', () => {
    for (const btn of MOMO_DEMO_BUTTONS) {
      const plan = buildDemoActionPlan(btn.id, 'personalized', defaultPrefs);
      assert.ok(plan.text.length > 5);
      assert.ok(plan.duration_ms >= 1000);
    }

    assert.equal(MOMO_CUTE_INTERACTIONS.length, 18);
    for (const item of MOMO_CUTE_INTERACTIONS) {
      const plan = buildCuteInteractionPlan(item.id, 'cheerful', defaultPrefs);
      assert.ok(plan.text.length > 5);
      const pose = evaluateMomoAnimationState({
        time: 1.2,
        emotion: plan.face_expression,
        gesture: plan.gesture,
        headAction: plan.head_action,
        tailAction: plan.tail_action,
        gestureIntensity: 1.0,
        animationSpeed: 1.0,
        tailSpeed: 1.0,
        tailRange: 1.0,
        tailIntensity: 1.0,
        isSpeaking: false,
        sleepMode: item.id === 'sleep',
        isExploded: false,
        chargingMode: 'none',
        batteryPercent: 80,
        blushBoost: item.id === 'pat_cheek' ? 0.9 : 0,
      });
      assert.equal(pose.tailSegments.length, MOMO_TAIL_SEGMENT_COUNT);
      if (item.id === 'pat_cheek') {
        assert.ok(pose.blushBoost >= 0.85, 'Pat cheek should boost rosy cheek blush');
      }
    }
  });

  it('gradually adapts simulated user preferences on Like/Dislike and preserves honest disclosure', () => {
    assert.equal(defaultPrefs.isSimulatedAdaptation, true);
    assert.match(PREFERENCE_LEARNING_DISCLOSURE, /simulated/i);

    const energeticPlan = generateMomoResponsePlan({
      input: 'I completed my project!',
      personality: 'cheerful',
      preferences: defaultPrefs,
    });

    const afterLike = applyUserReactionFeedback(defaultPrefs, {
      prompt: 'I completed my project!',
      plan: energeticPlan,
      liked: true,
    });
    assert.equal(afterLike.likesCount, 1);
    assert.ok(afterLike.gestureIntensity > defaultPrefs.gestureIntensity);
    assert.ok((afterLike.gestureWeights.celebration ?? 0) > 0);

    const afterDislike = applyUserReactionFeedback(defaultPrefs, {
      prompt: 'I completed my project!',
      plan: energeticPlan,
      liked: false,
    });
    assert.equal(afterDislike.dislikesCount, 1);
    assert.ok(afterDislike.gestureIntensity < defaultPrefs.gestureIntensity);
    assert.ok((afterDislike.gestureWeights.celebration ?? 0) < 0);

    const calmProfile = resolveEffectiveMotionProfile('calm', defaultPrefs);
    const cheerfulProfile = resolveEffectiveMotionProfile('cheerful', defaultPrefs);
    assert.ok(calmProfile.gestureIntensity < cheerfulProfile.gestureIntensity);
  });
});

describe('Baby-Monkey 5-Digit Paws, Audio Lip-Sync & Real-Time Voice Sync', () => {
  it('evaluates all 10 cute paw gestures with clamped 5-digit finger curls and live audio lip-sync', () => {
    const pawGestures = [
      'wave',
      'hug',
      'thumbs_up',
      'heart_gesture',
      'peekaboo',
      'clapping',
      'petting',
      'holding_object',
      'celebration',
      'comforting_pose',
    ] as const;

    for (const g of pawGestures) {
      const state = evaluateMomoAnimationState({
        time: 1.4,
        emotion: 'happy',
        gesture: g,
        headAction: 'idle',
        tailAction: 'happy_wag',
        gestureIntensity: 1.1,
        animationSpeed: 1.0,
        tailSpeed: 1.0,
        tailRange: 1.0,
        tailIntensity: 1.0,
        isSpeaking: false,
        sleepMode: false,
        isExploded: false,
        chargingMode: 'none',
        batteryPercent: 82,
      });

      assert.equal(state.activeGesture, g);
      for (const arm of [state.leftArm, state.rightArm]) {
        assert.ok(arm.hand.thumbCurl >= 0 && arm.hand.thumbCurl <= 1);
        assert.ok((arm.hand.thumbOppose ?? 0) >= 0 && (arm.hand.thumbOppose ?? 0) <= 1);
        assert.ok(arm.hand.indexCurl >= 0 && arm.hand.indexCurl <= 1);
        assert.ok(arm.hand.middleCurl >= 0 && arm.hand.middleCurl <= 1);
        assert.ok((arm.hand.ringCurl ?? 0) >= 0 && (arm.hand.ringCurl ?? 0) <= 1);
        assert.ok((arm.hand.pinkyCurl ?? 0) >= 0 && (arm.hand.pinkyCurl ?? 0) <= 1);
      }
    }

    // Listening mode keeps mouth closed; live audio amplitude drives mouth open smoothly
    const listeningState = evaluateMomoAnimationState({
      time: 1.0,
      emotion: 'listening',
      gesture: 'neutral_pose',
      headAction: 'curious_tilt',
      tailAction: 'neutral_idle',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      liveAudioLevel: 0,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.equal(listeningState.mouthOpen, 0);

    const speakingLive = evaluateMomoAnimationState({
      time: 1.0,
      emotion: 'talking',
      gesture: 'wave',
      headAction: 'gentle_nod',
      tailAction: 'happy_wag',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: true,
      liveAudioLevel: 0.65,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.ok(speakingLive.mouthOpen > 0.75, 'Live RMS amplitude should directly open mouth');
  });

  it('round-trips 16-bit PCM audio, downsamples 48kHz to 16kHz, and computes RMS level', () => {
    const samples48k = new Float32Array(480);
    for (let i = 0; i < samples48k.length; i++) {
      samples48k[i] = Math.sin((2 * Math.PI * i) / 48) * 0.5;
    }
    const down16k = downsampleFloat32(samples48k, 48000, 16000);
    assert.equal(down16k.length, 160);

    const int16 = float32ToInt16Pcm(down16k);
    const bytes = new Uint8Array(int16.buffer, int16.byteOffset, int16.byteLength);
    const b64 = bytesToBase64(bytes);
    const decoded = int16PcmToFloat32(base64ToBytes(b64));
    assert.equal(decoded.length, down16k.length);
    assert.ok(Math.abs(decoded[4] - down16k[4]) < 0.002);

    const rms = computeRmsLevel(decoded);
    assert.ok(rms > 0.2 && rms <= 1);
  });

  it('maps live spoken voice transcripts to expressive Momo emotions and emotion-based hand poses', () => {
    assert.equal(
      mapVoiceTranscriptToMomoBehavior("Heyyy! I'm super happy today!").gesture,
      'greeting_wave_other_on_hip'
    );
    assert.equal(
      mapVoiceTranscriptToMomoBehavior('First, tell me which company you are interviewing with.').gesture,
      'explain_open_palm_other_on_hip'
    );
    assert.equal(
      mapVoiceTranscriptToMomoBehavior("Don't worry, take a breath, I am here for you.").gesture,
      'comforting_pose'
    );
    const funny = mapVoiceTranscriptToMomoBehavior('Haha that is such a funny joke!');
    assert.equal(funny.emotion, 'laughing');
    assert.equal(funny.gesture, 'laugh_cover_mouth_other_on_hip');
    assert.equal(
      mapVoiceTranscriptToMomoBehavior('Goodbye, talk soon!').gesture,
      'goodbye_slow_wave_other_on_hip'
    );
    assert.equal(
      mapVoiceTranscriptToMomoBehavior('Aww thank you, I love that!').gesture,
      'heart_gesture'
    );
    assert.equal(
      mapVoiceTranscriptToMomoBehavior('Whoa! No way, that is surprising!').gesture,
      'surprised_paws_near_cheeks'
    );
    assert.equal(
      mapVoiceTranscriptToMomoBehavior('Be careful, this is an important warning.').gesture,
      'warning_caution_other_on_hip'
    );
    assert.equal(
      mapVoiceTranscriptToMomoBehavior('Which time would you like me to clarify?').gesture,
      'confused_palm_up_other_on_hip'
    );
  });

  it('positions default standing_idle pose cleanly near sides and evaluates sitting_idle, happy_bounce, and hands_on_hips without clipping', () => {
    assert.equal(DEFAULT_IDLE_GESTURE, 'standing_idle');
    const standing = evaluateMomoAnimationState({
      time: 0,
      emotion: 'happy',
      gesture: 'standing_idle',
      headAction: 'idle',
      tailAction: 'neutral_idle',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });

    assert.equal(standing.postureMode, 'standing');
    assert.equal(standing.bodyBobY, 0);
    assert.equal(standing.leftLeg.hipPitch, 0);
    assert.equal(standing.rightLeg.anklePitch, 0);

    const standRight = computeMomoArmWorldPoints('right', standing.rightArm);
    const standLeft = computeMomoArmWorldPoints('left', standing.leftArm);
    assert.ok(Math.abs(standRight.palm.x + standLeft.palm.x) < 0.002);
    assert.ok(standRight.palm.x > MOMO_ARM_DIMENSIONS.waistRx + 0.015, 'Standing arms rest cleanly beside torso');

    const sitting = evaluateMomoAnimationState({
      time: 0.4,
      emotion: 'relaxed',
      gesture: 'sitting_idle',
      headAction: 'idle',
      tailAction: 'neutral_idle',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.equal(sitting.postureMode, 'sitting');
    assert.ok(sitting.leftLeg.hipPitch < -1.1, 'Sitting hips pitch legs forward');
    assert.ok(sitting.bodyBobY < -0.04, 'Sitting posture lowers pelvis cleanly toward ground');

    const totalArmReach =
      MOMO_ARM_DIMENSIONS.upperArmLen +
      MOMO_ARM_DIMENSIONS.forearmLen +
      MOMO_ARM_DIMENSIONS.wristToPalmLen;
    assert.ok(0.188 < totalArmReach, 'Reference bulb thighs + minimal lower legs stay shorter than full arm reach');

    const walking = evaluateMomoAnimationState({
      time: 0.25,
      emotion: 'happy',
      gesture: 'walking',
      headAction: 'gentle_nod',
      tailAction: 'happy_wag',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.equal(walking.activeGesture, 'walking');
    assert.ok(walking.leftLeg.hipPitch * walking.rightLeg.hipPitch < 0, 'Walking alternates left/right hip stride');

    const bounce = evaluateMomoAnimationState({
      time: 0.3,
      emotion: 'happy',
      gesture: 'happy_bounce',
      headAction: 'excited_nod',
      tailAction: 'happy_wag',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.equal(bounce.postureMode, 'standing');
    assert.ok(bounce.leftLeg.kneeFlex >= 0 && bounce.leftLeg.kneeFlex <= MOMO_LEG_LIMITS.kneeFlex[1]);

    const wiggle = evaluateMomoAnimationState({
      time: 0.25,
      emotion: 'playful',
      gesture: 'happy_foot_wiggle',
      headAction: 'gentle_nod',
      tailAction: 'happy_wag',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.equal(wiggle.activeGesture, 'happy_foot_wiggle');
    assert.ok(Math.abs(wiggle.leftLeg.footYaw ?? 0) <= MOMO_LEG_LIMITS.footYaw[1]);
    assert.ok(Math.abs(wiggle.leftLeg.ankleRoll ?? 0) <= MOMO_LEG_LIMITS.ankleRoll[1]);

    const jump = evaluateMomoAnimationState({
      time: 0.22,
      emotion: 'excited',
      gesture: 'excited_jump',
      headAction: 'excited_nod',
      tailAction: 'excited_wave',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.equal(jump.activeGesture, 'excited_jump');
    assert.ok(jump.bodyBobY > 0.02 && jump.bodyBobY <= 0.08, 'Excited jump hops safely within mechanical limits');
    assert.ok(jump.leftLeg.kneeFlex >= 0 && jump.leftLeg.kneeFlex <= MOMO_LEG_LIMITS.kneeFlex[1]);

    const hips = evaluateMomoAnimationState({
      time: 0,
      emotion: 'proud',
      gesture: 'hands_on_hips',
      headAction: 'idle',
      tailAction: 'neutral_idle',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });

    const rightPts = computeMomoArmWorldPoints('right', hips.rightArm);
    const leftPts = computeMomoArmWorldPoints('left', hips.leftArm);

    assert.ok(Math.abs(rightPts.palm.x + leftPts.palm.x) < 0.002);
    assert.ok(Math.abs(rightPts.palm.y - leftPts.palm.y) < 0.002);
    assert.ok(rightPts.elbow.x > rightPts.wrist.x + 0.015);
    assert.ok(leftPts.elbow.x < leftPts.wrist.x - 0.015);
    assert.ok(
      rightPts.palm.y >= 0.36 && rightPts.palm.y <= 0.60,
      `Palm Y (${rightPts.palm.y.toFixed(3)}) should sit at compact waist height`
    );

    // Gentle breathing oscillation in relaxed standing_idle without lifting feet off floor
    const breathPeak = evaluateMomoAnimationState({
      time: 0.75,
      emotion: 'relaxed',
      gesture: 'standing_idle',
      headAction: 'idle',
      tailAction: 'neutral_idle',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.equal(breathPeak.bodyBobY, 0);
    assert.ok((breathPeak.breathScale ?? 1) > 1.01, 'Gentle breathing should subtly expand chest');
    assert.equal(breathPeak.hairBounceY, 0, 'Hair stays neutral in relaxed idle');
    assert.equal(breathPeak.hairTiltZ, 0, 'Hair tilt returns to zero in relaxed idle');

    // Secondary hair bounce & body motion synced with excited, laughing, curious, and speaking states
    const excitedPose = evaluateMomoAnimationState({
      time: 0.23,
      emotion: 'excited',
      gesture: 'excited_both_paws_up',
      headAction: 'excited_nod',
      tailAction: 'excited_wave',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.ok((excitedPose.hairBounceY ?? 0) > 0.005, 'Excited emotion bounces hair tuft');

    const curiousPose = evaluateMomoAnimationState({
      time: 0.5,
      emotion: 'curious',
      gesture: 'confused_palm_up_other_on_hip',
      headAction: 'curious_tilt',
      tailAction: 'curious_curl',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: false,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.ok(curiousPose.bodyLeanX > 0.02, 'Curious emotion tilts body gently');
    assert.ok((curiousPose.hairTiltZ ?? 0) > 0.05, 'Curious emotion tilts hair tuft');

    const speakingPose = evaluateMomoAnimationState({
      time: 0.5,
      emotion: 'talking',
      gesture: 'standing_idle',
      headAction: 'gentle_nod',
      tailAction: 'happy_wag',
      gestureIntensity: 1.0,
      animationSpeed: 1.0,
      tailSpeed: 1.0,
      tailRange: 1.0,
      tailIntensity: 1.0,
      isSpeaking: true,
      sleepMode: false,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.ok(Math.abs(speakingPose.bodyLeanX) > 0.01, 'Speaking adds gentle organic body movement');
  });

  it('evaluates all 15 emotion-based hand poses within actuator limits, blends smoothly (300-700 ms), and locks motors in Travel Mode', () => {
    const emotionPoses = [
      'hands_on_hips',
      'wave_one_hand_other_on_hip',
      'excited_both_paws_up',
      'laugh_cover_mouth_other_on_hip',
      'think_chin_other_on_hip',
      'explain_open_palm_other_on_hip',
      'confused_palm_up_other_on_hip',
      'comforting_pose',
      'proud_hands_on_hips',
      'surprised_paws_near_cheeks',
      'greeting_wave_other_on_hip',
      'goodbye_slow_wave_other_on_hip',
      'celebration',
      'warning_caution_other_on_hip',
      'hands_fold',
    ] as const;

    const evaluated = emotionPoses.map((g) =>
      evaluateMomoAnimationState({
        time: 1.1,
        emotion: 'happy',
        gesture: g,
        headAction: 'idle',
        tailAction: 'neutral_idle',
        gestureIntensity: 1.0,
        animationSpeed: 1.0,
        tailSpeed: 1.0,
        tailRange: 1.0,
        tailIntensity: 1.0,
        isSpeaking: false,
        sleepMode: false,
        isExploded: false,
        chargingMode: 'none',
        batteryPercent: 80,
      })
    );

    for (const st of evaluated) {
      for (const arm of [st.leftArm, st.rightArm]) {
        assert.ok(
          arm.shoulderPitch >= MOMO_JOINT_LIMITS.shoulderPitch[0] &&
            arm.shoulderPitch <= MOMO_JOINT_LIMITS.shoulderPitch[1]
        );
        assert.ok(
          (arm.shoulderYaw ?? 0) >= MOMO_JOINT_LIMITS.shoulderYaw[0] &&
            (arm.shoulderYaw ?? 0) <= MOMO_JOINT_LIMITS.shoulderYaw[1]
        );
        assert.ok(
          arm.shoulderRoll >= MOMO_JOINT_LIMITS.shoulderRoll[0] &&
            arm.shoulderRoll <= MOMO_JOINT_LIMITS.shoulderRoll[1]
        );
        assert.ok(
          arm.elbowFlex >= MOMO_JOINT_LIMITS.elbowFlex[0] &&
            arm.elbowFlex <= MOMO_JOINT_LIMITS.elbowFlex[1]
        );
        assert.ok(
          (arm.elbowRoll ?? 0) >= MOMO_JOINT_LIMITS.elbowRoll[0] &&
            (arm.elbowRoll ?? 0) <= MOMO_JOINT_LIMITS.elbowRoll[1]
        );
      }
    }

    // One-handed emotion poses keep left paw resting on hip
    const laughPose = evaluated[3];
    assert.ok(laughPose.leftArm.shoulderRoll > 0.7 && (laughPose.leftArm.elbowRoll ?? 0) < -0.7);
    assert.ok(laughPose.rightArm.shoulderPitch < -1.2, 'Laughing right paw should lift toward mouth');

    // Proud lifts chest gently while keeping both paws on hips
    const proudPose = evaluated[8];
    assert.ok((proudPose.chestLift ?? 0) > 0.01);

    // Smooth transition clamping & cubic blending
    assert.equal(clampPoseTransitionMs(120), 300);
    assert.equal(clampPoseTransitionMs(520), 520);
    assert.equal(clampPoseTransitionMs(980), 700);
    const mid = blendMomoAnimationState(evaluated[0], evaluated[9], 0.5);
    const expectedMidPitch = (evaluated[0].rightArm.shoulderPitch + evaluated[9].rightArm.shoulderPitch) / 2;
    assert.ok(Math.abs(mid.rightArm.shoulderPitch - expectedMidPitch) < 0.01);

    // Travel Mode folds both paws inward and disables motor movement
    const travelT0 = evaluateMomoAnimationState({
      time: 0,
      emotion: 'excited',
      gesture: 'celebration',
      headAction: 'dance_groove',
      tailAction: 'excited_wave',
      gestureIntensity: 1.3,
      animationSpeed: 1.3,
      tailSpeed: 1.3,
      tailRange: 1.3,
      tailIntensity: 1.3,
      isSpeaking: false,
      sleepMode: false,
      travelMode: true,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    const travelT3 = evaluateMomoAnimationState({
      time: 3.2,
      emotion: 'excited',
      gesture: 'celebration',
      headAction: 'dance_groove',
      tailAction: 'excited_wave',
      gestureIntensity: 1.3,
      animationSpeed: 1.3,
      tailSpeed: 1.3,
      tailRange: 1.3,
      tailIntensity: 1.3,
      isSpeaking: false,
      sleepMode: false,
      travelMode: true,
      isExploded: false,
      chargingMode: 'none',
      batteryPercent: 80,
    });
    assert.equal(travelT0.activeGesture, 'hands_fold');
    assert.deepEqual(travelT0.rightArm, travelT3.rightArm);
    assert.deepEqual(travelT0.tailSegments, travelT3.tailSegments);
  });

  it('detects speech start/end and instant barge-in via LocalVoiceActivityTracker and matches Hey Momo wake word', () => {
    const vad = new LocalVoiceActivityTracker({
      speechThreshold: 0.08,
      bargeInThreshold: 0.16,
      silenceHoldMs: 360,
      bargeInHoldMs: 120,
    });

    assert.equal(
      vad.update({ inputLevel: 0.2, chunkDurationMs: 64, nowMs: 100, assistantIsSpeaking: false }),
      'speech_start'
    );
    assert.equal(
      vad.update({ inputLevel: 0.02, chunkDurationMs: 64, nowMs: 300, assistantIsSpeaking: false }),
      'none'
    );
    assert.equal(
      vad.update({ inputLevel: 0.02, chunkDurationMs: 64, nowMs: 500, assistantIsSpeaking: false }),
      'speech_end'
    );

    // Sustained user speech while assistant is speaking triggers immediate barge-in
    assert.equal(
      vad.update({ inputLevel: 0.25, chunkDurationMs: 64, nowMs: 600, assistantIsSpeaking: true }),
      'none'
    );
    assert.equal(
      vad.update({ inputLevel: 0.25, chunkDurationMs: 64, nowMs: 664, assistantIsSpeaking: true }),
      'barge_in'
    );

    // Wake word matcher
    assert.deepEqual(detectHeyMomoWakeWord('Hey Momo'), { matched: true, trailingCommand: '' });
    assert.deepEqual(detectHeyMomoWakeWord('Hey Momo, what is 5 plus 5?'), {
      matched: true,
      trailingCommand: 'what is 5 plus 5?',
    });
    assert.deepEqual(detectHeyMomoWakeWord('Hello world'), {
      matched: false,
      trailingCommand: '',
    });
  });

  it('builds WSS URLs on HTTPS, computes exponential backoff delays, and diagnoses WebSocket close codes', () => {
    assert.equal(
      buildGeminiLiveWsUrl({ protocol: 'https:', host: 'momo.vercel.app' }),
      'wss://momo.vercel.app/api/voice/gemini-live'
    );
    assert.equal(
      buildGeminiLiveWsUrl({ protocol: 'http:', host: 'localhost:3000' }),
      'ws://localhost:3000/api/voice/gemini-live'
    );
    assert.equal(
      buildGeminiLiveWsUrl(
        { protocol: 'https:', host: 'momo.vercel.app' },
        'https://voice-backend.example.com'
      ),
      'wss://voice-backend.example.com/api/voice/gemini-live'
    );
    assert.equal(
      buildGeminiLiveWsUrl(
        { protocol: 'https:', host: 'momo.vercel.app' },
        'ws://insecure.example.com/api/voice/gemini-live'
      ),
      'wss://insecure.example.com/api/voice/gemini-live'
    );

    assert.equal(computeReconnectDelayMs(1), 1000);
    assert.equal(computeReconnectDelayMs(2), 2000);
    assert.equal(computeReconnectDelayMs(3), 4000);
    assert.equal(computeReconnectDelayMs(4), 8000);
    assert.equal(computeReconnectDelayMs(10), 15000);

    assert.equal(isFatalVoiceErrorCode('API_KEY_NOT_CONFIGURED'), true);
    assert.equal(isFatalVoiceErrorCode('MICROPHONE_PERMISSION_DENIED'), true);
    assert.equal(isFatalVoiceErrorCode('WEBSOCKET_ROUTE_NOT_FOUND'), true);
    assert.equal(isFatalVoiceErrorCode('RECONNECTING'), false);

    assert.match(
      describeWebSocketClose(1006, '', false, 'handshake'),
      /handshake failed.*1006/i
    );
    assert.match(
      describeWebSocketClose(1006, '', false, 'active'),
      /dropped unexpectedly.*1006/i
    );
    assert.match(
      describeWebSocketClose(1011, 'API_KEY_NOT_CONFIGURED', false, 'setup'),
      /1011.*API_KEY_NOT_CONFIGURED/i
    );
  });
});

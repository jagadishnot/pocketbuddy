import type {
  ArmGesture,
  ChargingDisplayOverlay,
  FaceExpression,
  HeadAction,
  IdleMode,
  RobotKinematicPose,
} from '../types/robot';
import { clampArmPose, evaluateArmsForGesture, SERVO_LIMITS } from './ArmAnimationController';
import { dampHandPose, RELAXED_HAND } from './HandAnimationController';
import { evaluateHeadAction } from './HeadAnimationController';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface EvaluateGestureParams {
  time: number;
  expression: FaceExpression;
  gesture: ArmGesture;
  headAction: HeadAction;
  funnyMode: boolean;
  isExploded: boolean;
  isSpeaking?: boolean;
  reminderIcon?: 'none' | 'bell' | 'urgent';
  chargingOverlay?: ChargingDisplayOverlay;
  armMovementLocked?: boolean;
  idleMode?: IdleMode;
  autonomousMovements?: boolean;
}

/**
 * Unified synchronized pose evaluator coordinating head gimbal, independent bilateral arms,
 * 3-finger hands, blinking, eye tracking, and speech-synchronized mouth modulation.
 */
export function evaluateSynchronizedPose(params: EvaluateGestureParams): RobotKinematicPose {
  const {
    time,
    expression,
    gesture,
    headAction,
    funnyMode,
    isExploded,
    isSpeaking = false,
    reminderIcon = 'none',
    chargingOverlay,
    armMovementLocked = false,
    idleMode = 'cute',
    autonomousMovements = true,
  } = params;

  if (isExploded) {
    return {
      headYaw: 0,
      headPitch: 0,
      headRoll: 0,
      leftArm: clampArmPose({
        shoulderPitch: 0,
        shoulderRoll: 0.05,
        elbowFlex: -0.12,
        wristRoll: 0,
        hand: RELAXED_HAND,
      }),
      rightArm: clampArmPose({
        shoulderPitch: 0,
        shoulderRoll: 0.05,
        elbowFlex: -0.12,
        wristRoll: 0,
        hand: RELAXED_HAND,
      }),
      blinkFactor: 0,
      mouthOpen: 0,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      activeExpression: expression,
      bodyBobY: 0,
      isSpeaking: false,
      reminderIcon: 'none',
      chargingOverlay,
    };
  }

  // Safety interlock: disable unnecessary arm movements while docked or actively charging
  const activeGesture: ArmGesture = armMovementLocked
    ? 'idle'
    : funnyMode
      ? 'funny-dance'
      : gesture;
  const activeExpression: FaceExpression = funnyMode && !armMovementLocked ? 'funny' : expression;
  const effectiveHeadAction: HeadAction =
    funnyMode && !armMovementLocked ? 'dance_bob' : headAction;

  // Natural blink rhythm (slower & heavier during sleepy / low-battery)
  let blinkFactor = 0;
  if (activeExpression === 'sleepy' || activeExpression === 'low-battery') {
    const slowCycle = time % 5.2;
    if (slowCycle > 4.2 && slowCycle < 5.1) {
      blinkFactor = Math.sin(((slowCycle - 4.2) / 0.9) * Math.PI);
    }
  } else {
    const blinkCycle = time % 3.8;
    if (blinkCycle > 3.56 && blinkCycle < 3.76) {
      blinkFactor = Math.sin(((blinkCycle - 3.56) / 0.2) * Math.PI);
    }
  }

  const head = evaluateHeadAction({
    headAction: effectiveHeadAction,
    time,
    idleMode,
    autonomousMovements,
  });

  const arms = evaluateArmsForGesture({
    gesture: activeGesture,
    time,
    idleMode,
    autonomousMovements: armMovementLocked ? false : autonomousMovements,
  });

  // Blend head action with gesture-driven head bias when headAction is idle
  let headYaw = head.headYaw;
  let headPitch = head.headPitch;
  let headRoll = head.headRoll;

  if (effectiveHeadAction === 'idle' && arms.headBias) {
    if (arms.headBias.yaw !== undefined) headYaw = arms.headBias.yaw;
    if (arms.headBias.pitch !== undefined) headPitch = arms.headBias.pitch;
    if (arms.headBias.roll !== undefined) headRoll = arms.headBias.roll;
  }

  // Eye gaze tracking based on expression + autonomous scanning
  const scanScale = autonomousMovements ? 1 : 0;
  let pupilOffsetX = Math.sin(time * 0.9) * 0.22 * scanScale;
  let pupilOffsetY = Math.cos(time * 0.6) * 0.1 * scanScale;

  if (arms.pupilBias) {
    if (arms.pupilBias.x !== undefined) pupilOffsetX = arms.pupilBias.x;
    if (arms.pupilBias.y !== undefined) pupilOffsetY = arms.pupilBias.y;
  }

  if (activeExpression === 'thinking') {
    pupilOffsetX = 0.26 + Math.sin(time * 1.4) * 0.16;
    pupilOffsetY = -0.45;
  } else if (activeExpression === 'shy') {
    pupilOffsetX = Math.sin(time * 1.1) * 0.14;
    pupilOffsetY = 0.42;
  } else if (activeExpression === 'sarcastic') {
    pupilOffsetX = 0.48;
    pupilOffsetY = -0.08;
  } else if (activeExpression === 'listening') {
    pupilOffsetX = Math.sin(time * 0.5) * 0.08;
    pupilOffsetY = 0;
  } else if (activeExpression === 'sad') {
    pupilOffsetY = 0.34;
  }

  // Mouth animation synced to speech, talking, laughing, or celebration
  let mouthOpen = 0;
  if (isSpeaking || activeExpression === 'talking') {
    mouthOpen =
      0.18 +
      Math.abs(Math.sin(time * 10.5) * 0.55 + Math.cos(time * 5.7) * 0.3) * 0.85;
  } else if (
    activeExpression === 'laughing' ||
    activeExpression === 'crying-laughing' ||
    activeExpression === 'funny'
  ) {
    mouthOpen = 0.36 + Math.abs(Math.sin(time * 8.2)) * 0.54;
  } else if (activeExpression === 'celebration' || activeExpression === 'excited') {
    mouthOpen = 0.28 + Math.abs(Math.sin(time * 6.5)) * 0.32;
  } else if (activeExpression === 'happy' || activeExpression === 'greeting') {
    mouthOpen = 0.14;
  }

  return {
    headYaw: clamp(headYaw, SERVO_LIMITS.headYaw[0], SERVO_LIMITS.headYaw[1]),
    headPitch: clamp(headPitch, SERVO_LIMITS.headPitch[0], SERVO_LIMITS.headPitch[1]),
    headRoll: clamp(headRoll, SERVO_LIMITS.headRoll[0], SERVO_LIMITS.headRoll[1]),
    leftArm: arms.leftArm,
    rightArm: arms.rightArm,
    blinkFactor: clamp(blinkFactor, 0, 1),
    mouthOpen: clamp(mouthOpen, 0, 1),
    pupilOffsetX: clamp(pupilOffsetX, -1, 1),
    pupilOffsetY: clamp(pupilOffsetY, -1, 1),
    activeExpression,
    bodyBobY: armMovementLocked ? 0 : arms.bodyBobY,
    isSpeaking,
    reminderIcon,
    chargingOverlay,
  };
}

/**
 * Smoothly damps one kinematic pose toward a target pose so transitions between gestures,
 * expressions, and idle states never snap harshly.
 */
export function dampRobotPose(
  current: RobotKinematicPose,
  target: RobotKinematicPose,
  dt: number,
  speed = 8.5
): RobotKinematicPose {
  const alpha = 1 - Math.exp(-speed * Math.min(dt, 0.08));
  const lerp = (a: number, b: number) => a + (b - a) * alpha;

  return {
    headYaw: lerp(current.headYaw, target.headYaw),
    headPitch: lerp(current.headPitch, target.headPitch),
    headRoll: lerp(current.headRoll, target.headRoll),
    leftArm: {
      shoulderPitch: lerp(current.leftArm.shoulderPitch, target.leftArm.shoulderPitch),
      shoulderRoll: lerp(current.leftArm.shoulderRoll, target.leftArm.shoulderRoll),
      elbowFlex: lerp(current.leftArm.elbowFlex, target.leftArm.elbowFlex),
      wristRoll: lerp(current.leftArm.wristRoll, target.leftArm.wristRoll),
      hand: dampHandPose(current.leftArm.hand, target.leftArm.hand, alpha),
    },
    rightArm: {
      shoulderPitch: lerp(current.rightArm.shoulderPitch, target.rightArm.shoulderPitch),
      shoulderRoll: lerp(current.rightArm.shoulderRoll, target.rightArm.shoulderRoll),
      elbowFlex: lerp(current.rightArm.elbowFlex, target.rightArm.elbowFlex),
      wristRoll: lerp(current.rightArm.wristRoll, target.rightArm.wristRoll),
      hand: dampHandPose(current.rightArm.hand, target.rightArm.hand, alpha),
    },
    blinkFactor: target.blinkFactor,
    mouthOpen: lerp(current.mouthOpen, target.mouthOpen),
    pupilOffsetX: lerp(current.pupilOffsetX, target.pupilOffsetX),
    pupilOffsetY: lerp(current.pupilOffsetY, target.pupilOffsetY),
    activeExpression: target.activeExpression,
    bodyBobY: lerp(current.bodyBobY, target.bodyBobY),
    isSpeaking: target.isSpeaking,
    reminderIcon: target.reminderIcon,
    chargingOverlay: target.chargingOverlay,
  };
}

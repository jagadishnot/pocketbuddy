import type {
  MomoAnimationState,
  MomoArmJoints,
  MomoChargingMode,
  MomoEmotion,
  MomoGesture,
  MomoHandJoints,
  MomoHeadAction,
  MomoLegJoints,
  MomoTailAction,
} from '../types';
import { dampTailSegments, evaluateMomoTail } from './MomoTailAnimationEngine';

export interface MomoGestureMeta {
  id: MomoGesture;
  label: string;
  description: string;
  emotionGroup?: string;
  safetyNote?: string;
}

export const DEFAULT_IDLE_GESTURE: MomoGesture = 'standing_idle';
export const DEFAULT_POSE_TRANSITION_MS = 480;
export const MIN_POSE_TRANSITION_MS = 300;
export const MAX_POSE_TRANSITION_MS = 700;

export const MOMO_ARM_DIMENSIONS = {
  shoulderOffset: [0.284, 0.58, 0.016] as const,
  upperArmLen: 0.098,
  forearmLen: 0.084,
  wristToPalmLen: 0.064,
  waistRx: 0.354,
  waistRz: 0.312,
};

export const MOMO_LEG_LIMITS = {
  hipPitch: [-1.45, 0.45] as const,
  hipRoll: [-0.35, 0.45] as const,
  kneeFlex: [0.0, 1.45] as const,
  anklePitch: [-0.45, 0.55] as const,
  ankleRoll: [-0.32, 0.32] as const,
  footYaw: [-0.36, 0.36] as const,
};

export const MOMO_GESTURE_LIBRARY: MomoGestureMeta[] = [
  // Primary Default Standing & Sitting Postures + Emotion-Based Poses
  {
    id: 'standing_idle',
    label: 'Standing Idle (Default)',
    emotionGroup: 'Neutral / Idle',
    description: 'Default compact standing pose with cute little standing bounce, relaxed arms, and grounded oval feet',
  },
  {
    id: 'sitting_idle',
    label: 'Sitting Idle',
    emotionGroup: 'Relaxed / Seated',
    description: 'Cute compact seated posture with chubby legs extended forward and relaxed arms',
  },
  {
    id: 'walking',
    label: 'Walking Simulation',
    emotionGroup: 'Locomotion',
    description: 'Playful alternating chubby-leg stride with coordinated arm swing and oval foot roll',
  },
  {
    id: 'happy_bounce',
    label: 'Happy Bounce',
    emotionGroup: 'Joyful Motion',
    description: 'Bouncy knee flex and joyful hop with cheerful lifted paws',
  },
  {
    id: 'happy_foot_wiggle',
    label: 'Happy Foot Wiggle',
    emotionGroup: 'Joyful Motion',
    description: 'Playful alternating chubby foot taps and happy oval-foot wiggles',
  },
  {
    id: 'excited_jump',
    label: 'Excited Jump',
    emotionGroup: 'Joyful Motion',
    description: 'Tiny excited anticipation crouch, safe baby-robot hop, and cushioned landing',
  },
  {
    id: 'hands_on_hips',
    label: 'Hands on Hips',
    emotionGroup: 'Confident Idle',
    description: 'Playful confident companion pose with both rounded paws resting on hips',
  },
  {
    id: 'wave_one_hand_other_on_hip',
    label: 'Happy Wave + Hip',
    emotionGroup: 'Happy',
    description: 'One rounded mitten paw lifted in a cheerful wave while the other rests near hip',
  },
  {
    id: 'excited_both_paws_up',
    label: 'Excited Paws Up',
    emotionGroup: 'Excited',
    description: 'Both rounded paws raised joyfully upward with celebratory bounce',
  },
  {
    id: 'laugh_cover_mouth_other_on_hip',
    label: 'Laugh Cover Mouth',
    emotionGroup: 'Funny / Laughing',
    description: 'One paw playfully covers Momo’s mouth while the other rests on hip with giggles',
  },
  {
    id: 'think_chin_other_on_hip',
    label: 'Think Chin + Hip',
    emotionGroup: 'Thinking',
    description: 'One paw touches side of head/chin in thought while the other rests on hip',
  },
  {
    id: 'explain_open_palm_other_on_hip',
    label: 'Explain Open Palm',
    emotionGroup: 'Explaining',
    description: 'One paw extends forward with controlled open-palm motion; other rests on hip',
  },
  {
    id: 'confused_palm_up_other_on_hip',
    label: 'Confused Palm Up',
    emotionGroup: 'Confused',
    description: 'One paw raised with palm facing upward and tilted head; other rests on hip',
  },
  {
    id: 'comforting_pose',
    label: 'Sad / Comfort Chest',
    emotionGroup: 'Sad / Comforting',
    description: 'Both paws move softly toward the chest in a warm, caring companion pose',
  },
  {
    id: 'proud_hands_on_hips',
    label: 'Proud Hands on Hips',
    emotionGroup: 'Proud',
    description: 'Both paws firmly on hips with chest slightly raised in confident cute posture',
  },
  {
    id: 'surprised_paws_near_cheeks',
    label: 'Surprised Cheeks',
    emotionGroup: 'Surprised',
    description: 'Both rounded paws raised near the cheeks with elbows outward and wide OLED eyes',
  },
  {
    id: 'greeting_wave_other_on_hip',
    label: 'Greeting Wave',
    emotionGroup: 'Greeting',
    description: 'Friendly welcoming wave with one paw while the other rests on hip',
  },
  {
    id: 'goodbye_slow_wave_other_on_hip',
    label: 'Goodbye Slow Wave',
    emotionGroup: 'Goodbye',
    description: 'Gentle slow farewell wave with one paw while the other rests on hip',
  },
  {
    id: 'celebration',
    label: 'Celebration Bounce',
    emotionGroup: 'Celebration',
    description: 'Both paws raised high with joyful bouncing knees and happy hop',
  },
  {
    id: 'warning_caution_other_on_hip',
    label: 'Serious / Caution',
    emotionGroup: 'Serious / Warning',
    description: 'One paw raised gently forward as a calm caution gesture; other rests on hip',
  },
  {
    id: 'hands_fold',
    label: 'Sleepy / Travel Fold',
    emotionGroup: 'Sleepy',
    description: 'Seated cozy sleep or travel posture with both paws tucked snugly inward',
  },
  // Classic Cute Companion Paw Interactions
  { id: 'wave', label: 'Cute Wave', description: 'Friendly right-paw high wave with left paw relaxed' },
  { id: 'hug', label: 'Two-Paw Hug', description: 'Both rounded mitten paws open warmly for a hug' },
  { id: 'thumbs_up', label: 'Thumbs-Up', description: 'Cute mitten paw thumbs-up with other paw on hip' },
  { id: 'heart_gesture', label: 'Heart Gesture', description: 'Both rounded paws arched together into a heart' },
  { id: 'peekaboo', label: 'Peekaboo', description: 'Both plush paws cover Momo’s face then open wide' },
  { id: 'clapping', label: 'Clapping', description: 'Joyful rhythmic two-paw claps' },
  { id: 'petting', label: 'Petting Gesture', description: 'Gentle curved-paw affectionate petting motion' },
  { id: 'holding_object', label: 'Hold Mini Orb', description: 'Cupped mitten paw holding a glowing orb' },
  { id: 'pointing', label: 'Pointing', description: 'Attentive stubby-finger point with other paw on hip' },
  { id: 'open_palm', label: 'Open Paws', description: 'Welcoming open pink-pad palm offer' },
  { id: 'gentle_greeting', label: 'Gentle Greeting', description: 'Soft warm bow & paw wave' },
  {
    id: 'simulated_handshake',
    label: 'Simulated Handshake',
    description: 'Extended gentle greeting paw',
    safetyNote: 'Simulated safe gesture only — low-torque micro-servo animation.',
  },
  { id: 'thinking_pose', label: 'Thinking Pose', description: 'Paw raised softly near chin with other paw on hip' },
  { id: 'dance', label: 'Dance', description: 'Playful alternating arm & knee groove' },
  { id: 'shy_pose', label: 'Shy Pose', description: 'Paws tucked bashfully with downward gaze' },
  { id: 'baby_bounce', label: 'Playful Bounce', description: 'Playful hop and rounded paw wiggle' },
  { id: 'tickle_laugh', label: 'Tickle Giggle', description: 'Wiggly giggling paws and head wobble' },
  { id: 'neutral_pose', label: 'Neutral (Standing)', description: 'Alias of default relaxed standing idle pose' },
];

export const MOMO_JOINT_LIMITS = {
  headYaw: [-0.74, 0.74] as const,
  headPitch: [-0.36, 0.38] as const,
  headRoll: [-0.34, 0.34] as const,
  shoulderPitch: [-2.45, 0.85] as const,
  shoulderYaw: [-0.85, 0.85] as const,
  shoulderRoll: [-0.38, 1.52] as const,
  elbowFlex: [-1.95, 0.25] as const,
  elbowRoll: [-1.35, 1.15] as const,
  wristRoll: [-1.65, 1.65] as const,
  wristPitch: [-1.05, 1.05] as const,
  wristTilt: [-0.85, 0.85] as const,
};

// Naturally curved baby-monkey paw presets (4 short stubby fingers + opposable thumb)
const HIP_REST_HAND: MomoHandJoints = {
  thumbCurl: 0.24,
  thumbOppose: 0.52,
  indexCurl: 0.26,
  middleCurl: 0.29,
  ringCurl: 0.32,
  pinkyCurl: 0.35,
  spread: 0.14,
};

const RELAXED_HAND: MomoHandJoints = {
  thumbCurl: 0.32,
  thumbOppose: 0.45,
  indexCurl: 0.36,
  middleCurl: 0.4,
  ringCurl: 0.44,
  pinkyCurl: 0.48,
  spread: 0.14,
};

const OPEN_HAND: MomoHandJoints = {
  thumbCurl: 0.08,
  thumbOppose: 0.12,
  indexCurl: 0.1,
  middleCurl: 0.12,
  ringCurl: 0.14,
  pinkyCurl: 0.16,
  spread: 0.62,
};

const CAUTION_HAND: MomoHandJoints = {
  thumbCurl: 0.14,
  thumbOppose: 0.28,
  indexCurl: 0.06,
  middleCurl: 0.07,
  ringCurl: 0.08,
  pinkyCurl: 0.1,
  spread: 0.26,
};

const THUMBS_UP_HAND: MomoHandJoints = {
  thumbCurl: 0.02,
  thumbOppose: 0.05,
  indexCurl: 0.88,
  middleCurl: 0.92,
  ringCurl: 0.94,
  pinkyCurl: 0.96,
  spread: 0.06,
};

const POINTING_HAND: MomoHandJoints = {
  thumbCurl: 0.68,
  thumbOppose: 0.72,
  indexCurl: 0.06,
  middleCurl: 0.86,
  ringCurl: 0.9,
  pinkyCurl: 0.92,
  spread: 0.1,
};

const HEART_HAND: MomoHandJoints = {
  thumbCurl: 0.28,
  thumbOppose: 0.68,
  indexCurl: 0.56,
  middleCurl: 0.58,
  ringCurl: 0.54,
  pinkyCurl: 0.48,
  spread: 0.08,
};

const HOLDING_HAND: MomoHandJoints = {
  thumbCurl: 0.52,
  thumbOppose: 0.85,
  indexCurl: 0.58,
  middleCurl: 0.62,
  ringCurl: 0.64,
  pinkyCurl: 0.66,
  spread: 0.18,
};

const PETTING_HAND: MomoHandJoints = {
  thumbCurl: 0.25,
  thumbOppose: 0.32,
  indexCurl: 0.28,
  middleCurl: 0.3,
  ringCurl: 0.32,
  pinkyCurl: 0.34,
  spread: 0.22,
};

const FOLDED_HAND: MomoHandJoints = {
  thumbCurl: 0.48,
  thumbOppose: 0.55,
  indexCurl: 0.56,
  middleCurl: 0.6,
  ringCurl: 0.62,
  pinkyCurl: 0.65,
  spread: 0.05,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function clampPoseTransitionMs(ms: number | undefined): number {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return DEFAULT_POSE_TRANSITION_MS;
  return clamp(Math.round(ms), MIN_POSE_TRANSITION_MS, MAX_POSE_TRANSITION_MS);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Default standing/sitting relaxed arm pose: arms near body, elbows slightly bent,
 * rounded mitten hands naturally curved inward.
 */
export function buildRelaxedIdleArmPose(
  side: 'left' | 'right',
  options?: { breathe?: number }
): MomoArmJoints {
  const mirror = side === 'right' ? 1 : -1;
  const breathe = options?.breathe ?? 0;

  return {
    shoulderPitch: -0.08 + breathe * 0.25,
    shoulderYaw: 0.04,
    shoulderRoll: 0.54 + breathe * 0.14,
    elbowFlex: -0.34,
    elbowRoll: -0.02,
    wristRoll: -mirror * 0.52,
    wristPitch: -0.14,
    wristTilt: 0.12,
    hand: RELAXED_HAND,
  };
}

/**
 * Calibrated hands-on-hips arm pose for the compact chibi pear-shaped torso.
 */
export function buildHipRestArmPose(
  side: 'left' | 'right',
  options?: { breathe?: number; proud?: boolean }
): MomoArmJoints {
  const mirror = side === 'right' ? 1 : -1;
  const breathe = options?.breathe ?? 0;
  const proud = Boolean(options?.proud);

  return {
    shoulderPitch: (proud ? 0.08 : 0.02) + breathe * 0.35,
    shoulderYaw: proud ? -0.14 : -0.12,
    shoulderRoll: (proud ? 0.94 : 0.9) + breathe * 0.18,
    elbowFlex: proud ? -0.6 : -0.64,
    elbowRoll: proud ? -1.18 : -1.14,
    wristRoll: -mirror * 1.32,
    wristPitch: -0.12,
    wristTilt: 0.25,
    hand: HIP_REST_HAND,
  };
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function rotateXYZ(v: Vec3, rx: number, ry: number, rz: number): Vec3 {
  // Three.js default Euler order 'XYZ': v' = Rx(rx) * Ry(ry) * Rz(rz) * v
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x1 = v.x * cz - v.y * sz;
  const y1 = v.x * sz + v.y * cz;
  const z1 = v.z;

  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x1 * cy + z1 * sy;
  const y2 = y1;
  const z2 = -x1 * sy + z1 * cy;

  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  return {
    x: x2,
    y: y2 * cx - z2 * sx,
    z: y2 * sx + z2 * cx,
  };
}

/**
 * Pure Forward Kinematics solver matching MomoArms.tsx exact Three.js group hierarchy.
 * Returns world-space shoulder, elbow, wrist, and palm center positions for collision & pose verification.
 */
export function computeMomoArmWorldPoints(
  side: 'left' | 'right',
  arm: MomoArmJoints
): { shoulder: Vec3; elbow: Vec3; wrist: Vec3; palm: Vec3 } {
  const mirror = side === 'right' ? 1 : -1;
  const [sx, sy, sz] = MOMO_ARM_DIMENSIONS.shoulderOffset;
  const shoulder: Vec3 = { x: mirror * sx, y: sy, z: sz };

  const sRx = arm.shoulderPitch;
  const sRy = mirror * (arm.shoulderYaw ?? 0);
  const sRz = mirror * arm.shoulderRoll;

  const eRx = arm.elbowFlex;
  const eRy = 0;
  const eRz = mirror * (arm.elbowRoll ?? 0);

  const wRx = arm.wristPitch ?? 0;
  const wRy = arm.wristRoll;
  const wRz = mirror * (arm.wristTilt ?? 0);

  // Upper arm vector -> Elbow
  const upperWorld = rotateXYZ({ x: 0, y: -MOMO_ARM_DIMENSIONS.upperArmLen, z: 0 }, sRx, sRy, sRz);
  const elbow: Vec3 = {
    x: shoulder.x + upperWorld.x,
    y: shoulder.y + upperWorld.y,
    z: shoulder.z + upperWorld.z,
  };

  // Forearm vector -> Wrist
  const forearmInShoulder = rotateXYZ(
    { x: 0, y: -MOMO_ARM_DIMENSIONS.forearmLen, z: 0 },
    eRx,
    eRy,
    eRz
  );
  const forearmWorld = rotateXYZ(forearmInShoulder, sRx, sRy, sRz);
  const wrist: Vec3 = {
    x: elbow.x + forearmWorld.x,
    y: elbow.y + forearmWorld.y,
    z: elbow.z + forearmWorld.z,
  };

  // Palm center in wrist space (0, -0.072, 0.004)
  const palmInElbow = rotateXYZ(
    { x: 0, y: -MOMO_ARM_DIMENSIONS.wristToPalmLen, z: 0.004 },
    wRx,
    wRy,
    wRz
  );
  const palmInShoulder = rotateXYZ(palmInElbow, eRx, eRy, eRz);
  const palmWorld = rotateXYZ(palmInShoulder, sRx, sRy, sRz);
  const palm: Vec3 = {
    x: wrist.x + palmWorld.x,
    y: wrist.y + palmWorld.y,
    z: wrist.z + palmWorld.z,
  };

  return { shoulder, elbow, wrist, palm };
}

/**
 * Returns the canonical emotion-based hand pose, head action, and tail action for any emotion.
 */
export function getEmotionPoseDefaults(emotion: MomoEmotion): {
  gesture: MomoGesture;
  headAction: MomoHeadAction;
  tailAction: MomoTailAction;
} {
  switch (emotion) {
    case 'happy':
    case 'playful':
      return {
        gesture: 'wave_one_hand_other_on_hip',
        headAction: 'gentle_nod',
        tailAction: 'happy_wag',
      };
    case 'excited':
      return {
        gesture: 'excited_both_paws_up',
        headAction: 'excited_nod',
        tailAction: 'excited_wave',
      };
    case 'celebrating':
      return {
        gesture: 'celebration',
        headAction: 'excited_nod',
        tailAction: 'excited_wave',
      };
    case 'laughing':
    case 'mischievous':
      return {
        gesture: 'laugh_cover_mouth_other_on_hip',
        headAction: 'laugh_bounce',
        tailAction: 'playful_rotation',
      };
    case 'thinking':
      return {
        gesture: 'think_chin_other_on_hip',
        headAction: 'thinking_look',
        tailAction: 'thinking_curl',
      };
    case 'focused':
    case 'talking':
      return {
        gesture: 'explain_open_palm_other_on_hip',
        headAction: 'gentle_nod',
        tailAction: 'curious_curl',
      };
    case 'confused':
    case 'curious':
      return {
        gesture: 'confused_palm_up_other_on_hip',
        headAction: 'curious_tilt',
        tailAction: 'curious_curl',
      };
    case 'sad':
    case 'crying':
    case 'reassuring':
      return {
        gesture: 'comforting_pose',
        headAction: 'reassuring_tilt',
        tailAction: 'sad_slow',
      };
    case 'proud':
      return {
        gesture: 'proud_hands_on_hips',
        headAction: 'gentle_nod',
        tailAction: 'happy_wag',
      };
    case 'surprised':
    case 'scared':
      return {
        gesture: 'surprised_paws_near_cheeks',
        headAction: 'excited_nod',
        tailAction: 'curious_curl',
      };
    case 'angry':
    case 'sarcastic':
      return {
        gesture: 'warning_caution_other_on_hip',
        headAction: 'idle',
        tailAction: 'neutral_idle',
      };
    case 'sleepy':
    case 'bored':
      return {
        gesture: 'hands_fold',
        headAction: 'sleep_droop',
        tailAction: 'sleep_curl',
      };
    case 'love':
      return {
        gesture: 'heart_gesture',
        headAction: 'reassuring_tilt',
        tailAction: 'happy_wag',
      };
    case 'shy':
      return {
        gesture: 'shy_pose',
        headAction: 'reassuring_tilt',
        tailAction: 'curious_curl',
      };
    case 'listening':
    case 'relaxed':
    default:
      return {
        gesture: 'standing_idle',
        headAction: emotion === 'listening' ? 'curious_tilt' : 'idle',
        tailAction: 'neutral_idle',
      };
  }
}

function clampLeg(leg: MomoLegJoints): MomoLegJoints {
  return {
    hipPitch: clamp(leg.hipPitch, MOMO_LEG_LIMITS.hipPitch[0], MOMO_LEG_LIMITS.hipPitch[1]),
    hipRoll: clamp(leg.hipRoll, MOMO_LEG_LIMITS.hipRoll[0], MOMO_LEG_LIMITS.hipRoll[1]),
    kneeFlex: clamp(leg.kneeFlex, MOMO_LEG_LIMITS.kneeFlex[0], MOMO_LEG_LIMITS.kneeFlex[1]),
    anklePitch: clamp(leg.anklePitch, MOMO_LEG_LIMITS.anklePitch[0], MOMO_LEG_LIMITS.anklePitch[1]),
    ankleRoll: clamp(leg.ankleRoll ?? 0, MOMO_LEG_LIMITS.ankleRoll[0], MOMO_LEG_LIMITS.ankleRoll[1]),
    footYaw: clamp(leg.footYaw ?? 0, MOMO_LEG_LIMITS.footYaw[0], MOMO_LEG_LIMITS.footYaw[1]),
  };
}

const STANDING_LEG_POSE: MomoLegJoints = {
  hipPitch: 0.0,
  hipRoll: 0.02,
  kneeFlex: 0.0,
  anklePitch: 0.0,
  ankleRoll: -0.02,
  footYaw: 0,
};

const SITTING_LEG_POSE: MomoLegJoints = {
  hipPitch: -1.28,
  hipRoll: 0.18,
  kneeFlex: 0.12,
  anklePitch: 0.2,
  ankleRoll: 0,
  footYaw: 0.08,
};

function clampArm(arm: MomoArmJoints): MomoArmJoints {
  const ring = arm.hand.ringCurl ?? arm.hand.middleCurl;
  const pinky = arm.hand.pinkyCurl ?? Math.min(1, ring + 0.04);
  return {
    shoulderPitch: clamp(
      arm.shoulderPitch,
      MOMO_JOINT_LIMITS.shoulderPitch[0],
      MOMO_JOINT_LIMITS.shoulderPitch[1]
    ),
    shoulderYaw: clamp(
      arm.shoulderYaw ?? 0,
      MOMO_JOINT_LIMITS.shoulderYaw[0],
      MOMO_JOINT_LIMITS.shoulderYaw[1]
    ),
    shoulderRoll: clamp(
      arm.shoulderRoll,
      MOMO_JOINT_LIMITS.shoulderRoll[0],
      MOMO_JOINT_LIMITS.shoulderRoll[1]
    ),
    elbowFlex: clamp(
      arm.elbowFlex,
      MOMO_JOINT_LIMITS.elbowFlex[0],
      MOMO_JOINT_LIMITS.elbowFlex[1]
    ),
    elbowRoll: clamp(
      arm.elbowRoll ?? 0,
      MOMO_JOINT_LIMITS.elbowRoll[0],
      MOMO_JOINT_LIMITS.elbowRoll[1]
    ),
    wristRoll: clamp(
      arm.wristRoll,
      MOMO_JOINT_LIMITS.wristRoll[0],
      MOMO_JOINT_LIMITS.wristRoll[1]
    ),
    wristPitch: clamp(
      arm.wristPitch ?? 0,
      MOMO_JOINT_LIMITS.wristPitch[0],
      MOMO_JOINT_LIMITS.wristPitch[1]
    ),
    wristTilt: clamp(
      arm.wristTilt ?? 0,
      MOMO_JOINT_LIMITS.wristTilt[0],
      MOMO_JOINT_LIMITS.wristTilt[1]
    ),
    hand: {
      thumbCurl: clamp(arm.hand.thumbCurl, 0, 1),
      thumbOppose: clamp(arm.hand.thumbOppose ?? 0.4, 0, 1),
      indexCurl: clamp(arm.hand.indexCurl, 0, 1),
      middleCurl: clamp(arm.hand.middleCurl, 0, 1),
      ringCurl: clamp(ring, 0, 1),
      pinkyCurl: clamp(pinky, 0, 1),
      spread: clamp(arm.hand.spread, 0, 1),
    },
  };
}

export interface EvaluateMomoStateParams {
  time: number;
  emotion: MomoEmotion;
  gesture: MomoGesture;
  headAction: MomoHeadAction;
  tailAction: MomoTailAction;
  gestureIntensity: number;
  animationSpeed: number;
  tailSpeed: number;
  tailRange: number;
  tailIntensity: number;
  isSpeaking: boolean;
  liveAudioLevel?: number;
  sleepMode: boolean;
  travelMode?: boolean;
  isExploded: boolean;
  chargingMode: MomoChargingMode;
  batteryPercent: number;
  blushBoost?: number;
}

/**
 * Evaluates Momo's complete non-conflicting multimodal pose with strict safety priority:
 * Exploded CAD > Travel Mode (folded paws + motors disabled) > Sleep Mode > Active Emotion Gesture > Hands-on-Hips Default Idle.
 */
export function evaluateMomoAnimationState(params: EvaluateMomoStateParams): MomoAnimationState {
  const {
    time,
    emotion,
    gesture,
    headAction,
    tailAction,
    gestureIntensity,
    animationSpeed,
    tailSpeed,
    tailRange,
    tailIntensity,
    isSpeaking,
    liveAudioLevel,
    sleepMode,
    travelMode = false,
    isExploded,
    chargingMode,
    batteryPercent,
    blushBoost = 0,
  } = params;

  const t = time * clamp(animationSpeed, 0.45, 2.0);
  const intensity = clamp(gestureIntensity, 0.35, 1.55);

  // Priority 1: Exploded CAD inspection mode
  if (isExploded) {
    return {
      headYaw: 0,
      headPitch: 0,
      headRoll: 0,
      leftArm: clampArm({
        shoulderPitch: -0.06,
        shoulderYaw: 0,
        shoulderRoll: 0.16,
        elbowFlex: -0.22,
        elbowRoll: 0,
        wristRoll: 0,
        wristPitch: 0,
        wristTilt: 0,
        hand: RELAXED_HAND,
      }),
      rightArm: clampArm({
        shoulderPitch: -0.06,
        shoulderYaw: 0,
        shoulderRoll: 0.16,
        elbowFlex: -0.22,
        elbowRoll: 0,
        wristRoll: 0,
        wristPitch: 0,
        wristTilt: 0,
        hand: RELAXED_HAND,
      }),
      leftLeg: clampLeg(STANDING_LEG_POSE),
      rightLeg: clampLeg(STANDING_LEG_POSE),
      postureMode: 'standing',
      tailSegments: evaluateMomoTail({
        action: 'neutral_idle',
        time: 0,
        speed: 1,
        range: 0.7,
        intensity: 0.7,
      }),
      bodyBobY: 0,
      bodyLeanX: 0,
      bodyPitchX: 0,
      chestLift: 0,
      breathScale: 1,
      hairBounceY: 0,
      hairTiltZ: 0,
      hairPitchX: 0,
      earWiggle: 0,
      blinkFactor: 0,
      mouthOpen: 0,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      blushBoost: 0,
      activeEmotion: emotion,
      activeGesture: 'standing_idle',
      isSpeaking: false,
      sleepMode: false,
      chargingMode,
      batteryPercent,
    };
  }

  // Priority 2: Travel Mode — seated folded paws & motors locked safely
  if (travelMode) {
    const travelMouth =
      typeof liveAudioLevel === 'number' && liveAudioLevel > 0.02
        ? clamp(0.14 + liveAudioLevel * 1.15, 0, 1)
        : isSpeaking
          ? clamp(0.2 + Math.abs(Math.sin(time * 10.2)) * 0.55, 0, 1)
          : 0;
    return {
      headYaw: 0,
      headPitch: 0.04,
      headRoll: 0,
      leftArm: clampArm({
        shoulderPitch: -0.52,
        shoulderYaw: 0.14,
        shoulderRoll: -0.14,
        elbowFlex: -1.18,
        elbowRoll: -0.45,
        wristRoll: 0.56,
        wristPitch: 0.14,
        wristTilt: 0.12,
        hand: FOLDED_HAND,
      }),
      rightArm: clampArm({
        shoulderPitch: -0.52,
        shoulderYaw: 0.14,
        shoulderRoll: -0.14,
        elbowFlex: -1.18,
        elbowRoll: -0.45,
        wristRoll: -0.56,
        wristPitch: 0.14,
        wristTilt: 0.12,
        hand: FOLDED_HAND,
      }),
      leftLeg: clampLeg(SITTING_LEG_POSE),
      rightLeg: clampLeg(SITTING_LEG_POSE),
      postureMode: 'sitting',
      tailSegments: evaluateMomoTail({
        action: 'sleep_curl',
        time: 0, // motors locked safely for travel
        speed: 1,
        range: 0.85,
        intensity: 0.85,
        sleepMode: true,
      }),
      bodyBobY: -0.056,
      bodyLeanX: 0,
      bodyPitchX: 0,
      chestLift: 0,
      breathScale: 1,
      hairBounceY: 0,
      hairTiltZ: 0,
      hairPitchX: 0,
      earWiggle: 0,
      blinkFactor: 0,
      mouthOpen: travelMouth,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      blushBoost: 0,
      activeEmotion: sleepMode ? 'sleepy' : emotion,
      activeGesture: 'hands_fold',
      isSpeaking,
      sleepMode,
      chargingMode,
      batteryPercent,
    };
  }

  // Priority 3: Sleep Mode — relaxed folded paws, lowered head, curled tail
  const effectiveGesture: MomoGesture = sleepMode ? 'hands_fold' : gesture;
  const effectiveHead: MomoHeadAction = sleepMode ? 'sleep_droop' : headAction;
  const effectiveEmotion: MomoEmotion = sleepMode ? 'sleepy' : emotion;
  const effectiveTail: MomoTailAction = sleepMode ? 'sleep_curl' : tailAction;

  // Natural blinking rhythm
  let blinkFactor = 0;
  if (effectiveEmotion === 'sleepy') {
    const slow = time % 5.0;
    if (slow > 3.9 && slow < 4.9) {
      blinkFactor = Math.sin(((slow - 3.9) / 1.0) * Math.PI);
    }
  } else {
    const cycle = time % 3.7;
    if (cycle > 3.48 && cycle < 3.68) {
      blinkFactor = Math.sin(((cycle - 3.48) / 0.2) * Math.PI);
    }
  }

  // Head pan/tilt/roll kinematics (default idle has an adorable subtle head tilt)
  let headYaw = Math.sin(t * 0.72) * 0.065 * intensity;
  let headPitch = -0.02 + Math.sin(t * 1.1) * 0.024;
  let headRoll = 0.075 + Math.sin(t * 0.55) * 0.032;
  let earWiggle = Math.sin(t * 2.1) * 0.025 * intensity;

  switch (effectiveHead) {
    case 'excited_nod':
      headPitch = -0.06 + Math.sin(t * 7.2) * 0.14 * intensity;
      headYaw = Math.sin(t * 3.1) * 0.1 * intensity;
      headRoll = Math.sin(t * 2.8) * 0.06;
      earWiggle = Math.sin(t * 8.0) * 0.09 * intensity;
      break;
    case 'gentle_nod':
      headPitch = 0.04 + Math.sin(t * 3.4) * 0.09 * intensity;
      headRoll = 0.06 + Math.sin(t * 1.2) * 0.03;
      break;
    case 'curious_tilt':
      headRoll = 0.22 * intensity;
      headYaw = 0.14 * Math.sin(t * 1.6);
      earWiggle = Math.sin(t * 4.5) * 0.07 * intensity;
      break;
    case 'laugh_bounce':
      headPitch = -0.08 + Math.sin(t * 9.5) * 0.11 * intensity;
      headRoll = Math.sin(t * 4.8) * 0.12 * intensity;
      earWiggle = Math.sin(t * 9.5) * 0.1 * intensity;
      break;
    case 'thinking_look':
      headYaw = 0.22 * intensity;
      headPitch = -0.12 * intensity;
      headRoll = -0.14 * intensity;
      break;
    case 'sleep_droop':
      headYaw = 0;
      headPitch = 0.22 + Math.sin(t * 0.9) * 0.03;
      headRoll = 0.05;
      earWiggle = 0;
      break;
    case 'dance_groove':
      headRoll = Math.sin(t * 5.2) * 0.18 * intensity;
      headYaw = Math.cos(t * 2.6) * 0.2 * intensity;
      earWiggle = Math.sin(t * 6.5) * 0.09 * intensity;
      break;
    case 'reassuring_tilt':
      headRoll = -0.14 * intensity;
      headPitch = 0.06 + Math.sin(t * 2.1) * 0.05;
      break;
    case 'idle':
    default:
      break;
  }

  // Bilateral Arm, Paw, & Leg kinematics:
  // Default baseline is STANDING IDLE (arms relaxed near body, elbows slightly bent, hands curved inward)
  const breathWave = Math.sin(t * 2.1);
  const breathe = Math.sin(t * 1.8) * 0.03;
  const breathScale = sleepMode ? 1 + breathWave * 0.011 : 1 + breathWave * 0.017;
  let leftArm: MomoArmJoints = buildRelaxedIdleArmPose('left', { breathe });
  let rightArm: MomoArmJoints = buildRelaxedIdleArmPose('right', { breathe: -breathe });
  let leftLeg: MomoLegJoints = { ...STANDING_LEG_POSE };
  let rightLeg: MomoLegJoints = { ...STANDING_LEG_POSE };
  let postureMode: 'standing' | 'sitting' = 'standing';
  let bodyBobY = Math.max(0, Math.sin(t * 1.8)) * 0.0035;
  let bodyLeanX = 0;
  let bodyPitchX = 0;
  let chestLift = (breathWave * 0.5 + 0.5) * (sleepMode ? 0.0025 : 0.0045);

  switch (effectiveGesture) {
    // 1. Default Standing Idle — Cute grounded standing pose with gentle upper idle life
    case 'standing_idle':
    case 'neutral_pose': {
      const idleBounce = Math.sin(t * 2.4);
      leftLeg = { ...STANDING_LEG_POSE };
      rightLeg = { ...STANDING_LEG_POSE };
      // Keep feet flat on the floor during standing; gentle breathing/bouncing stays in upper posture
      bodyBobY = 0;
      headPitch = -0.015 + Math.sin(t * 2.4) * 0.022;
      earWiggle = idleBounce * 0.028 * intensity;
      break;
    }

    // 1b. Sitting Idle — Cute seated companion posture for wide chubby bulb thighs
    case 'sitting_idle':
      postureMode = 'sitting';
      leftLeg = { ...SITTING_LEG_POSE };
      rightLeg = { ...SITTING_LEG_POSE };
      bodyBobY = -0.056 + Math.sin(t * 1.5) * 0.0025;
      break;

    // 1b-walk. Walking Simulation — Smooth alternating stride with opposite-phase arm swing
    case 'walking': {
      const stride = Math.sin(t * 5.4);
      const strideLiftL = Math.max(0, stride);
      const strideLiftR = Math.max(0, -stride);
      leftArm = {
        shoulderPitch: -0.08 - stride * 0.42 * intensity,
        shoulderYaw: 0.04,
        shoulderRoll: 0.46,
        elbowFlex: -0.45 - Math.max(0, -stride) * 0.18,
        elbowRoll: -0.06,
        wristRoll: -0.72,
        wristPitch: -0.14,
        wristTilt: 0.12,
        hand: RELAXED_HAND,
      };
      rightArm = {
        shoulderPitch: -0.08 + stride * 0.42 * intensity,
        shoulderYaw: 0.04,
        shoulderRoll: 0.46,
        elbowFlex: -0.45 - Math.max(0, stride) * 0.18,
        elbowRoll: -0.06,
        wristRoll: 0.72,
        wristPitch: -0.14,
        wristTilt: 0.12,
        hand: RELAXED_HAND,
      };
      leftLeg = {
        hipPitch: -stride * 0.34 * intensity,
        hipRoll: 0.04 + strideLiftL * 0.04,
        kneeFlex: 0.04 + strideLiftL * 0.34 * intensity,
        anklePitch: stride * 0.18 - strideLiftL * 0.12,
        ankleRoll: stride * 0.04,
        footYaw: strideLiftL * 0.06,
      };
      rightLeg = {
        hipPitch: stride * 0.34 * intensity,
        hipRoll: 0.04 + strideLiftR * 0.04,
        kneeFlex: 0.04 + strideLiftR * 0.34 * intensity,
        anklePitch: -stride * 0.18 - strideLiftR * 0.12,
        ankleRoll: -stride * 0.04,
        footYaw: strideLiftR * 0.06,
      };
      bodyBobY = Math.abs(Math.sin(t * 5.4)) * 0.016 * intensity;
      bodyLeanX = stride * 0.042 * intensity;
      headRoll = -stride * 0.06 * intensity;
      headPitch = -0.02 + Math.abs(stride) * 0.035;
      break;
    }

    // 1c. Happy Bounce — Joyful knee bend + hop
    case 'happy_bounce': {
      const hop = Math.max(0, Math.sin(t * 6.8));
      const cheer = Math.sin(t * 6.8) * 0.2 * intensity;
      leftArm = {
        shoulderPitch: -1.45 - hop * 0.35 * intensity,
        shoulderYaw: 0,
        shoulderRoll: 0.36,
        elbowFlex: -0.68 + cheer * 0.25,
        elbowRoll: 0,
        wristRoll: 0.22,
        wristPitch: -0.14,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -1.45 - hop * 0.35 * intensity,
        shoulderYaw: 0,
        shoulderRoll: 0.36,
        elbowFlex: -0.68 - cheer * 0.25,
        elbowRoll: 0,
        wristRoll: -0.22,
        wristPitch: -0.14,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      leftLeg = {
        hipPitch: -0.06 - (1 - hop) * 0.1,
        hipRoll: 0.05,
        kneeFlex: 0.1 + (1 - hop) * 0.2,
        anklePitch: -0.04 - (1 - hop) * 0.1,
        ankleRoll: 0,
        footYaw: 0,
      };
      rightLeg = { ...leftLeg };
      bodyBobY = hop * 0.042 * intensity;
      headRoll = Math.sin(t * 3.4) * 0.12 * intensity;
      break;
    }

    // 1d. Happy Foot Wiggle — Playful oval-foot taps & cute side-to-side wiggles
    case 'happy_foot_wiggle': {
      const alt = Math.sin(t * 4.5);
      const wiggle = Math.sin(t * 10.5) * intensity;
      const leftLift = Math.max(0, alt);
      const rightLift = Math.max(0, -alt);
      leftArm = {
        shoulderPitch: -0.52 - leftLift * 0.25 * intensity,
        shoulderYaw: 0.04,
        shoulderRoll: 0.62 + leftLift * 0.15,
        elbowFlex: -0.52,
        elbowRoll: -0.18,
        wristRoll: -0.35 + wiggle * 0.16,
        wristPitch: -0.1,
        wristTilt: 0.1,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -0.52 - rightLift * 0.25 * intensity,
        shoulderYaw: 0.04,
        shoulderRoll: 0.62 + rightLift * 0.15,
        elbowFlex: -0.52,
        elbowRoll: -0.18,
        wristRoll: 0.35 - wiggle * 0.16,
        wristPitch: -0.1,
        wristTilt: 0.1,
        hand: OPEN_HAND,
      };
      leftLeg = {
        hipPitch: -0.04 - leftLift * 0.14 * intensity,
        hipRoll: 0.05 + leftLift * 0.06,
        kneeFlex: 0.06 + leftLift * 0.16 * intensity,
        anklePitch: -0.02 - leftLift * 0.22 + wiggle * 0.08 * leftLift,
        ankleRoll: wiggle * 0.18 * (0.35 + 0.65 * leftLift),
        footYaw: wiggle * 0.26 * (0.4 + 0.6 * leftLift),
      };
      rightLeg = {
        hipPitch: -0.04 - rightLift * 0.14 * intensity,
        hipRoll: 0.05 + rightLift * 0.06,
        kneeFlex: 0.06 + rightLift * 0.16 * intensity,
        anklePitch: -0.02 - rightLift * 0.22 - wiggle * 0.08 * rightLift,
        ankleRoll: -wiggle * 0.18 * (0.35 + 0.65 * rightLift),
        footYaw: -wiggle * 0.26 * (0.4 + 0.6 * rightLift),
      };
      bodyBobY = Math.abs(alt) * 0.012 * intensity;
      bodyLeanX = alt * 0.045 * intensity;
      headRoll = alt * 0.13 * intensity;
      earWiggle = Math.sin(t * 7.5) * 0.08 * intensity;
      break;
    }

    // 1e. Excited Jump — Tiny anticipation crouch, safe baby-robot hop, and cushioned landing
    case 'excited_jump': {
      const phase = (t * 2.1) % 1;
      let crouch = 0;
      let air = 0;
      if (phase < 0.26) {
        crouch = Math.sin((phase / 0.26) * Math.PI);
      } else if (phase < 0.68) {
        air = Math.sin(((phase - 0.26) / 0.42) * Math.PI);
      } else {
        crouch = Math.sin(((phase - 0.68) / 0.32) * Math.PI) * 0.65;
      }
      leftArm = {
        shoulderPitch: -0.45 - air * 1.48 * intensity + crouch * 0.35,
        shoulderYaw: 0,
        shoulderRoll: 0.45 + air * 0.22,
        elbowFlex: -0.58 + air * 0.18,
        elbowRoll: 0,
        wristRoll: 0.24,
        wristPitch: -0.14,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -0.45 - air * 1.48 * intensity + crouch * 0.35,
        shoulderYaw: 0,
        shoulderRoll: 0.45 + air * 0.22,
        elbowFlex: -0.58 + air * 0.18,
        elbowRoll: 0,
        wristRoll: -0.24,
        wristPitch: -0.14,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      leftLeg = {
        hipPitch: -0.02 - crouch * 0.22 - air * 0.14,
        hipRoll: 0.04 + air * 0.06,
        kneeFlex: 0.04 + crouch * 0.42 + air * 0.24,
        anklePitch: -0.02 - crouch * 0.2 + air * 0.28,
        ankleRoll: 0,
        footYaw: air * 0.08,
      };
      rightLeg = { ...leftLeg };
      bodyBobY = (air * 0.056 - crouch * 0.016) * intensity;
      headPitch = -0.06 - air * 0.09;
      headRoll = Math.sin(t * 4.2) * 0.08 * intensity;
      earWiggle = air * 0.11 * intensity;
      break;
    }

    // Hands on Hips (Playful confident pose)
    case 'hands_on_hips':
      leftArm = buildHipRestArmPose('left', { breathe });
      rightArm = buildHipRestArmPose('right', { breathe: -breathe });
      if (effectiveEmotion === 'excited' || effectiveEmotion === 'happy') {
        bodyBobY = Math.max(0, Math.sin(t * 2.4)) * 0.005 * intensity;
      }
      break;

    // 2. Happy — One paw lifted in cute upright wave beside cheek, other paw stays on hip
    case 'wave_one_hand_other_on_hip':
    case 'wave':
      rightArm = {
        shoulderPitch: -0.1 * Math.min(1.12, intensity),
        shoulderYaw: -0.38,
        shoulderRoll: 1.32 + Math.sin(t * 7.0) * 0.1 * intensity,
        elbowFlex: -0.14 + Math.sin(t * 7.0) * 0.06 * intensity,
        elbowRoll: 1.08 + Math.sin(t * 7.0) * 0.08 * intensity,
        wristRoll: 0.34 + Math.sin(t * 7.0) * 0.2 * intensity,
        wristPitch: 0.24,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      bodyBobY = Math.abs(Math.sin(t * 3.5)) * 0.012 * intensity;
      break;

    // 3. Excited — Both paws raised upward with small celebratory movement
    case 'excited_both_paws_up': {
      const cheer = Math.sin(t * 7.6) * 0.16 * intensity;
      leftArm = {
        shoulderPitch: -1.96 + cheer,
        shoulderYaw: 0,
        shoulderRoll: 0.42,
        elbowFlex: -0.52 + cheer * 0.4,
        elbowRoll: 0,
        wristRoll: 0.24,
        wristPitch: -0.16,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -1.96 - cheer,
        shoulderYaw: 0,
        shoulderRoll: 0.42,
        elbowFlex: -0.52 - cheer * 0.4,
        elbowRoll: 0,
        wristRoll: -0.24,
        wristPitch: -0.16,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      bodyBobY = Math.abs(Math.sin(t * 6.4)) * 0.02 * intensity;
      earWiggle = Math.sin(t * 7.6) * 0.09 * intensity;
      break;
    }

    // 4. Funny / Laughing — One paw covering mouth, other on hip, laughing body shake
    case 'laugh_cover_mouth_other_on_hip': {
      const giggle = Math.sin(t * 11.5);
      rightArm = {
        shoulderPitch: -1.96 + giggle * 0.06 * intensity,
        shoulderYaw: 0.1,
        shoulderRoll: 0.12,
        elbowFlex: -0.78,
        elbowRoll: -0.8,
        wristRoll: 0.48,
        wristPitch: 0.14,
        wristTilt: -0.14,
        hand: OPEN_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe: giggle * 0.04 });
      bodyBobY = Math.abs(giggle) * 0.018 * intensity;
      bodyLeanX = Math.sin(t * 5.75) * 0.045 * intensity;
      headRoll = Math.sin(t * 5.75) * 0.13 * intensity;
      headPitch = -0.05 + Math.abs(giggle) * 0.07 * intensity;
      earWiggle = giggle * 0.1 * intensity;
      break;
    }

    // 5. Thinking — One paw touching side of head/chin, other on hip, curious head tilt
    case 'think_chin_other_on_hip':
    case 'thinking_pose':
      rightArm = {
        shoulderPitch: -1.86,
        shoulderYaw: 0.12,
        shoulderRoll: 0.02,
        elbowFlex: -0.82 + Math.sin(t * 1.9) * 0.04,
        elbowRoll: -0.82,
        wristRoll: 0.52,
        wristPitch: 0.18,
        wristTilt: -0.12,
        hand: {
          thumbCurl: 0.34,
          thumbOppose: 0.55,
          indexCurl: 0.24,
          middleCurl: 0.62,
          ringCurl: 0.68,
          pinkyCurl: 0.72,
          spread: 0.1,
        },
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      headRoll = -0.16 * intensity;
      headYaw = 0.18 * intensity;
      headPitch = -0.09 * intensity;
      break;

    // 6. Explaining — One paw forward with open-palm gesture, other on hip
    case 'explain_open_palm_other_on_hip': {
      const pulse = Math.sin(t * 3.2) * 0.08 * intensity;
      rightArm = {
        shoulderPitch: -0.94 + pulse,
        shoulderYaw: -0.08,
        shoulderRoll: 0.24,
        elbowFlex: -0.78 - pulse * 0.6,
        elbowRoll: -0.1,
        wristRoll: -0.22,
        wristPitch: -0.44,
        wristTilt: 0.08,
        hand: OPEN_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      headPitch = 0.02 + Math.sin(t * 3.2) * 0.04;
      break;
    }

    // 7. Confused — One paw raised with palm facing upward, other on hip, tilted head
    case 'confused_palm_up_other_on_hip': {
      const shrug = Math.sin(t * 2.4) * 0.06 * intensity;
      rightArm = {
        shoulderPitch: -0.82 + shrug,
        shoulderYaw: -0.22,
        shoulderRoll: 0.48,
        elbowFlex: -0.96,
        elbowRoll: 0.12,
        wristRoll: -0.12,
        wristPitch: -0.78,
        wristTilt: 0.2,
        hand: OPEN_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      headRoll = 0.24 * intensity;
      headYaw = -0.12;
      break;
    }

    // 8. Sad / Comforting — Both paws move gently toward chest, soft caring pose
    case 'comforting_pose': {
      const cradle = Math.sin(t * 2.0) * 0.045;
      leftArm = {
        shoulderPitch: -0.82 + cradle,
        shoulderYaw: 0.22,
        shoulderRoll: 0.14,
        elbowFlex: -0.96,
        elbowRoll: -0.72,
        wristRoll: 0.85,
        wristPitch: 0.08,
        wristTilt: 0.12,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -0.82 - cradle,
        shoulderYaw: 0.22,
        shoulderRoll: 0.14,
        elbowFlex: -0.96,
        elbowRoll: -0.72,
        wristRoll: -0.85,
        wristPitch: 0.08,
        wristTilt: 0.12,
        hand: OPEN_HAND,
      };
      bodyPitchX = 0.035;
      headRoll = -0.14 * intensity;
      break;
    }

    // 9. Proud — Both paws confidently on hips, chest slightly raised
    case 'proud_hands_on_hips':
      leftArm = buildHipRestArmPose('left', { breathe, proud: true });
      rightArm = buildHipRestArmPose('right', { breathe: -breathe, proud: true });
      chestLift = 0.02;
      bodyPitchX = -0.055;
      headPitch = -0.08;
      headRoll = 0.06;
      bodyBobY = 0.008 + Math.sin(t * 2.2) * 0.005;
      break;

    // 10. Surprised — Both paws raised near cheeks, elbows outward
    case 'surprised_paws_near_cheeks': {
      const gasp = Math.sin(t * 6.2) * 0.04 * intensity;
      leftArm = {
        shoulderPitch: -2.08 + gasp,
        shoulderYaw: 0.08,
        shoulderRoll: 0.34,
        elbowFlex: -0.58,
        elbowRoll: -0.82,
        wristRoll: 0.85,
        wristPitch: 0.06,
        wristTilt: -0.1,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -2.08 + gasp,
        shoulderYaw: 0.08,
        shoulderRoll: 0.34,
        elbowFlex: -0.58,
        elbowRoll: -0.82,
        wristRoll: -0.85,
        wristPitch: 0.06,
        wristTilt: -0.1,
        hand: OPEN_HAND,
      };
      bodyBobY = 0.015 + Math.abs(gasp) * 0.2;
      headPitch = -0.07;
      earWiggle = 0.08 * intensity;
      break;
    }

    // 11. Greeting — One paw waves warmly, other rests on hip
    case 'greeting_wave_other_on_hip':
    case 'gentle_greeting':
      rightArm = {
        shoulderPitch: -1.35 * Math.min(1.1, intensity),
        shoulderYaw: 0,
        shoulderRoll: 0.32 + Math.sin(t * 4.8) * 0.16 * intensity,
        elbowFlex: -0.88,
        elbowRoll: 0,
        wristRoll: -0.15 + Math.sin(t * 4.8) * 0.26 * intensity,
        wristPitch: -0.12,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      bodyLeanX = 0.035;
      break;

    // 12. Goodbye — One paw waves slowly, other rests on hip
    case 'goodbye_slow_wave_other_on_hip':
      rightArm = {
        shoulderPitch: -1.48 * Math.min(1.08, intensity),
        shoulderYaw: 0,
        shoulderRoll: 0.36 + Math.sin(t * 2.6) * 0.2 * intensity,
        elbowFlex: -0.76 + Math.sin(t * 2.6) * 0.14 * intensity,
        elbowRoll: 0,
        wristRoll: -0.12 + Math.sin(t * 2.6) * 0.32 * intensity,
        wristPitch: -0.14,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      headRoll = 0.1 + Math.sin(t * 2.6) * 0.04;
      break;

    // 13. Celebration — Both paws raised, cute bouncing movement
    case 'celebration': {
      const cheer = Math.sin(t * 8.2) * 0.2 * intensity;
      leftArm = {
        shoulderPitch: -2.1 + cheer,
        shoulderYaw: 0,
        shoulderRoll: 0.45,
        elbowFlex: -0.42 + cheer * 0.5,
        elbowRoll: 0,
        wristRoll: 0.28,
        wristPitch: -0.16,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -2.1 - cheer,
        shoulderYaw: 0,
        shoulderRoll: 0.45,
        elbowFlex: -0.42 - cheer * 0.5,
        elbowRoll: 0,
        wristRoll: -0.28,
        wristPitch: -0.16,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      bodyBobY = Math.abs(Math.sin(t * 6.8)) * 0.024 * intensity;
      break;
    }

    // 14. Serious / Warning — One paw raised gently as caution gesture, other on hip
    case 'warning_caution_other_on_hip':
      rightArm = {
        shoulderPitch: -1.16,
        shoulderYaw: -0.04,
        shoulderRoll: 0.14,
        elbowFlex: -0.62,
        elbowRoll: -0.08,
        wristRoll: -0.05,
        wristPitch: -0.12,
        wristTilt: 0,
        hand: CAUTION_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe: 0 });
      headRoll = 0;
      headPitch = 0.02;
      bodyBobY = Math.sin(t * 1.4) * 0.002;
      break;

    // 15. Sleepy — Seated cozy sleep posture with folded paws & lowered head
    case 'hands_fold':
      postureMode = 'sitting';
      leftLeg = { ...SITTING_LEG_POSE };
      rightLeg = { ...SITTING_LEG_POSE };
      leftArm = {
        shoulderPitch: -0.56,
        shoulderYaw: 0.16,
        shoulderRoll: -0.14,
        elbowFlex: -1.2,
        elbowRoll: -0.48,
        wristRoll: 0.56,
        wristPitch: 0.16,
        wristTilt: 0.1,
        hand: FOLDED_HAND,
      };
      rightArm = {
        shoulderPitch: -0.56,
        shoulderYaw: 0.16,
        shoulderRoll: -0.14,
        elbowFlex: -1.2,
        elbowRoll: -0.48,
        wristRoll: -0.56,
        wristPitch: 0.16,
        wristTilt: 0.1,
        hand: FOLDED_HAND,
      };
      bodyBobY = -0.056 + Math.sin(t * 1.1) * 0.002;
      break;

    // --- Preserved Classic Cute Paw Interactions (One-handed poses keep left paw on hip!) ---
    case 'thumbs_up':
      rightArm = {
        shoulderPitch: -1.16,
        shoulderYaw: 0,
        shoulderRoll: 0.22,
        elbowFlex: -1.15 + Math.sin(t * 3.8) * 0.08 * intensity,
        elbowRoll: 0,
        wristRoll: -0.95,
        wristPitch: -0.18,
        wristTilt: 0,
        hand: THUMBS_UP_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      break;

    case 'heart_gesture': {
      const pulse = Math.sin(t * 3.4) * 0.04 * intensity;
      leftArm = {
        shoulderPitch: -1.18 + pulse,
        shoulderYaw: 0.15,
        shoulderRoll: -0.18,
        elbowFlex: -1.18,
        elbowRoll: -0.32,
        wristRoll: 1.05,
        wristPitch: 0.28,
        wristTilt: 0,
        hand: HEART_HAND,
      };
      rightArm = {
        shoulderPitch: -1.18 + pulse,
        shoulderYaw: 0.15,
        shoulderRoll: -0.18,
        elbowFlex: -1.18,
        elbowRoll: -0.32,
        wristRoll: -1.05,
        wristPitch: 0.28,
        wristTilt: 0,
        hand: HEART_HAND,
      };
      headRoll = 0.12 * Math.sin(t * 1.7);
      bodyBobY = Math.abs(Math.sin(t * 2.6)) * 0.01 * intensity;
      break;
    }

    case 'clapping': {
      const clapWave = Math.sin(t * 9.5);
      const together = clapWave > 0 ? 1 : 0;
      const roll = -0.24 + (1 - together) * 0.24;
      leftArm = {
        shoulderPitch: -1.08,
        shoulderYaw: 0.12,
        shoulderRoll: roll,
        elbowFlex: -1.06 - together * 0.12,
        elbowRoll: -0.24,
        wristRoll: 1.25,
        wristPitch: -0.12,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -1.08,
        shoulderYaw: 0.12,
        shoulderRoll: roll,
        elbowFlex: -1.06 - together * 0.12,
        elbowRoll: -0.24,
        wristRoll: -1.25,
        wristPitch: -0.12,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      bodyBobY = Math.abs(clapWave) * 0.018 * intensity;
      earWiggle = clapWave * 0.08 * intensity;
      break;
    }

    case 'petting': {
      const stroke = Math.sin(t * 3.6);
      rightArm = {
        shoulderPitch: -1.12 + stroke * 0.16 * intensity,
        shoulderYaw: 0,
        shoulderRoll: 0.08,
        elbowFlex: -0.58 - stroke * 0.22 * intensity,
        elbowRoll: 0,
        wristRoll: 0.1,
        wristPitch: 0.55 + stroke * 0.18,
        wristTilt: 0,
        hand: PETTING_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      headRoll = -0.12;
      break;
    }

    case 'holding_object': {
      const admire = Math.sin(t * 2.6) * 0.05 * intensity;
      rightArm = {
        shoulderPitch: -0.96 + admire,
        shoulderYaw: 0,
        shoulderRoll: 0.08,
        elbowFlex: -1.02,
        elbowRoll: 0,
        wristRoll: 0.18,
        wristPitch: -0.62,
        wristTilt: 0,
        hand: HOLDING_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      headPitch = 0.08;
      headYaw = -0.12;
      break;
    }

    case 'pointing':
      rightArm = {
        shoulderPitch: -1.28,
        shoulderYaw: 0,
        shoulderRoll: 0.12,
        elbowFlex: -0.28 + Math.sin(t * 3.2) * 0.07 * intensity,
        elbowRoll: 0,
        wristRoll: 0.1,
        wristPitch: -0.1,
        wristTilt: 0,
        hand: POINTING_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      break;

    case 'open_palm':
      leftArm = {
        shoulderPitch: -0.82,
        shoulderYaw: 0,
        shoulderRoll: 0.34,
        elbowFlex: -0.68,
        elbowRoll: 0,
        wristRoll: 0.35,
        wristPitch: -0.35,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -0.82,
        shoulderYaw: 0,
        shoulderRoll: 0.34,
        elbowFlex: -0.68,
        elbowRoll: 0,
        wristRoll: -0.35,
        wristPitch: -0.35,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      break;

    case 'simulated_handshake':
      rightArm = {
        shoulderPitch: -0.92,
        shoulderYaw: 0,
        shoulderRoll: 0.06,
        elbowFlex: -0.56 + Math.sin(t * 4.5) * 0.14 * intensity,
        elbowRoll: 0,
        wristRoll: -0.95,
        wristPitch: -0.12,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      leftArm = buildHipRestArmPose('left', { breathe });
      bodyLeanX = 0.04;
      break;

    case 'dance': {
      const groove = Math.sin(t * 6.0);
      leftArm = {
        shoulderPitch: -1.2 + groove * 0.65 * intensity,
        shoulderYaw: 0,
        shoulderRoll: 0.32 + Math.cos(t * 6.0) * 0.22 * intensity,
        elbowFlex: -0.92 + groove * 0.35 * intensity,
        elbowRoll: 0,
        wristRoll: groove * 0.42,
        wristPitch: -0.1,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -1.2 - groove * 0.65 * intensity,
        shoulderYaw: 0,
        shoulderRoll: 0.32 - Math.cos(t * 6.0) * 0.22 * intensity,
        elbowFlex: -0.92 - groove * 0.35 * intensity,
        elbowRoll: 0,
        wristRoll: -groove * 0.42,
        wristPitch: -0.1,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      leftLeg = {
        hipPitch: -0.04 + Math.max(0, groove) * 0.16 * intensity,
        hipRoll: 0.05 + Math.max(0, groove) * 0.05,
        kneeFlex: 0.08 + Math.max(0, -groove) * 0.3 * intensity,
        anklePitch: -0.04 - Math.max(0, -groove) * 0.16 * intensity,
        ankleRoll: groove * 0.08 * intensity,
        footYaw: groove * 0.14 * intensity,
      };
      rightLeg = {
        hipPitch: -0.04 + Math.max(0, -groove) * 0.16 * intensity,
        hipRoll: 0.05 + Math.max(0, -groove) * 0.05,
        kneeFlex: 0.08 + Math.max(0, groove) * 0.3 * intensity,
        anklePitch: -0.04 - Math.max(0, groove) * 0.16 * intensity,
        ankleRoll: -groove * 0.08 * intensity,
        footYaw: -groove * 0.14 * intensity,
      };
      bodyBobY = Math.abs(Math.sin(t * 6.0)) * 0.02 * intensity;
      bodyLeanX = groove * 0.045 * intensity;
      break;
    }

    case 'hug': {
      const sway = Math.sin(t * 3.4) * 0.08 * intensity;
      leftArm = {
        shoulderPitch: -1.62 + sway,
        shoulderYaw: 0,
        shoulderRoll: 0.56,
        elbowFlex: -0.34,
        elbowRoll: 0,
        wristRoll: 0.48,
        wristPitch: -0.22,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -1.62 - sway,
        shoulderYaw: 0,
        shoulderRoll: 0.56,
        elbowFlex: -0.34,
        elbowRoll: 0,
        wristRoll: -0.48,
        wristPitch: -0.22,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      bodyBobY = Math.abs(Math.sin(t * 3.4)) * 0.015 * intensity;
      break;
    }

    case 'peekaboo': {
      const cycle = Math.sin(t * 2.4);
      const hiding = cycle > -0.15;
      if (hiding) {
        leftArm = {
          shoulderPitch: -1.86,
          shoulderYaw: 0.14,
          shoulderRoll: -0.14,
          elbowFlex: -1.52,
          elbowRoll: -0.32,
          wristRoll: 0.38,
          wristPitch: 0.14,
          wristTilt: 0,
          hand: OPEN_HAND,
        };
        rightArm = {
          shoulderPitch: -1.86,
          shoulderYaw: 0.14,
          shoulderRoll: -0.14,
          elbowFlex: -1.52,
          elbowRoll: -0.32,
          wristRoll: -0.38,
          wristPitch: 0.14,
          wristTilt: 0,
          hand: OPEN_HAND,
        };
        headPitch = 0.08;
      } else {
        leftArm = {
          shoulderPitch: -1.55,
          shoulderYaw: 0,
          shoulderRoll: 0.72,
          elbowFlex: -0.32,
          elbowRoll: 0,
          wristRoll: 0.3,
          wristPitch: -0.15,
          wristTilt: 0,
          hand: OPEN_HAND,
        };
        rightArm = {
          shoulderPitch: -1.55,
          shoulderYaw: 0,
          shoulderRoll: 0.72,
          elbowFlex: -0.32,
          elbowRoll: 0,
          wristRoll: -0.3,
          wristPitch: -0.15,
          wristTilt: 0,
          hand: OPEN_HAND,
        };
        headPitch = -0.1;
        bodyBobY = 0.022 * intensity;
      }
      break;
    }

    case 'shy_pose':
      leftArm = {
        shoulderPitch: -0.68,
        shoulderYaw: 0.14,
        shoulderRoll: -0.12,
        elbowFlex: -1.35 + Math.sin(t * 3.2) * 0.06,
        elbowRoll: -0.35,
        wristRoll: 0.32,
        wristPitch: 0.12,
        wristTilt: 0,
        hand: FOLDED_HAND,
      };
      rightArm = {
        shoulderPitch: -0.68,
        shoulderYaw: 0.14,
        shoulderRoll: -0.12,
        elbowFlex: -1.35 - Math.sin(t * 3.2) * 0.06,
        elbowRoll: -0.35,
        wristRoll: -0.32,
        wristPitch: 0.12,
        wristTilt: 0,
        hand: FOLDED_HAND,
      };
      headPitch = 0.18;
      headYaw = -0.16;
      headRoll = 0.14;
      break;

    case 'baby_bounce': {
      const hop = Math.abs(Math.sin(t * 6.8));
      leftArm = {
        shoulderPitch: -1.35 - hop * 0.45 * intensity,
        shoulderYaw: 0,
        shoulderRoll: 0.38,
        elbowFlex: -0.72,
        elbowRoll: 0,
        wristRoll: Math.sin(t * 8.0) * 0.4,
        wristPitch: -0.12,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -1.35 - (1 - hop) * 0.45 * intensity,
        shoulderYaw: 0,
        shoulderRoll: 0.38,
        elbowFlex: -0.72,
        elbowRoll: 0,
        wristRoll: -Math.sin(t * 8.0) * 0.4,
        wristPitch: -0.12,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      bodyBobY = hop * 0.036 * intensity;
      headRoll = Math.sin(t * 6.8) * 0.16 * intensity;
      earWiggle = Math.sin(t * 9.0) * 0.11 * intensity;
      break;
    }

    case 'tickle_laugh': {
      const wiggle = Math.sin(t * 10.5);
      leftArm = {
        shoulderPitch: -1.1 + wiggle * 0.32 * intensity,
        shoulderYaw: 0,
        shoulderRoll: 0.22 + Math.abs(wiggle) * 0.25,
        elbowFlex: -1.25 + wiggle * 0.25,
        elbowRoll: -0.2,
        wristRoll: wiggle * 0.5,
        wristPitch: 0.1,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -1.1 - wiggle * 0.32 * intensity,
        shoulderYaw: 0,
        shoulderRoll: 0.22 + Math.abs(wiggle) * 0.25,
        elbowFlex: -1.25 - wiggle * 0.25,
        elbowRoll: -0.2,
        wristRoll: -wiggle * 0.5,
        wristPitch: 0.1,
        wristTilt: 0,
        hand: OPEN_HAND,
      };
      bodyBobY = Math.abs(wiggle) * 0.028 * intensity;
      headRoll = Math.sin(t * 7.5) * 0.18 * intensity;
      headPitch = -0.06 + Math.sin(t * 11.0) * 0.1 * intensity;
      earWiggle = wiggle * 0.12 * intensity;
      break;
    }
  }

  // Gaze pupil offsets synced with emotion
  let pupilOffsetX = Math.sin(t * 0.85) * 0.24;
  let pupilOffsetY = Math.cos(t * 0.6) * 0.08;
  if (effectiveEmotion === 'thinking') {
    pupilOffsetX = 0.34;
    pupilOffsetY = -0.42;
  } else if (effectiveEmotion === 'shy') {
    pupilOffsetX = -0.18;
    pupilOffsetY = 0.44;
  } else if (effectiveEmotion === 'sarcastic') {
    pupilOffsetX = 0.48;
    pupilOffsetY = -0.06;
  } else if (effectiveEmotion === 'sad') {
    pupilOffsetY = 0.35;
  } else if (effectiveEmotion === 'sleepy') {
    pupilOffsetX = 0;
    pupilOffsetY = 0.2;
  }

  // Mouth sync: real-time live voice amplitude takes priority over fallback speech cadence;
  // stays closed while listening so Momo visually listens attentively.
  let mouthOpen = 0;
  if (typeof liveAudioLevel === 'number' && liveAudioLevel > 0.02) {
    mouthOpen = Math.min(1, 0.14 + liveAudioLevel * 1.15);
  } else if (effectiveEmotion === 'listening') {
    mouthOpen = 0;
  } else if (isSpeaking || effectiveEmotion === 'talking') {
    mouthOpen = 0.2 + Math.abs(Math.sin(time * 11.2) * 0.55 + Math.cos(time * 6.4) * 0.28) * 0.85;
  } else if (effectiveEmotion === 'laughing' || effectiveEmotion === 'excited') {
    mouthOpen = 0.42 + Math.abs(Math.sin(time * 8.5)) * 0.45;
  }

  // Emotion-coordinated cute body motion (laughter shake, curious tilt, speaking sway, celebratory bounce)
  if (!sleepMode) {
    if (effectiveEmotion === 'laughing' || effectiveEmotion === 'mischievous') {
      if (effectiveGesture === 'standing_idle' || effectiveGesture === 'neutral_pose') {
        bodyLeanX += Math.sin(t * 9.5) * 0.034 * intensity;
        bodyPitchX += Math.sin(t * 11.5) * 0.02 * intensity;
        chestLift += Math.abs(Math.sin(t * 11.5)) * 0.006 * intensity;
      }
    } else if (effectiveEmotion === 'curious' || effectiveEmotion === 'confused') {
      bodyLeanX += 0.038 * intensity;
      bodyPitchX += -0.022 * intensity;
    } else if (effectiveEmotion === 'excited' || effectiveEmotion === 'celebrating') {
      chestLift += Math.abs(Math.sin(t * 6.8)) * 0.0065 * intensity;
    } else if (effectiveEmotion === 'happy' || effectiveEmotion === 'playful') {
      if (effectiveGesture === 'standing_idle' || effectiveGesture === 'neutral_pose') {
        chestLift += Math.abs(Math.sin(t * 4.2)) * 0.0035 * intensity;
        bodyLeanX += Math.sin(t * 2.8) * 0.015 * intensity;
      }
    }

    if (isSpeaking || effectiveEmotion === 'talking') {
      bodyLeanX += Math.sin(t * 3.1) * 0.022;
      bodyPitchX += Math.sin(t * 4.4) * 0.018;
      chestLift += Math.abs(Math.sin(t * 5.2)) * 0.004;
    }
  }

  // Subtle toy-robotic secondary hair motion (bounces when excited/celebrating, flutters on laugh, tilts when curious, neutral at rest)
  let hairBounceY = 0;
  let hairTiltZ = 0;
  let hairPitchX = 0;
  if (!sleepMode) {
    if (
      effectiveEmotion === 'excited' ||
      effectiveEmotion === 'celebrating' ||
      effectiveGesture === 'happy_bounce' ||
      effectiveGesture === 'excited_jump' ||
      effectiveGesture === 'celebration' ||
      effectiveGesture === 'baby_bounce'
    ) {
      hairBounceY = Math.abs(Math.sin(t * 6.8)) * 0.016 * intensity;
      hairPitchX = -Math.sin(t * 6.8) * 0.085 * intensity;
      hairTiltZ = Math.sin(t * 3.4) * 0.04 * intensity;
    } else if (
      effectiveEmotion === 'laughing' ||
      effectiveEmotion === 'mischievous' ||
      effectiveGesture === 'tickle_laugh' ||
      effectiveGesture === 'laugh_cover_mouth_other_on_hip'
    ) {
      hairBounceY = Math.abs(Math.sin(t * 11.5)) * 0.012 * intensity;
      hairTiltZ = Math.sin(t * 11.5) * 0.095 * intensity;
      hairPitchX = Math.cos(t * 11.5) * 0.055 * intensity;
    } else if (
      effectiveEmotion === 'curious' ||
      effectiveEmotion === 'confused' ||
      effectiveGesture === 'confused_palm_up_other_on_hip'
    ) {
      hairTiltZ = (0.09 + Math.sin(t * 2.2) * 0.02) * intensity;
      hairPitchX = -0.028 * intensity;
    } else if (
      isSpeaking ||
      effectiveEmotion === 'talking' ||
      effectiveGesture === 'dance' ||
      effectiveGesture === 'happy_foot_wiggle'
    ) {
      hairBounceY = Math.abs(Math.sin(t * 5.2)) * 0.0065;
      hairTiltZ = Math.sin(t * 3.1) * 0.032;
    }
  }

  const tailSegments = evaluateMomoTail({
    action: effectiveTail,
    time,
    speed: tailSpeed * animationSpeed,
    range: tailRange,
    intensity: tailIntensity * (0.65 + 0.35 * intensity),
    sleepMode,
    dockAligned: chargingMode === 'wireless',
  });

  return {
    headYaw: clamp(headYaw, MOMO_JOINT_LIMITS.headYaw[0], MOMO_JOINT_LIMITS.headYaw[1]),
    headPitch: clamp(headPitch, MOMO_JOINT_LIMITS.headPitch[0], MOMO_JOINT_LIMITS.headPitch[1]),
    headRoll: clamp(headRoll, MOMO_JOINT_LIMITS.headRoll[0], MOMO_JOINT_LIMITS.headRoll[1]),
    leftArm: clampArm(leftArm),
    rightArm: clampArm(rightArm),
    leftLeg: clampLeg(leftLeg),
    rightLeg: clampLeg(rightLeg),
    postureMode,
    tailSegments,
    bodyBobY,
    bodyLeanX,
    bodyPitchX,
    chestLift,
    breathScale,
    hairBounceY,
    hairTiltZ,
    hairPitchX,
    earWiggle,
    blinkFactor: clamp(blinkFactor, 0, 1),
    mouthOpen: clamp(mouthOpen, 0, 1),
    pupilOffsetX: clamp(pupilOffsetX, -1, 1),
    pupilOffsetY: clamp(pupilOffsetY, -1, 1),
    blushBoost: clamp(blushBoost + (effectiveGesture === 'shy_pose' ? 0.45 : 0), 0, 1),
    activeEmotion: effectiveEmotion,
    activeGesture: effectiveGesture,
    isSpeaking,
    sleepMode,
    chargingMode,
    batteryPercent,
  };
}

function lerpLeg(c: MomoLegJoints, t: MomoLegJoints, a: number): MomoLegJoints {
  const cRoll = c.ankleRoll ?? 0;
  const tRoll = t.ankleRoll ?? 0;
  const cYaw = c.footYaw ?? 0;
  const tYaw = t.footYaw ?? 0;
  return clampLeg({
    hipPitch: c.hipPitch + (t.hipPitch - c.hipPitch) * a,
    hipRoll: c.hipRoll + (t.hipRoll - c.hipRoll) * a,
    kneeFlex: c.kneeFlex + (t.kneeFlex - c.kneeFlex) * a,
    anklePitch: c.anklePitch + (t.anklePitch - c.anklePitch) * a,
    ankleRoll: cRoll + (tRoll - cRoll) * a,
    footYaw: cYaw + (tYaw - cYaw) * a,
  });
}

function lerpHand(c: MomoHandJoints, t: MomoHandJoints, a: number): MomoHandJoints {
  const cRing = c.ringCurl ?? c.middleCurl;
  const tRing = t.ringCurl ?? t.middleCurl;
  const cPinky = c.pinkyCurl ?? cRing;
  const tPinky = t.pinkyCurl ?? tRing;
  const cOpp = c.thumbOppose ?? 0.4;
  const tOpp = t.thumbOppose ?? 0.4;
  return {
    thumbCurl: c.thumbCurl + (t.thumbCurl - c.thumbCurl) * a,
    thumbOppose: cOpp + (tOpp - cOpp) * a,
    indexCurl: c.indexCurl + (t.indexCurl - c.indexCurl) * a,
    middleCurl: c.middleCurl + (t.middleCurl - c.middleCurl) * a,
    ringCurl: cRing + (tRing - cRing) * a,
    pinkyCurl: cPinky + (tPinky - cPinky) * a,
    spread: c.spread + (t.spread - c.spread) * a,
  };
}

function lerpArm(c: MomoArmJoints, t: MomoArmJoints, a: number): MomoArmJoints {
  const cSy = c.shoulderYaw ?? 0;
  const tSy = t.shoulderYaw ?? 0;
  const cEr = c.elbowRoll ?? 0;
  const tEr = t.elbowRoll ?? 0;
  const cWp = c.wristPitch ?? 0;
  const tWp = t.wristPitch ?? 0;
  const cWt = c.wristTilt ?? 0;
  const tWt = t.wristTilt ?? 0;
  return clampArm({
    shoulderPitch: c.shoulderPitch + (t.shoulderPitch - c.shoulderPitch) * a,
    shoulderYaw: cSy + (tSy - cSy) * a,
    shoulderRoll: c.shoulderRoll + (t.shoulderRoll - c.shoulderRoll) * a,
    elbowFlex: c.elbowFlex + (t.elbowFlex - c.elbowFlex) * a,
    elbowRoll: cEr + (tEr - cEr) * a,
    wristRoll: c.wristRoll + (t.wristRoll - c.wristRoll) * a,
    wristPitch: cWp + (tWp - cWp) * a,
    wristTilt: cWt + (tWt - cWt) * a,
    hand: lerpHand(c.hand, t.hand, a),
  });
}

/**
 * Timed smooth pose blender (300-700 ms) using cubic ease-in-out so head, arms,
 * hands, and legs glide smoothly between poses without ever teleporting.
 */
export function blendMomoAnimationState(
  from: MomoAnimationState,
  to: MomoAnimationState,
  progress: number
): MomoAnimationState {
  const alpha = easeInOutCubic(progress);
  const mix = (a: number, b: number) => a + (b - a) * alpha;
  return {
    headYaw: mix(from.headYaw, to.headYaw),
    headPitch: mix(from.headPitch, to.headPitch),
    headRoll: mix(from.headRoll, to.headRoll),
    leftArm: lerpArm(from.leftArm, to.leftArm, alpha),
    rightArm: lerpArm(from.rightArm, to.rightArm, alpha),
    leftLeg: lerpLeg(from.leftLeg ?? STANDING_LEG_POSE, to.leftLeg ?? STANDING_LEG_POSE, alpha),
    rightLeg: lerpLeg(from.rightLeg ?? STANDING_LEG_POSE, to.rightLeg ?? STANDING_LEG_POSE, alpha),
    postureMode: to.postureMode,
    tailSegments: to.tailSegments.map((seg, idx) => {
      const prev = from.tailSegments[idx] ?? seg;
      return {
        pitch: mix(prev.pitch, seg.pitch),
        yaw: mix(prev.yaw, seg.yaw),
        roll: mix(prev.roll, seg.roll),
      };
    }),
    bodyBobY: mix(from.bodyBobY, to.bodyBobY),
    bodyLeanX: mix(from.bodyLeanX, to.bodyLeanX),
    bodyPitchX: mix(from.bodyPitchX ?? 0, to.bodyPitchX ?? 0),
    chestLift: mix(from.chestLift ?? 0, to.chestLift ?? 0),
    breathScale: mix(from.breathScale ?? 1, to.breathScale ?? 1),
    hairBounceY: mix(from.hairBounceY ?? 0, to.hairBounceY ?? 0),
    hairTiltZ: mix(from.hairTiltZ ?? 0, to.hairTiltZ ?? 0),
    hairPitchX: mix(from.hairPitchX ?? 0, to.hairPitchX ?? 0),
    earWiggle: mix(from.earWiggle, to.earWiggle),
    blinkFactor: to.blinkFactor,
    mouthOpen: mix(from.mouthOpen, to.mouthOpen),
    pupilOffsetX: mix(from.pupilOffsetX, to.pupilOffsetX),
    pupilOffsetY: mix(from.pupilOffsetY, to.pupilOffsetY),
    blushBoost: mix(from.blushBoost, to.blushBoost),
    activeEmotion: to.activeEmotion,
    activeGesture: to.activeGesture,
    isSpeaking: to.isSpeaking,
    sleepMode: to.sleepMode,
    chargingMode: to.chargingMode,
    batteryPercent: to.batteryPercent,
  };
}

export function dampMomoAnimationState(
  current: MomoAnimationState,
  target: MomoAnimationState,
  dt: number,
  speed = 8.5
): MomoAnimationState {
  const alpha = 1 - Math.exp(-speed * Math.min(dt, 0.08));
  const lerp = (a: number, b: number) => a + (b - a) * alpha;
  return {
    headYaw: lerp(current.headYaw, target.headYaw),
    headPitch: lerp(current.headPitch, target.headPitch),
    headRoll: lerp(current.headRoll, target.headRoll),
    leftArm: lerpArm(current.leftArm, target.leftArm, alpha),
    rightArm: lerpArm(current.rightArm, target.rightArm, alpha),
    leftLeg: lerpLeg(current.leftLeg ?? STANDING_LEG_POSE, target.leftLeg ?? STANDING_LEG_POSE, alpha),
    rightLeg: lerpLeg(current.rightLeg ?? STANDING_LEG_POSE, target.rightLeg ?? STANDING_LEG_POSE, alpha),
    postureMode: target.postureMode,
    tailSegments: dampTailSegments(current.tailSegments, target.tailSegments, dt, speed),
    bodyBobY: lerp(current.bodyBobY, target.bodyBobY),
    bodyLeanX: lerp(current.bodyLeanX, target.bodyLeanX),
    bodyPitchX: lerp(current.bodyPitchX ?? 0, target.bodyPitchX ?? 0),
    chestLift: lerp(current.chestLift ?? 0, target.chestLift ?? 0),
    breathScale: lerp(current.breathScale ?? 1, target.breathScale ?? 1),
    hairBounceY: lerp(current.hairBounceY ?? 0, target.hairBounceY ?? 0),
    hairTiltZ: lerp(current.hairTiltZ ?? 0, target.hairTiltZ ?? 0),
    hairPitchX: lerp(current.hairPitchX ?? 0, target.hairPitchX ?? 0),
    earWiggle: lerp(current.earWiggle, target.earWiggle),
    blinkFactor: target.blinkFactor,
    mouthOpen: lerp(current.mouthOpen, target.mouthOpen),
    pupilOffsetX: lerp(current.pupilOffsetX, target.pupilOffsetX),
    pupilOffsetY: lerp(current.pupilOffsetY, target.pupilOffsetY),
    blushBoost: lerp(current.blushBoost, target.blushBoost),
    activeEmotion: target.activeEmotion,
    activeGesture: target.activeGesture,
    isSpeaking: target.isSpeaking,
    sleepMode: target.sleepMode,
    chargingMode: target.chargingMode,
    batteryPercent: target.batteryPercent,
  };
}

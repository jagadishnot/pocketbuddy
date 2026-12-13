import type {
  MomoAnimationState,
  MomoArmJoints,
  MomoChargingMode,
  MomoEmotion,
  MomoGesture,
  MomoHandJoints,
  MomoHeadAction,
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

export const DEFAULT_IDLE_GESTURE: MomoGesture = 'hands_on_hips';
export const DEFAULT_POSE_TRANSITION_MS = 480;
export const MIN_POSE_TRANSITION_MS = 300;
export const MAX_POSE_TRANSITION_MS = 700;

export const MOMO_ARM_DIMENSIONS = {
  shoulderOffset: [0.375, 0.585, 0.045] as const,
  upperArmLen: 0.195,
  forearmLen: 0.168,
  wristToPalmLen: 0.072,
  waistRx: 0.455,
  waistRz: 0.428,
};

export const MOMO_GESTURE_LIBRARY: MomoGestureMeta[] = [
  // Primary Default Idle + 15 Emotion-Based Hand Poses
  {
    id: 'hands_on_hips',
    label: 'Hands on Hips (Idle)',
    emotionGroup: 'Neutral / Idle',
    description: 'Default confident cute baby-monkey pose with both rounded paws resting on hips',
  },
  {
    id: 'wave_one_hand_other_on_hip',
    label: 'Happy Wave + Hip',
    emotionGroup: 'Happy',
    description: 'One rounded paw lifted in a cheerful wave while the other paw rests on hip',
  },
  {
    id: 'excited_both_paws_up',
    label: 'Excited Paws Up',
    emotionGroup: 'Excited',
    description: 'Both baby-monkey paws raised joyfully upward with celebratory bounce',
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
    description: 'Both rounded paws raised near the cheeks with elbows outward and wide eyes',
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
    description: 'Both paws raised high with joyful bouncing movement and happy tail',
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
    description: 'Both paws relaxed and folded inward snugly for sleep or travel safety',
  },
  // Classic Cute Monkey Paw Interactions (Preserved)
  { id: 'wave', label: 'Cute Wave', description: 'Friendly right-paw high wave with left paw on hip' },
  { id: 'hug', label: 'Two-Paw Hug', description: 'Both baby-monkey paws open warmly for a hug' },
  { id: 'thumbs_up', label: 'Thumbs-Up', description: 'Chubby paw thumbs-up with other paw on hip' },
  { id: 'heart_gesture', label: 'Heart Gesture', description: 'Both rounded paws arched together into a heart' },
  { id: 'peekaboo', label: 'Peekaboo', description: 'Both plush paws cover Momo’s face then open wide' },
  { id: 'clapping', label: 'Clapping', description: 'Joyful rhythmic two-paw baby-monkey claps' },
  { id: 'petting', label: 'Petting Gesture', description: 'Gentle curved-paw affectionate petting motion' },
  { id: 'holding_object', label: 'Hold Mini Orb', description: 'Cupped baby-monkey paw holding a glowing orb' },
  { id: 'pointing', label: 'Pointing', description: 'Attentive stubby-finger point with other paw on hip' },
  { id: 'open_palm', label: 'Open Paws', description: 'Welcoming open pink-pad palm offer' },
  { id: 'gentle_greeting', label: 'Gentle Greeting', description: 'Soft warm bow & paw wave with other paw on hip' },
  {
    id: 'simulated_handshake',
    label: 'Simulated Handshake',
    description: 'Extended gentle greeting paw',
    safetyNote: 'Simulated safe gesture only — low-torque micro-servo animation.',
  },
  { id: 'thinking_pose', label: 'Thinking Pose', description: 'Paw raised softly near chin with other paw on hip' },
  { id: 'dance', label: 'Dance', description: 'Playful alternating monkey paw groove' },
  { id: 'shy_pose', label: 'Shy Pose', description: 'Paws tucked bashfully with downward gaze' },
  { id: 'baby_bounce', label: 'Baby Bounce', description: 'Playful baby-monkey hop and paw wiggle' },
  { id: 'tickle_laugh', label: 'Tickle Giggle', description: 'Wiggly giggling paws and head wobble' },
  { id: 'neutral_pose', label: 'Neutral (Hips)', description: 'Alias of default hands-on-hips idle pose' },
];

export const MOMO_JOINT_LIMITS = {
  headYaw: [-0.74, 0.74] as const,
  headPitch: [-0.36, 0.38] as const,
  headRoll: [-0.34, 0.34] as const,
  shoulderPitch: [-2.45, 0.85] as const,
  shoulderYaw: [-0.85, 0.85] as const,
  shoulderRoll: [-0.38, 1.25] as const,
  elbowFlex: [-1.95, 0.25] as const,
  elbowRoll: [-1.35, 0.65] as const,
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
 * Constructs a physically calibrated hands-on-hips arm pose using Momo's torso waist geometry:
 * - Upper arm abducts smoothly outward so elbows form a cute akimbo silhouette
 * - Forearm bends inward and slightly forward toward the side-front of the waist
 * - Rounded baby-monkey paw tilts cleanly flush against the curved hip with pink palm pad inward
 */
export function buildHipRestArmPose(
  side: 'left' | 'right',
  options?: { breathe?: number; proud?: boolean }
): MomoArmJoints {
  const mirror = side === 'right' ? 1 : -1;
  const breathe = options?.breathe ?? 0;
  const proud = Boolean(options?.proud);

  return {
    shoulderPitch: (proud ? 0.02 : -0.05) + breathe * 0.45,
    shoulderYaw: proud ? -0.18 : -0.14,
    shoulderRoll: (proud ? 0.92 : 0.84) + breathe * 0.25,
    elbowFlex: proud ? -0.68 : -0.74,
    elbowRoll: proud ? -1.04 : -0.94,
    wristRoll: -mirror * 1.44,
    wristPitch: -0.14,
    wristTilt: 0.28,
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
        gesture: 'hands_on_hips',
        headAction: emotion === 'listening' ? 'curious_tilt' : 'idle',
        tailAction: 'neutral_idle',
      };
  }
}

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
        shoulderPitch: -0.08,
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
        shoulderPitch: -0.08,
        shoulderYaw: 0,
        shoulderRoll: 0.16,
        elbowFlex: -0.22,
        elbowRoll: 0,
        wristRoll: 0,
        wristPitch: 0,
        wristTilt: 0,
        hand: RELAXED_HAND,
      }),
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
      earWiggle: 0,
      blinkFactor: 0,
      mouthOpen: 0,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      blushBoost: 0,
      activeEmotion: emotion,
      activeGesture: 'hands_on_hips',
      isSpeaking: false,
      sleepMode: false,
      chargingMode,
      batteryPercent,
    };
  }

  // Priority 2: Travel Mode — fold both paws snugly inward & disable motor oscillations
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
      tailSegments: evaluateMomoTail({
        action: 'sleep_curl',
        time: 0, // motors locked safely for travel
        speed: 1,
        range: 0.85,
        intensity: 0.85,
        sleepMode: true,
      }),
      bodyBobY: 0,
      bodyLeanX: 0,
      bodyPitchX: 0,
      chestLift: 0,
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

  // Bilateral Arm & 5-Digit Baby-Monkey Paw kinematics:
  // Default baseline is HANDS ON HIPS (both rounded paws resting on waist, elbows akimbo)
  const breathe = Math.sin(t * 1.8) * 0.035;
  let leftArm: MomoArmJoints = buildHipRestArmPose('left', { breathe });
  let rightArm: MomoArmJoints = buildHipRestArmPose('right', { breathe: -breathe });
  let bodyBobY = Math.sin(t * 1.8) * 0.0045;
  let bodyLeanX = 0;
  let bodyPitchX = 0;
  let chestLift = 0;

  switch (effectiveGesture) {
    // 1. Neutral / Idle — Both paws resting on hips
    case 'hands_on_hips':
    case 'neutral_pose':
      if (effectiveEmotion === 'excited' || effectiveEmotion === 'happy') {
        bodyBobY = Math.sin(t * 2.4) * 0.006 * intensity;
      }
      break;

    // 2. Happy — One paw lifted in cute wave, other paw stays on hip
    case 'wave_one_hand_other_on_hip':
    case 'wave':
      rightArm = {
        shoulderPitch: -1.78 * Math.min(1.12, intensity),
        shoulderYaw: 0,
        shoulderRoll: 0.44 + Math.sin(t * 7.0) * 0.22 * intensity,
        elbowFlex: -0.78 + Math.sin(t * 7.0) * 0.24 * intensity,
        elbowRoll: 0,
        wristRoll: -0.18 + Math.sin(t * 7.0) * 0.35 * intensity,
        wristPitch: -0.18,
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

    // 15. Sleepy — Both paws relaxed inward, head lowered
    case 'hands_fold':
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
      bodyBobY = Math.sin(t * 1.1) * 0.002;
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
      bodyBobY = Math.abs(Math.sin(t * 6.0)) * 0.024 * intensity;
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
    tailSegments,
    bodyBobY,
    bodyLeanX,
    bodyPitchX,
    chestLift,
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
 * Timed smooth pose blender (300-700 ms) using cubic ease-in-out so hands, shoulders,
 * elbows, wrists, and tail glide smoothly between poses without ever teleporting.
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
    tailSegments: dampTailSegments(current.tailSegments, target.tailSegments, dt, speed),
    bodyBobY: lerp(current.bodyBobY, target.bodyBobY),
    bodyLeanX: lerp(current.bodyLeanX, target.bodyLeanX),
    bodyPitchX: lerp(current.bodyPitchX ?? 0, target.bodyPitchX ?? 0),
    chestLift: lerp(current.chestLift ?? 0, target.chestLift ?? 0),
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

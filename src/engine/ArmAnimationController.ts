import type { ArmGesture, ArmPose, IdleMode } from '../types/robot';
import {
  clampHandPose,
  FIST_HAND,
  GENTLE_CUP_HAND,
  HANDSHAKE_HAND,
  OPEN_HAND,
  POINTING_HAND,
  RELAXED_HAND,
  SCISSORS_HAND,
  THUMBS_UP_HAND,
} from './HandAnimationController';

/**
 * Mechanical joint limits (radians) reflecting MG90S micro-servo physical stops.
 */
export const SERVO_LIMITS = {
  headYaw: [-0.85, 0.85] as const,
  headPitch: [-0.38, 0.42] as const,
  headRoll: [-0.32, 0.32] as const,
  shoulderPitch: [-2.75, 0.95] as const,
  shoulderRoll: [-0.25, 1.35] as const,
  elbowFlex: [-2.15, 0.15] as const,
  wristRoll: [-1.45, 1.45] as const,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function clampArmPose(arm: ArmPose): ArmPose {
  return {
    shoulderPitch: clamp(arm.shoulderPitch, SERVO_LIMITS.shoulderPitch[0], SERVO_LIMITS.shoulderPitch[1]),
    shoulderRoll: clamp(arm.shoulderRoll, SERVO_LIMITS.shoulderRoll[0], SERVO_LIMITS.shoulderRoll[1]),
    elbowFlex: clamp(arm.elbowFlex, SERVO_LIMITS.elbowFlex[0], SERVO_LIMITS.elbowFlex[1]),
    wristRoll: clamp(arm.wristRoll, SERVO_LIMITS.wristRoll[0], SERVO_LIMITS.wristRoll[1]),
    hand: clampHandPose(arm.hand),
  };
}

export interface ArmEvaluationResult {
  leftArm: ArmPose;
  rightArm: ArmPose;
  bodyBobY: number;
  headBias?: {
    yaw?: number;
    pitch?: number;
    roll?: number;
  };
  pupilBias?: {
    x?: number;
    y?: number;
  };
}

/**
 * Independent bilateral arm & hand animation controller supporting all 12+ interactive gestures,
 * idle personality variations, and safe mechanical servo limits.
 */
export function evaluateArmsForGesture(params: {
  gesture: ArmGesture;
  time: number;
  idleMode?: IdleMode;
  autonomousMovements?: boolean;
}): ArmEvaluationResult {
  const { gesture, time, idleMode = 'cute', autonomousMovements = true } = params;

  const moveScale = autonomousMovements ? 1 : 0;
  const idleFreq = idleMode === 'sleep' ? 0.85 : idleMode === 'funny' ? 2.1 : idleMode === 'calm' ? 1.15 : 1.6;
  const idleAmp = idleMode === 'sleep' ? 0.025 : idleMode === 'professional' ? 0.03 : 0.07;
  const idleSwing = Math.sin(time * idleFreq) * idleAmp * moveScale;

  // Occasional subtle hand twitch in cute/funny autonomous idle
  const twitchWave =
    autonomousMovements && (idleMode === 'cute' || idleMode === 'funny') && Math.sin(time * 0.42) > 0.94
      ? Math.sin(time * 9.0) * 0.14
      : 0;

  let leftArm: ArmPose = {
    shoulderPitch: (idleMode === 'sleep' ? 0.08 : -0.12) + idleSwing,
    shoulderRoll: idleMode === 'sleep' ? 0.04 : 0.08,
    elbowFlex: (idleMode === 'sleep' ? -0.16 : -0.35) + Math.sin(time * idleFreq + 0.5) * 0.05 * moveScale,
    wristRoll: twitchWave,
    hand: RELAXED_HAND,
  };

  let rightArm: ArmPose = {
    shoulderPitch: (idleMode === 'sleep' ? 0.08 : -0.12) - idleSwing,
    shoulderRoll: idleMode === 'sleep' ? 0.04 : 0.08,
    elbowFlex: (idleMode === 'sleep' ? -0.16 : -0.35) - Math.sin(time * idleFreq + 0.5) * 0.05 * moveScale,
    wristRoll: -twitchWave,
    hand: RELAXED_HAND,
  };

  let bodyBobY = Math.sin(time * idleFreq) * 0.004 * moveScale;
  let headBias: ArmEvaluationResult['headBias'];
  let pupilBias: ArmEvaluationResult['pupilBias'];

  switch (gesture) {
    case 'greeting': {
      // Friendly energetic greeting wave with right arm + warm posture on left
      const wave = Math.sin(time * 6.4);
      rightArm = {
        shoulderPitch: -2.28,
        shoulderRoll: 0.38 + wave * 0.18,
        elbowFlex: -0.62 + wave * 0.26,
        wristRoll: wave * 0.36,
        hand: OPEN_HAND,
      };
      leftArm = {
        shoulderPitch: -0.52,
        shoulderRoll: 0.16,
        elbowFlex: -0.78,
        wristRoll: 0.18,
        hand: RELAXED_HAND,
      };
      bodyBobY = Math.abs(Math.sin(time * 3.2)) * 0.008;
      headBias = { roll: -0.12 };
      break;
    }

    case 'goodbye': {
      // Gentle slower side-to-side farewell wave
      const slowWave = Math.sin(time * 4.2);
      rightArm = {
        shoulderPitch: -2.05,
        shoulderRoll: 0.42 + slowWave * 0.22,
        elbowFlex: -0.58 + slowWave * 0.18,
        wristRoll: slowWave * 0.42,
        hand: OPEN_HAND,
      };
      leftArm = {
        shoulderPitch: -0.22,
        shoulderRoll: 0.08,
        elbowFlex: -0.4,
        wristRoll: 0,
        hand: RELAXED_HAND,
      };
      headBias = { roll: 0.1, pitch: 0.06 };
      break;
    }

    case 'happy': {
      // Cheerful rhythmic arm lift and open friendly palms
      const joy = Math.sin(time * 5.6);
      leftArm = {
        shoulderPitch: -1.45 + joy * 0.22,
        shoulderRoll: 0.32,
        elbowFlex: -0.72 + joy * 0.15,
        wristRoll: 0.25,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -1.45 - joy * 0.22,
        shoulderRoll: 0.32,
        elbowFlex: -0.72 - joy * 0.15,
        wristRoll: -0.25,
        hand: OPEN_HAND,
      };
      bodyBobY = Math.abs(joy) * 0.011;
      break;
    }

    case 'laughing': {
      // Giggling rhythmic bounce with elbows bent and joyful arm shakes
      const giggle = Math.sin(time * 9.5);
      leftArm = {
        shoulderPitch: -0.95 + giggle * 0.24,
        shoulderRoll: 0.28 + Math.abs(giggle) * 0.12,
        elbowFlex: -1.35 + giggle * 0.2,
        wristRoll: giggle * 0.32,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -0.95 - giggle * 0.24,
        shoulderRoll: 0.28 + Math.abs(giggle) * 0.12,
        elbowFlex: -1.35 - giggle * 0.2,
        wristRoll: -giggle * 0.32,
        hand: OPEN_HAND,
      };
      bodyBobY = Math.abs(giggle) * 0.016;
      headBias = { pitch: -0.1 + giggle * 0.08 };
      break;
    }

    case 'thumbs-up': {
      // Right arm raised in confident thumbs-up, left hand relaxed on hip/side
      rightArm = {
        shoulderPitch: -1.2,
        shoulderRoll: 0.2,
        elbowFlex: -0.95 + Math.sin(time * 3.4) * 0.08,
        wristRoll: -0.45,
        hand: THUMBS_UP_HAND,
      };
      leftArm = {
        shoulderPitch: -0.28,
        shoulderRoll: 0.12,
        elbowFlex: -0.52,
        wristRoll: 0.1,
        hand: RELAXED_HAND,
      };
      headBias = { yaw: 0.14, roll: -0.1 };
      break;
    }

    case 'thinking': {
      // Right hand raised thoughtfully toward chin/head; left arm supporting gently
      const ponder = Math.sin(time * 1.8);
      rightArm = {
        shoulderPitch: -1.55 + ponder * 0.05,
        shoulderRoll: -0.12,
        elbowFlex: -1.72 + ponder * 0.06,
        wristRoll: -0.35,
        hand: GENTLE_CUP_HAND,
      };
      leftArm = {
        shoulderPitch: -0.58,
        shoulderRoll: 0.05,
        elbowFlex: -1.08,
        wristRoll: 0.25,
        hand: RELAXED_HAND,
      };
      headBias = { pitch: -0.16, roll: 0.16, yaw: 0.12 };
      pupilBias = { x: 0.28, y: -0.42 };
      break;
    }

    case 'confused': {
      // One arm raised outward in an expressive shrug, other arm gently out
      const shrug = Math.sin(time * 2.6);
      rightArm = {
        shoulderPitch: -0.95 + shrug * 0.08,
        shoulderRoll: 0.68 + shrug * 0.08,
        elbowFlex: -0.92,
        wristRoll: 0.72,
        hand: OPEN_HAND,
      };
      leftArm = {
        shoulderPitch: -0.45,
        shoulderRoll: 0.34,
        elbowFlex: -0.68,
        wristRoll: -0.45,
        hand: OPEN_HAND,
      };
      headBias = { roll: 0.24, yaw: -0.08 };
      break;
    }

    case 'sad': {
      // Arms lowered gently downward with subtle slow breathing droop
      const sigh = Math.sin(time * 1.1) * 0.04;
      leftArm = {
        shoulderPitch: 0.18 + sigh,
        shoulderRoll: 0.02,
        elbowFlex: -0.15,
        wristRoll: -0.12,
        hand: RELAXED_HAND,
      };
      rightArm = {
        shoulderPitch: 0.18 + sigh,
        shoulderRoll: 0.02,
        elbowFlex: -0.15,
        wristRoll: 0.12,
        hand: RELAXED_HAND,
      };
      bodyBobY = -0.005 + sigh * 0.08;
      headBias = { pitch: 0.24, roll: 0.08 };
      pupilBias = { y: 0.35 };
      break;
    }

    case 'supportive': {
      // Warm comforting gesture: both hands gently drawn near chest/body
      const pulse = Math.sin(time * 2.2) * 0.06;
      leftArm = {
        shoulderPitch: -0.78 + pulse,
        shoulderRoll: -0.08,
        elbowFlex: -1.35,
        wristRoll: 0.32,
        hand: GENTLE_CUP_HAND,
      };
      rightArm = {
        shoulderPitch: -0.78 + pulse,
        shoulderRoll: -0.08,
        elbowFlex: -1.35,
        wristRoll: -0.32,
        hand: GENTLE_CUP_HAND,
      };
      headBias = { roll: 0.12, pitch: 0.06 };
      break;
    }

    case 'celebrate': {
      // Both arms raised high cheering excitedly
      const bounce = Math.sin(time * 7.8);
      leftArm = {
        shoulderPitch: -2.58 + bounce * 0.18,
        shoulderRoll: 0.48,
        elbowFlex: -0.32 + bounce * 0.18,
        wristRoll: bounce * 0.45,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -2.58 - bounce * 0.18,
        shoulderRoll: 0.48,
        elbowFlex: -0.32 - bounce * 0.18,
        wristRoll: -bounce * 0.45,
        hand: OPEN_HAND,
      };
      bodyBobY = Math.abs(bounce) * 0.017;
      headBias = { pitch: -0.16 + Math.abs(bounce) * 0.1 };
      break;
    }

    case 'listening': {
      // Calm attentive stance — hands poised gently forward, head tilted attentively
      const breath = Math.sin(time * 2.0) * 0.04;
      leftArm = {
        shoulderPitch: -0.46 + breath,
        shoulderRoll: 0.14,
        elbowFlex: -0.75,
        wristRoll: 0.2,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -0.46 + breath,
        shoulderRoll: 0.14,
        elbowFlex: -0.75,
        wristRoll: -0.2,
        hand: OPEN_HAND,
      };
      headBias = { roll: -0.12, pitch: -0.04 };
      pupilBias = { x: 0, y: 0 };
      break;
    }

    case 'handshake': {
      // Simulated safe handshake animation: right arm extended forward with smooth vertical shake
      const shake = Math.sin(time * 5.2);
      rightArm = {
        shoulderPitch: -1.28 + shake * 0.14,
        shoulderRoll: 0.08,
        elbowFlex: -0.32 + shake * 0.08,
        wristRoll: -0.68,
        hand: HANDSHAKE_HAND,
      };
      leftArm = {
        shoulderPitch: -0.24,
        shoulderRoll: 0.1,
        elbowFlex: -0.45,
        wristRoll: 0.08,
        hand: RELAXED_HAND,
      };
      headBias = { yaw: 0.08, pitch: Math.sin(time * 2.6) * 0.09 };
      break;
    }

    case 'reminder-point': {
      // Friendly reminder alert gesture: right arm extends toward user gently
      const nudge = Math.sin(time * 4.5);
      rightArm = {
        shoulderPitch: -1.35 + nudge * 0.09,
        shoulderRoll: 0.16,
        elbowFlex: -0.38 + nudge * 0.1,
        wristRoll: -0.2,
        hand: POINTING_HAND,
      };
      leftArm = {
        shoulderPitch: -0.55,
        shoulderRoll: 0.18,
        elbowFlex: -0.85,
        wristRoll: 0.22,
        hand: OPEN_HAND,
      };
      headBias = { pitch: -0.05, roll: -0.08 };
      break;
    }

    case 'dance':
    case 'funny-dance': {
      // Playful synchronized robotic boogie across 3 fun phases
      const beat = time * 5.4;
      const phase = Math.floor(time / 2.2) % 3;
      bodyBobY = Math.abs(Math.sin(beat)) * 0.018;
      headBias = {
        yaw: Math.sin(beat * 0.7) * 0.36,
        roll: Math.cos(beat * 0.9) * 0.24,
        pitch: Math.sin(beat * 1.4) * 0.15,
      };
      pupilBias = {
        x: Math.sin(beat * 1.3) * 0.48,
        y: Math.cos(beat * 1.7) * 0.28,
      };

      if (phase === 0) {
        leftArm = {
          shoulderPitch: -1.85 + Math.sin(beat) * 0.65,
          shoulderRoll: 0.45 + Math.cos(beat) * 0.22,
          elbowFlex: -0.82 + Math.cos(beat) * 0.42,
          wristRoll: Math.sin(beat * 2) * 0.65,
          hand: OPEN_HAND,
        };
        rightArm = {
          shoulderPitch: -1.85 - Math.sin(beat) * 0.65,
          shoulderRoll: 0.45 - Math.cos(beat) * 0.22,
          elbowFlex: -0.82 - Math.cos(beat) * 0.42,
          wristRoll: -Math.sin(beat * 2) * 0.65,
          hand: THUMBS_UP_HAND,
        };
      } else if (phase === 1) {
        const w = Math.sin(beat * 1.6);
        leftArm = {
          shoulderPitch: -2.4,
          shoulderRoll: 0.56 + w * 0.2,
          elbowFlex: -0.48 + w * 0.34,
          wristRoll: w * 0.6,
          hand: SCISSORS_HAND,
        };
        rightArm = {
          shoulderPitch: -2.4,
          shoulderRoll: 0.56 - w * 0.2,
          elbowFlex: -0.48 - w * 0.34,
          wristRoll: -w * 0.6,
          hand: SCISSORS_HAND,
        };
      } else {
        const g = Math.sin(beat * 2.2);
        leftArm = {
          shoulderPitch: -1.28 + g * 0.16,
          shoulderRoll: 0.28,
          elbowFlex: -0.96,
          wristRoll: 0.4,
          hand: THUMBS_UP_HAND,
        };
        rightArm = {
          shoulderPitch: -1.28 - g * 0.16,
          shoulderRoll: 0.28,
          elbowFlex: -0.96,
          wristRoll: -0.4,
          hand: THUMBS_UP_HAND,
        };
      }
      break;
    }

    case 'wave-right': {
      const wave = Math.sin(time * 6.5);
      rightArm = {
        shoulderPitch: -2.25,
        shoulderRoll: 0.35 + wave * 0.18,
        elbowFlex: -0.65 + wave * 0.28,
        wristRoll: wave * 0.35,
        hand: OPEN_HAND,
      };
      headBias = { roll: -0.14 };
      break;
    }

    case 'wave-left': {
      const wave = Math.sin(time * 6.5);
      leftArm = {
        shoulderPitch: -2.25,
        shoulderRoll: 0.35 + wave * 0.18,
        elbowFlex: -0.65 + wave * 0.28,
        wristRoll: wave * 0.35,
        hand: OPEN_HAND,
      };
      headBias = { roll: 0.14 };
      break;
    }

    case 'pointing': {
      rightArm = {
        shoulderPitch: -1.42,
        shoulderRoll: 0.12,
        elbowFlex: -0.18,
        wristRoll: 0,
        hand: POINTING_HAND,
      };
      headBias = { yaw: 0.22 };
      pupilBias = { x: 0.45 };
      break;
    }

    case 'open-palm': {
      leftArm = {
        shoulderPitch: -1.15,
        shoulderRoll: 0.38,
        elbowFlex: -0.65,
        wristRoll: 0.35,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -1.15,
        shoulderRoll: 0.38,
        elbowFlex: -0.65,
        wristRoll: -0.35,
        hand: OPEN_HAND,
      };
      break;
    }

    case 'rps-rock': {
      const pump = Math.sin(time * 6.0) * 0.25;
      rightArm = {
        shoulderPitch: -1.1 + pump,
        shoulderRoll: 0.12,
        elbowFlex: -0.9 + pump * 0.5,
        wristRoll: 0,
        hand: FIST_HAND,
      };
      break;
    }

    case 'rps-paper': {
      rightArm = {
        shoulderPitch: -1.25,
        shoulderRoll: 0.18,
        elbowFlex: -0.6,
        wristRoll: 0.15,
        hand: OPEN_HAND,
      };
      break;
    }

    case 'rps-scissors': {
      rightArm = {
        shoulderPitch: -1.25,
        shoulderRoll: 0.18,
        elbowFlex: -0.68,
        wristRoll: -0.2,
        hand: SCISSORS_HAND,
      };
      break;
    }

    case 'idle':
    default:
      break;
  }

  return {
    leftArm: clampArmPose(leftArm),
    rightArm: clampArmPose(rightArm),
    bodyBobY,
    headBias,
    pupilBias,
  };
}

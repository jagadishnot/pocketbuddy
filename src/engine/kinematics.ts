import type {
  ArmGesture,
  ArmPose,
  FaceExpression,
  HandPose,
  RobotKinematicPose,
} from '../types/robot';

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

const OPEN_HAND: HandPose = {
  thumbCurl: 0.12,
  indexCurl: 0.08,
  middleCurl: 0.08,
  ringCurl: 0.1,
};

const RELAXED_HAND: HandPose = {
  thumbCurl: 0.3,
  indexCurl: 0.32,
  middleCurl: 0.36,
  ringCurl: 0.4,
};

const FIST_HAND: HandPose = {
  thumbCurl: 0.82,
  indexCurl: 0.95,
  middleCurl: 0.95,
  ringCurl: 0.95,
};

const THUMBS_UP_HAND: HandPose = {
  thumbCurl: -0.15,
  indexCurl: 0.95,
  middleCurl: 0.95,
  ringCurl: 0.95,
};

const POINTING_HAND: HandPose = {
  thumbCurl: 0.75,
  indexCurl: 0.02,
  middleCurl: 0.92,
  ringCurl: 0.94,
};

const SCISSORS_HAND: HandPose = {
  thumbCurl: 0.82,
  indexCurl: 0.04,
  middleCurl: 0.04,
  ringCurl: 0.95,
};

function clampArmPose(arm: ArmPose): ArmPose {
  return {
    shoulderPitch: clamp(arm.shoulderPitch, SERVO_LIMITS.shoulderPitch[0], SERVO_LIMITS.shoulderPitch[1]),
    shoulderRoll: clamp(arm.shoulderRoll, SERVO_LIMITS.shoulderRoll[0], SERVO_LIMITS.shoulderRoll[1]),
    elbowFlex: clamp(arm.elbowFlex, SERVO_LIMITS.elbowFlex[0], SERVO_LIMITS.elbowFlex[1]),
    wristRoll: clamp(arm.wristRoll, SERVO_LIMITS.wristRoll[0], SERVO_LIMITS.wristRoll[1]),
    hand: {
      thumbCurl: clamp(arm.hand.thumbCurl, -0.25, 1.0),
      indexCurl: clamp(arm.hand.indexCurl, 0, 1.0),
      middleCurl: clamp(arm.hand.middleCurl, 0, 1.0),
      ringCurl: clamp(arm.hand.ringCurl, 0, 1.0),
    },
  };
}

/**
 * Pure procedural kinematic pose solver for PocketBuddy AI.
 * Evaluates head, bilateral arms, articulated 3-finger + thumb hands, blink cycle,
 * mouth animation, and Funny Mode humorous choreography at elapsed time t (seconds).
 */
export function evaluateRobotPose(params: {
  time: number;
  expression: FaceExpression;
  gesture: ArmGesture;
  funnyMode: boolean;
  headMotion: 'idle' | 'nod' | 'tilt' | 'turn';
  isExploded: boolean;
}): RobotKinematicPose {
  const { time, expression, gesture, funnyMode, headMotion, isExploded } = params;

  // In exploded view, return clean neutral CAD assembly posture so layers align neatly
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
    };
  }

  // Periodic natural blink every ~3.8 seconds
  const blinkCycle = time % 3.8;
  let blinkFactor = 0;
  if (blinkCycle > 3.55 && blinkCycle < 3.75) {
    const phase = (blinkCycle - 3.55) / 0.2;
    blinkFactor = Math.sin(phase * Math.PI);
  }

  // Head motion
  let headYaw = Math.sin(time * 0.85) * 0.16;
  let headPitch = Math.sin(time * 1.15) * 0.06;
  let headRoll = Math.sin(time * 0.65) * 0.05;

  if (headMotion === 'nod') {
    headPitch = Math.sin(time * 4.2) * 0.26;
    headYaw = Math.sin(time * 0.9) * 0.06;
  } else if (headMotion === 'tilt') {
    headRoll = Math.sin(time * 2.2) * 0.26;
    headPitch = 0.08;
  } else if (headMotion === 'turn') {
    headYaw = Math.sin(time * 2.1) * 0.62;
  }

  // Subtle idle breathing arms
  const idleSwing = Math.sin(time * 1.6) * 0.07;
  let leftArm: ArmPose = {
    shoulderPitch: -0.12 + idleSwing,
    shoulderRoll: 0.08,
    elbowFlex: -0.35 + Math.sin(time * 1.6 + 0.5) * 0.05,
    wristRoll: 0,
    hand: RELAXED_HAND,
  };
  let rightArm: ArmPose = {
    shoulderPitch: -0.12 - idleSwing,
    shoulderRoll: 0.08,
    elbowFlex: -0.35 - Math.sin(time * 1.6 + 0.5) * 0.05,
    wristRoll: 0,
    hand: RELAXED_HAND,
  };

  const activeGesture: ArmGesture = funnyMode ? 'funny-dance' : gesture;
  let activeExpression: FaceExpression = funnyMode ? 'funny' : expression;
  let pupilOffsetX = Math.sin(time * 0.9) * 0.22;
  let pupilOffsetY = Math.cos(time * 0.6) * 0.1;
  let bodyBobY = Math.sin(time * 1.6) * 0.004;

  switch (activeGesture) {
    case 'wave-right': {
      const wave = Math.sin(time * 6.5);
      rightArm = {
        shoulderPitch: -2.25,
        shoulderRoll: 0.35 + wave * 0.18,
        elbowFlex: -0.65 + wave * 0.28,
        wristRoll: wave * 0.35,
        hand: OPEN_HAND,
      };
      headRoll = -0.14;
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
      headRoll = 0.14;
      break;
    }
    case 'celebrate': {
      const bounce = Math.sin(time * 7.5);
      leftArm = {
        shoulderPitch: -2.55 + bounce * 0.16,
        shoulderRoll: 0.45,
        elbowFlex: -0.35 + bounce * 0.18,
        wristRoll: bounce * 0.4,
        hand: OPEN_HAND,
      };
      rightArm = {
        shoulderPitch: -2.55 - bounce * 0.16,
        shoulderRoll: 0.45,
        elbowFlex: -0.35 - bounce * 0.18,
        wristRoll: -bounce * 0.4,
        hand: OPEN_HAND,
      };
      headPitch = -0.16 + Math.abs(bounce) * 0.12;
      bodyBobY = Math.abs(bounce) * 0.015;
      break;
    }
    case 'thumbs-up': {
      rightArm = {
        shoulderPitch: -1.15,
        shoulderRoll: 0.18,
        elbowFlex: -0.95 + Math.sin(time * 3.0) * 0.08,
        wristRoll: -0.45,
        hand: THUMBS_UP_HAND,
      };
      headYaw = 0.14;
      headRoll = -0.1;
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
      headYaw = 0.22;
      pupilOffsetX = 0.45;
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
    case 'greeting': {
      const wave = Math.sin(time * 5.8);
      rightArm = {
        shoulderPitch: -2.18,
        shoulderRoll: 0.36 + wave * 0.16,
        elbowFlex: -0.62 + wave * 0.24,
        wristRoll: wave * 0.3,
        hand: OPEN_HAND,
      };
      leftArm = {
        shoulderPitch: -0.55,
        shoulderRoll: 0.14,
        elbowFlex: -0.82,
        wristRoll: 0.2,
        hand: RELAXED_HAND,
      };
      headPitch = Math.sin(time * 3.0) * 0.16;
      headRoll = -0.12;
      break;
    }
    case 'funny-dance': {
      // Humorous playful dance + silly head bob + alternating goofy waves & thumbs
      const beat = time * 5.2;
      const phase = Math.floor(time / 2.4) % 3;
      headYaw = Math.sin(beat * 0.7) * 0.42;
      headRoll = Math.cos(beat * 0.9) * 0.28;
      headPitch = Math.sin(beat * 1.4) * 0.18;
      bodyBobY = Math.abs(Math.sin(beat)) * 0.018;
      pupilOffsetX = Math.sin(beat * 1.3) * 0.55;
      pupilOffsetY = Math.cos(beat * 1.7) * 0.35;

      if (phase === 0) {
        // Silly alternating robot boogie
        leftArm = {
          shoulderPitch: -1.8 + Math.sin(beat) * 0.65,
          shoulderRoll: 0.45 + Math.cos(beat) * 0.2,
          elbowFlex: -0.8 + Math.cos(beat) * 0.45,
          wristRoll: Math.sin(beat * 2) * 0.7,
          hand: OPEN_HAND,
        };
        rightArm = {
          shoulderPitch: -1.8 - Math.sin(beat) * 0.65,
          shoulderRoll: 0.45 - Math.cos(beat) * 0.2,
          elbowFlex: -0.8 - Math.cos(beat) * 0.45,
          wristRoll: -Math.sin(beat * 2) * 0.7,
          hand: THUMBS_UP_HAND,
        };
      } else if (phase === 1) {
        // Double cheeky wave
        const w = Math.sin(beat * 1.6);
        leftArm = {
          shoulderPitch: -2.4,
          shoulderRoll: 0.55 + w * 0.2,
          elbowFlex: -0.5 + w * 0.35,
          wristRoll: w * 0.6,
          hand: SCISSORS_HAND,
        };
        rightArm = {
          shoulderPitch: -2.4,
          shoulderRoll: 0.55 - w * 0.2,
          elbowFlex: -0.5 - w * 0.35,
          wristRoll: -w * 0.6,
          hand: SCISSORS_HAND,
        };
      } else {
        // Double thumbs-up giggle
        const g = Math.sin(beat * 2.2);
        leftArm = {
          shoulderPitch: -1.25 + g * 0.15,
          shoulderRoll: 0.25,
          elbowFlex: -0.95,
          wristRoll: 0.4,
          hand: THUMBS_UP_HAND,
        };
        rightArm = {
          shoulderPitch: -1.25 - g * 0.15,
          shoulderRoll: 0.25,
          elbowFlex: -0.95,
          wristRoll: -0.4,
          hand: THUMBS_UP_HAND,
        };
      }
      activeExpression = 'funny';
      break;
    }
    case 'idle':
    default:
      break;
  }

  // Talking / laughing / funny mouth modulation
  let mouthOpen = 0;
  if (activeExpression === 'talking') {
    mouthOpen = 0.2 + Math.abs(Math.sin(time * 9.5) * Math.cos(time * 4.3)) * 0.8;
  } else if (activeExpression === 'laughing' || activeExpression === 'funny') {
    mouthOpen = 0.35 + Math.abs(Math.sin(time * 7.8)) * 0.55;
  } else if (activeExpression === 'happy') {
    mouthOpen = 0.15;
  }

  return {
    headYaw: clamp(headYaw, SERVO_LIMITS.headYaw[0], SERVO_LIMITS.headYaw[1]),
    headPitch: clamp(headPitch, SERVO_LIMITS.headPitch[0], SERVO_LIMITS.headPitch[1]),
    headRoll: clamp(headRoll, SERVO_LIMITS.headRoll[0], SERVO_LIMITS.headRoll[1]),
    leftArm: clampArmPose(leftArm),
    rightArm: clampArmPose(rightArm),
    blinkFactor: clamp(blinkFactor, 0, 1),
    mouthOpen: clamp(mouthOpen, 0, 1),
    pupilOffsetX: clamp(pupilOffsetX, -1, 1),
    pupilOffsetY: clamp(pupilOffsetY, -1, 1),
    activeExpression,
    bodyBobY,
  };
}

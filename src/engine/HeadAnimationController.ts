import type { HeadAction, IdleMode } from '../types/robot';
import { SERVO_LIMITS } from './ArmAnimationController';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface HeadPose {
  headYaw: number;
  headPitch: number;
  headRoll: number;
}

/**
 * Evaluates PocketBuddy AI's 2-DOF + micro-roll neck gimbal motion for any HeadAction
 * and IdleMode while respecting mechanical servo limits.
 */
export function evaluateHeadAction(params: {
  headAction: HeadAction;
  time: number;
  idleMode?: IdleMode;
  autonomousMovements?: boolean;
}): HeadPose {
  const { headAction, time, idleMode = 'cute', autonomousMovements = true } = params;
  const moveScale = autonomousMovements ? 1 : 0;

  let headYaw = 0;
  let headPitch = 0;
  let headRoll = 0;

  // Base autonomous idle personality
  if (headAction === 'idle') {
    if (idleMode === 'sleep') {
      headYaw = Math.sin(time * 0.35) * 0.05 * moveScale;
      headPitch = 0.24 + Math.sin(time * 0.75) * 0.04 * moveScale;
      headRoll = 0.12;
    } else if (idleMode === 'calm') {
      headYaw = Math.sin(time * 0.55) * 0.12 * moveScale;
      headPitch = Math.sin(time * 0.7) * 0.04 * moveScale;
      headRoll = Math.sin(time * 0.45) * 0.04 * moveScale;
    } else if (idleMode === 'professional') {
      headYaw = Math.sin(time * 0.5) * 0.08 * moveScale;
      headPitch = Math.sin(time * 0.65) * 0.03 * moveScale;
      headRoll = 0;
    } else if (idleMode === 'funny') {
      headYaw = Math.sin(time * 1.25) * 0.26 * moveScale;
      headPitch = Math.sin(time * 1.65) * 0.09 * moveScale;
      headRoll = Math.sin(time * 1.05) * 0.14 * moveScale;
    } else {
      // Cute default: curious glance + occasional playful head tilt
      headYaw = Math.sin(time * 0.85) * 0.18 * moveScale;
      headPitch = Math.sin(time * 1.15) * 0.06 * moveScale;
      headRoll = Math.sin(time * 0.65) * 0.08 * moveScale;
    }
  } else {
    switch (headAction) {
      case 'nod':
        headPitch = Math.sin(time * 4.2) * 0.25;
        headYaw = Math.sin(time * 0.9) * 0.06;
        break;
      case 'happy_nod':
        headPitch = -0.05 + Math.sin(time * 5.2) * 0.2;
        headRoll = Math.sin(time * 2.6) * 0.1;
        headYaw = Math.sin(time * 1.2) * 0.1;
        break;
      case 'tilt':
        headRoll = Math.sin(time * 2.2) * 0.26;
        headPitch = 0.06;
        break;
      case 'slow_tilt':
        headRoll = 0.18 + Math.sin(time * 1.1) * 0.08;
        headPitch = 0.07;
        headYaw = Math.sin(time * 0.6) * 0.06;
        break;
      case 'turn':
        headYaw = Math.sin(time * 2.1) * 0.62;
        break;
      case 'thinking_up':
        headPitch = -0.22 + Math.sin(time * 1.4) * 0.05;
        headRoll = 0.16;
        headYaw = 0.18 + Math.sin(time * 0.8) * 0.08;
        break;
      case 'dance_bob':
        headYaw = Math.sin(time * 3.8) * 0.34;
        headRoll = Math.cos(time * 4.6) * 0.22;
        headPitch = Math.sin(time * 7.2) * 0.14;
        break;
      case 'shy_down':
        headPitch = 0.26;
        headRoll = 0.14;
        headYaw = Math.sin(time * 0.8) * 0.12;
        break;
      case 'bow':
        headPitch = 0.22 + Math.sin(time * 2.4) * 0.1;
        headYaw = 0;
        headRoll = 0;
        break;
    }
  }

  return {
    headYaw: clamp(headYaw, SERVO_LIMITS.headYaw[0], SERVO_LIMITS.headYaw[1]),
    headPitch: clamp(headPitch, SERVO_LIMITS.headPitch[0], SERVO_LIMITS.headPitch[1]),
    headRoll: clamp(headRoll, SERVO_LIMITS.headRoll[0], SERVO_LIMITS.headRoll[1]),
  };
}

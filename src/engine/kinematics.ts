import type {
  ArmGesture,
  FaceExpression,
  HeadAction,
  IdleMode,
  RobotKinematicPose,
} from '../types/robot';
import { SERVO_LIMITS } from './ArmAnimationController';
import { evaluateSynchronizedPose } from './GestureController';

export { SERVO_LIMITS };

/**
 * Backward-compatible procedural kinematic pose entry point delegating to GestureController.
 */
export function evaluateRobotPose(params: {
  time: number;
  expression: FaceExpression;
  gesture: ArmGesture;
  funnyMode: boolean;
  headMotion: HeadAction;
  isExploded: boolean;
  isSpeaking?: boolean;
  reminderIcon?: 'none' | 'bell' | 'urgent';
  idleMode?: IdleMode;
  autonomousMovements?: boolean;
}): RobotKinematicPose {
  return evaluateSynchronizedPose({
    time: params.time,
    expression: params.expression,
    gesture: params.gesture,
    headAction: params.headMotion,
    funnyMode: params.funnyMode,
    isExploded: params.isExploded,
    isSpeaking: params.isSpeaking,
    reminderIcon: params.reminderIcon,
    idleMode: params.idleMode,
    autonomousMovements: params.autonomousMovements,
  });
}

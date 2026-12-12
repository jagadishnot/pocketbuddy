import type { ActionPriority, AIActionCommand, FaceExpression, IdleMode } from '../types/robot';
import { getIdleBaseExpression } from './IdleBehaviorController';

const PRIORITY_RANK: Record<ActionPriority, number> = {
  idle: 0,
  normal: 1,
  high: 2,
  urgent: 3,
};

/**
 * Determines whether an incoming action is allowed to preempt the currently running action.
 * Rules:
 * - Idle autonomous animations NEVER interrupt normal user actions, speech, or reminders.
 * - Normal, High, and Urgent actions can interrupt idle or equal/lower-priority actions.
 * - Urgent reminders can interrupt anything (including normal speech and non-urgent reminders).
 */
export function canInterruptAction(
  currentPriority: ActionPriority | null,
  nextPriority: ActionPriority,
  isCurrentlySpeaking: boolean
): boolean {
  if (nextPriority === 'idle') {
    if (isCurrentlySpeaking) return false;
    return currentPriority === null || currentPriority === 'idle';
  }
  if (currentPriority === null) return true;
  if (nextPriority === 'urgent') return true;
  return PRIORITY_RANK[nextPriority] >= PRIORITY_RANK[currentPriority];
}

export interface IdleRestPoseState {
  expression: FaceExpression;
  gesture: 'idle';
  headAction: 'idle';
  reminderIcon: 'none';
}

export function buildIdleReturnState(idleMode: IdleMode, inactiveMs: number): IdleRestPoseState {
  return {
    expression: getIdleBaseExpression(idleMode, inactiveMs),
    gesture: 'idle',
    headAction: 'idle',
    reminderIcon: 'none',
  };
}

/**
 * Formats an AIActionCommand into the clean structured JSON contract for inspection.
 */
export function serializeActionPayload(cmd: AIActionCommand): Record<string, unknown> {
  return {
    response_text: cmd.response_text,
    emotion: cmd.emotion,
    face_expression: cmd.face_expression,
    sound_effect: cmd.sound_effect,
    gesture: cmd.gesture,
    head_action: cmd.head_action,
    mouth_animation: cmd.mouth_animation,
    duration_ms: cmd.duration_ms,
    ...(cmd.reminder_icon && cmd.reminder_icon !== 'none' ? { reminder_icon: cmd.reminder_icon } : {}),
    ...(cmd.safety_note ? { safety_note: cmd.safety_note } : {}),
    ...(cmd.follow_up ? { follow_up_expression: cmd.follow_up.face_expression } : {}),
  };
}

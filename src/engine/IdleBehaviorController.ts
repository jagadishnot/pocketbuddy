import type { AIActionCommand, FaceExpression, IdleMode } from '../types/robot';

export interface IdleModeSpec {
  id: IdleMode;
  label: string;
  description: string;
  baseExpression: FaceExpression;
  microIntervalMs: number;
}

export const IDLE_MODE_SPECS: IdleModeSpec[] = [
  {
    id: 'cute',
    label: 'Cute Idle',
    description: 'Curious head tilts, sparkling eyes, rare soft chirps',
    baseExpression: 'cute',
    microIntervalMs: 11000,
  },
  {
    id: 'funny',
    label: 'Funny Idle',
    description: 'Playful glances, goofy grins, occasional funny boops',
    baseExpression: 'happy',
    microIntervalMs: 9500,
  },
  {
    id: 'calm',
    label: 'Calm Idle',
    description: 'Gentle breathing, soft gaze, peaceful ambient posture',
    baseExpression: 'neutral',
    microIntervalMs: 15000,
  },
  {
    id: 'sleep',
    label: 'Sleep Mode',
    description: 'Half-closed sleepy eyes, slow blinking, quiet rest',
    baseExpression: 'sleepy',
    microIntervalMs: 18000,
  },
  {
    id: 'professional',
    label: 'Professional Idle',
    description: 'Composed assistant stance with minimal distraction',
    baseExpression: 'listening',
    microIntervalMs: 20000,
  },
];

export const SLEEPY_INACTIVITY_MS = 45000;

export function getIdleBaseExpression(idleMode: IdleMode, inactiveMs: number): FaceExpression {
  if (idleMode === 'sleep' || inactiveMs >= SLEEPY_INACTIVITY_MS) {
    return 'sleepy';
  }
  const spec = IDLE_MODE_SPECS.find((m) => m.id === idleMode);
  return spec ? spec.baseExpression : 'happy';
}

/**
 * Generates an optional low-priority autonomous idle micro-behavior.
 * Never speaks loudly and never overrides active user speech or reminders.
 */
export function pickAutonomousIdleAction(params: {
  idleMode: IdleMode;
  inactiveMs: number;
  tickIndex: number;
  autonomousMovements: boolean;
  autonomousSounds: boolean;
}): AIActionCommand | null {
  const { idleMode, inactiveMs, tickIndex, autonomousMovements, autonomousSounds } = params;

  if (!autonomousMovements && !autonomousSounds) {
    return null;
  }

  // Transition gently into sleepy micro-rest after prolonged inactivity
  if (idleMode === 'sleep' || inactiveMs >= SLEEPY_INACTIVITY_MS) {
    return {
      action_name: 'Autonomous Sleepy Sigh',
      response_text: '',
      emotion: 'sleepy',
      face_expression: 'sleepy',
      sound_effect: 'sleepy',
      gesture: 'idle',
      head_action: autonomousMovements ? 'shy_down' : 'idle',
      mouth_animation: 'none',
      duration_ms: 2800,
      priority: 'idle',
    };
  }

  if (idleMode === 'professional') {
    return {
      action_name: 'Autonomous Ready Glance',
      response_text: '',
      emotion: 'listening',
      face_expression: 'listening',
      sound_effect: 'button',
      gesture: 'idle',
      head_action: autonomousMovements ? 'slow_tilt' : 'idle',
      mouth_animation: 'none',
      duration_ms: 2400,
      priority: 'idle',
    };
  }

  if (idleMode === 'funny') {
    const mod = tickIndex % 3;
    if (mod === 0) {
      return {
        action_name: 'Autonomous Goofy Grin',
        response_text: '',
        emotion: 'playful',
        face_expression: 'sarcastic',
        sound_effect: 'funny',
        gesture: autonomousMovements ? 'thumbs-up' : 'idle',
        head_action: autonomousMovements ? 'tilt' : 'idle',
        mouth_animation: 'smile',
        duration_ms: 2600,
        priority: 'idle',
      };
    }
    return {
      action_name: 'Autonomous Curious Peek',
      response_text: '',
      emotion: 'happy',
      face_expression: 'excited',
      sound_effect: 'happy',
      gesture: 'idle',
      head_action: autonomousMovements ? 'turn' : 'idle',
      mouth_animation: 'smile',
      duration_ms: 2400,
      priority: 'idle',
    };
  }

  if (idleMode === 'calm') {
    return {
      action_name: 'Autonomous Calm Smile',
      response_text: '',
      emotion: 'neutral',
      face_expression: 'happy',
      sound_effect: 'happy',
      gesture: 'idle',
      head_action: autonomousMovements ? 'slow_tilt' : 'idle',
      mouth_animation: 'smile',
      duration_ms: 2600,
      priority: 'idle',
    };
  }

  // Default: Cute Idle
  const step = tickIndex % 3;
  if (step === 0) {
    return {
      action_name: 'Autonomous Cute Tilt',
      response_text: '',
      emotion: 'cute',
      face_expression: 'cute',
      sound_effect: 'happy',
      gesture: 'idle',
      head_action: autonomousMovements ? 'tilt' : 'idle',
      mouth_animation: 'smile',
      duration_ms: 2600,
      priority: 'idle',
    };
  }
  if (step === 1) {
    return {
      action_name: 'Autonomous Curious Look',
      response_text: '',
      emotion: 'thinking',
      face_expression: 'thinking',
      sound_effect: 'thinking',
      gesture: 'idle',
      head_action: autonomousMovements ? 'turn' : 'idle',
      mouth_animation: 'none',
      duration_ms: 2400,
      priority: 'idle',
    };
  }
  return {
    action_name: 'Autonomous Happy Smile',
    response_text: '',
    emotion: 'happy',
    face_expression: 'happy',
    sound_effect: 'happy',
    gesture: autonomousMovements ? 'happy' : 'idle',
    head_action: autonomousMovements ? 'happy_nod' : 'idle',
    mouth_animation: 'smile',
    duration_ms: 2500,
    priority: 'idle',
  };
}

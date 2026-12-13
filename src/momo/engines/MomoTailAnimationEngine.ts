import type { MomoTailAction, MomoTailSegmentPose } from '../types';

export const MOMO_TAIL_SEGMENT_COUNT = 8;

export interface MomoTailActionMeta {
  id: MomoTailAction;
  label: string;
  description: string;
}

export const MOMO_TAIL_ACTIONS: MomoTailActionMeta[] = [
  { id: 'happy_wag', label: 'Happy Wag', description: 'Cheerful rhythmic side-to-side sway' },
  { id: 'curious_curl', label: 'Curious Curl', description: 'Perky question-mark upright curl' },
  { id: 'thinking_curl', label: 'Thinking Curl', description: 'Slow contemplative spiral curl' },
  { id: 'excited_wave', label: 'Excited Wave', description: 'High-energy figure-8 celebration wave' },
  { id: 'sleep_curl', label: 'Sleep Curl', description: 'Cozy inward tuck around seated base' },
  { id: 'sad_slow', label: 'Sad Slow', description: 'Gentle low-droop slow movement' },
  { id: 'playful_rotation', label: 'Playful Spin', description: 'Bouncy monkey tip loop rotation' },
  { id: 'neutral_idle', label: 'Neutral Idle', description: 'Balanced S-curve breathing motion' },
  { id: 'greeting_wave', label: 'Greeting Wave', description: 'Welcoming side curl & tip wave' },
];

export const TAIL_SAFE_LIMITS = {
  pitch: [-0.46, 0.58] as const,
  yaw: [-0.52, 0.52] as const,
  roll: [-0.36, 0.36] as const,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface EvaluateTailParams {
  action: MomoTailAction;
  time: number;
  speed: number; // 0.4 .. 1.8
  range: number; // 0.4 .. 1.5
  intensity: number; // 0.4 .. 1.5
  sleepMode?: boolean;
  dockAligned?: boolean;
}

/**
 * Pure 8-segment articulated mechanical monkey tail kinematic solver.
 * Produces smooth, safe, bounded joint angles for every segment along Momo's signature curved tail.
 */
export function evaluateMomoTail(params: EvaluateTailParams): MomoTailSegmentPose[] {
  const {
    action,
    time,
    speed,
    range,
    intensity,
    sleepMode = false,
    dockAligned = false,
  } = params;

  const effectiveAction: MomoTailAction = sleepMode ? 'sleep_curl' : action;
  const t = time * clamp(speed, 0.35, 2.0);
  const amp = clamp(range, 0.35, 1.6) * clamp(intensity, 0.35, 1.6);
  const segments: MomoTailSegmentPose[] = [];

  for (let i = 0; i < MOMO_TAIL_SEGMENT_COUNT; i++) {
    const u = i / (MOMO_TAIL_SEGMENT_COUNT - 1); // 0 base -> 1 tip
    const phase = i * 0.44;

    // Signature cute baby-monkey C-curve sweeping outward-right past the torso
    // then curving upward & gently inward into an unmistakable C-hook visible from front-side views!
    const sideArcYaw = i < 2 ? -0.14 : i < 5 ? -0.06 : 0.08;
    const baseCurlPitch = i === 0 ? 0.06 : 0.20 + u * 0.28;
    let pitch = baseCurlPitch;
    let yaw = sideArcYaw;
    let roll = 0;

    switch (effectiveAction) {
      case 'happy_wag': {
        pitch = baseCurlPitch + 0.04 + Math.sin(t * 4.6 - phase) * 0.055 * amp;
        yaw = sideArcYaw + Math.sin(t * 4.6 - phase) * (0.09 + u * 0.14) * amp;
        roll = Math.cos(t * 4.6 - phase) * 0.08 * amp;
        break;
      }
      case 'curious_curl': {
        pitch = baseCurlPitch + 0.08 + Math.sin(t * 2.2 - phase) * 0.04 * amp;
        yaw = sideArcYaw + Math.sin(t * 1.9 - phase) * 0.08 * amp;
        roll = Math.sin(t * 1.8) * 0.05 * amp;
        break;
      }
      case 'thinking_curl': {
        pitch = baseCurlPitch + 0.06 + Math.cos(t * 1.5 - phase) * 0.035 * amp;
        yaw = sideArcYaw + Math.sin(t * 1.3 - phase) * 0.08 * amp;
        roll = 0.07 * u;
        break;
      }
      case 'excited_wave': {
        pitch = baseCurlPitch + 0.05 + Math.sin(t * 6.5 - phase) * 0.1 * amp;
        yaw = sideArcYaw + Math.sin(t * 5.8 - phase) * (0.12 + u * 0.16) * amp;
        roll = Math.cos(t * 5.8 - phase) * 0.11 * amp;
        break;
      }
      case 'sleep_curl': {
        // Cozy forward C-tuck hugging the side of Momo's legless seated base (and monkey dock)
        pitch = i < 2 ? 0.02 : 0.06 + u * 0.08;
        yaw = (dockAligned ? -0.26 : -0.28) + Math.sin(t * 0.9 - phase) * 0.014;
        roll = 0.05 * u;
        break;
      }
      case 'sad_slow': {
        pitch = -0.04 + u * 0.14 + Math.sin(t * 1.1 - phase) * 0.03 * amp;
        yaw = sideArcYaw * 0.8 + Math.sin(t * 0.9 - phase) * 0.06 * amp;
        roll = 0;
        break;
      }
      case 'playful_rotation': {
        pitch = baseCurlPitch + 0.04 + Math.cos(t * 5.2 - phase) * 0.11 * amp;
        yaw = sideArcYaw + Math.sin(t * 5.2 - phase) * (0.12 + u * 0.16) * amp;
        roll = Math.sin(t * 5.2 - phase) * 0.13 * amp;
        break;
      }
      case 'greeting_wave': {
        pitch = baseCurlPitch + 0.05 + Math.sin(t * 4.0 - phase) * 0.055 * amp;
        yaw = sideArcYaw + Math.sin(t * 4.2 - phase) * (0.1 + u * 0.12) * amp;
        roll = 0.08 * Math.sin(t * 4.2 - phase) * amp;
        break;
      }
      case 'neutral_idle':
      default: {
        pitch = baseCurlPitch + Math.sin(t * 1.7 - phase) * 0.035 * amp;
        yaw = sideArcYaw + Math.sin(t * 1.4 - phase) * (0.045 + u * 0.065) * amp;
        roll = Math.cos(t * 1.4 - phase) * 0.03 * amp;
        break;
      }
    }

    segments.push({
      pitch: clamp(pitch, TAIL_SAFE_LIMITS.pitch[0], TAIL_SAFE_LIMITS.pitch[1]),
      yaw: clamp(yaw, TAIL_SAFE_LIMITS.yaw[0], TAIL_SAFE_LIMITS.yaw[1]),
      roll: clamp(roll, TAIL_SAFE_LIMITS.roll[0], TAIL_SAFE_LIMITS.roll[1]),
    });
  }

  return segments;
}

export function dampTailSegments(
  current: MomoTailSegmentPose[],
  target: MomoTailSegmentPose[],
  dt: number,
  speed = 8.5
): MomoTailSegmentPose[] {
  const alpha = 1 - Math.exp(-speed * Math.min(dt, 0.08));
  return target.map((seg, idx) => {
    const prev = current[idx] ?? seg;
    return {
      pitch: prev.pitch + (seg.pitch - prev.pitch) * alpha,
      yaw: prev.yaw + (seg.yaw - prev.yaw) * alpha,
      roll: prev.roll + (seg.roll - prev.roll) * alpha,
    };
  });
}

import type { HandPose } from '../types/robot';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const OPEN_HAND: HandPose = {
  thumbCurl: 0.12,
  indexCurl: 0.08,
  middleCurl: 0.08,
  ringCurl: 0.1,
};

export const RELAXED_HAND: HandPose = {
  thumbCurl: 0.3,
  indexCurl: 0.32,
  middleCurl: 0.36,
  ringCurl: 0.4,
};

export const FIST_HAND: HandPose = {
  thumbCurl: 0.82,
  indexCurl: 0.95,
  middleCurl: 0.95,
  ringCurl: 0.95,
};

export const THUMBS_UP_HAND: HandPose = {
  thumbCurl: -0.18,
  indexCurl: 0.95,
  middleCurl: 0.95,
  ringCurl: 0.95,
};

export const POINTING_HAND: HandPose = {
  thumbCurl: 0.75,
  indexCurl: 0.02,
  middleCurl: 0.92,
  ringCurl: 0.94,
};

export const SCISSORS_HAND: HandPose = {
  thumbCurl: 0.82,
  indexCurl: 0.04,
  middleCurl: 0.04,
  ringCurl: 0.95,
};

export const HANDSHAKE_HAND: HandPose = {
  thumbCurl: 0.08,
  indexCurl: 0.24,
  middleCurl: 0.26,
  ringCurl: 0.28,
};

export const GENTLE_CUP_HAND: HandPose = {
  thumbCurl: 0.22,
  indexCurl: 0.44,
  middleCurl: 0.48,
  ringCurl: 0.52,
};

export function clampHandPose(hand: HandPose): HandPose {
  return {
    thumbCurl: clamp(hand.thumbCurl, -0.25, 1.0),
    indexCurl: clamp(hand.indexCurl, 0, 1.0),
    middleCurl: clamp(hand.middleCurl, 0, 1.0),
    ringCurl: clamp(hand.ringCurl, 0, 1.0),
  };
}

export function dampHandPose(current: HandPose, target: HandPose, alpha: number): HandPose {
  return {
    thumbCurl: current.thumbCurl + (target.thumbCurl - current.thumbCurl) * alpha,
    indexCurl: current.indexCurl + (target.indexCurl - current.indexCurl) * alpha,
    middleCurl: current.middleCurl + (target.middleCurl - current.middleCurl) * alpha,
    ringCurl: current.ringCurl + (target.ringCurl - current.ringCurl) * alpha,
  };
}

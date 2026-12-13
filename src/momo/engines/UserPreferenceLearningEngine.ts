import type {
  MomoFeedbackEntry,
  MomoGesture,
  MomoPersonality,
  MomoResponsePlan,
  MomoTailAction,
  MomoUserPreferences,
} from '../types';

const STORAGE_KEY = 'pocketbuddy_momo_simulated_prefs_v1';

export const PREFERENCE_LEARNING_DISCLOSURE =
  'Simulated rule-based preference adaptation stored locally in your browser — demonstrates personalized adaptive robotics UX without claiming a deployed trained ML model.';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createDefaultMomoPreferences(): MomoUserPreferences {
  return {
    preferredPersonality: 'cheerful',
    gestureIntensity: 1.0,
    animationSpeed: 1.0,
    poseTransitionMs: 480,
    tailSpeed: 1.0,
    tailRange: 1.0,
    tailIntensity: 1.0,
    expressionWarmth: 0.72,
    reactionFrequency: 1.0,
    likesCount: 0,
    dislikesCount: 0,
    gestureWeights: {},
    tailWeights: {},
    expressionWeights: {},
    history: [],
    isSimulatedAdaptation: true,
  };
}

export function loadMomoPreferences(): MomoUserPreferences {
  if (typeof window === 'undefined') return createDefaultMomoPreferences();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultMomoPreferences();
    const parsed = JSON.parse(raw) as Partial<MomoUserPreferences>;
    return {
      ...createDefaultMomoPreferences(),
      ...parsed,
      isSimulatedAdaptation: true,
    };
  } catch {
    return createDefaultMomoPreferences();
  }
}

export function saveMomoPreferences(prefs: MomoUserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Pure simulated preference-learning update step.
 * Gradually adapts Momo's gesture intensity, animation speed, tail liveliness,
 * gesture/tail affinity weights, and preferred personality from user Like / Dislike feedback.
 */
export function applyUserReactionFeedback(
  current: MomoUserPreferences,
  params: {
    prompt: string;
    plan: MomoResponsePlan;
    liked: boolean;
  }
): MomoUserPreferences {
  const { prompt, plan, liked } = params;
  const delta = liked ? 0.18 : -0.22;

  const isEnergetic =
    plan.gesture === 'celebration' ||
    plan.gesture === 'dance' ||
    plan.gesture === 'wave' ||
    plan.emotion === 'excited' ||
    plan.emotion === 'laughing';

  const isCalm =
    plan.gesture === 'comforting_pose' ||
    plan.gesture === 'hands_fold' ||
    plan.gesture === 'gentle_greeting' ||
    plan.emotion === 'reassuring' ||
    plan.emotion === 'sleepy';

  // Gradually nudge intensity, speed, and tail vigor based on feedback direction
  let nextIntensity = current.gestureIntensity;
  let nextSpeed = current.animationSpeed;
  let nextTailIntensity = current.tailIntensity;
  let nextWarmth = current.expressionWarmth;

  if (isEnergetic) {
    nextIntensity = clamp(current.gestureIntensity + (liked ? 0.08 : -0.1), 0.4, 1.45);
    nextSpeed = clamp(current.animationSpeed + (liked ? 0.06 : -0.08), 0.55, 1.65);
    nextTailIntensity = clamp(current.tailIntensity + (liked ? 0.08 : -0.09), 0.4, 1.45);
  } else if (isCalm) {
    nextIntensity = clamp(current.gestureIntensity + (liked ? -0.06 : 0.07), 0.4, 1.45);
    nextSpeed = clamp(current.animationSpeed + (liked ? -0.05 : 0.06), 0.55, 1.65);
    nextWarmth = clamp(current.expressionWarmth + (liked ? 0.06 : -0.05), 0.2, 1.0);
  } else {
    nextWarmth = clamp(current.expressionWarmth + (liked ? 0.04 : -0.04), 0.2, 1.0);
  }

  const prevGestureWeight = current.gestureWeights[plan.gesture] ?? 0;
  const prevTailWeight = current.tailWeights[plan.tail_action] ?? 0;
  const prevExprWeight = current.expressionWeights?.[plan.face_expression] ?? 0;

  const nextGestureWeights: Partial<Record<MomoGesture, number>> = {
    ...current.gestureWeights,
    [plan.gesture]: Number(clamp(prevGestureWeight + delta, -1, 1).toFixed(2)),
  };
  const nextTailWeights: Partial<Record<MomoTailAction, number>> = {
    ...current.tailWeights,
    [plan.tail_action]: Number(clamp(prevTailWeight + delta, -1, 1).toFixed(2)),
  };
  const nextExpressionWeights = {
    ...(current.expressionWeights ?? {}),
    [plan.face_expression]: Number(clamp(prevExprWeight + delta, -1, 1).toFixed(2)),
  };

  // Infer preferred personality shift smoothly when feedback is strong
  let nextPreferred = current.preferredPersonality;
  if (liked && plan.personality_used !== 'personalized') {
    nextPreferred = plan.personality_used;
  } else if (!liked && isEnergetic && current.gestureIntensity < 0.72) {
    nextPreferred = 'calm';
  }

  const entry: MomoFeedbackEntry = {
    id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    prompt,
    planSummary: `${plan.emotion} · ${plan.gesture} · ${plan.tail_action}`,
    emotion: plan.emotion,
    gesture: plan.gesture,
    tailAction: plan.tail_action,
    personality: plan.personality_used,
    liked,
  };

  return {
    ...current,
    preferredPersonality: nextPreferred,
    gestureIntensity: Number(nextIntensity.toFixed(2)),
    animationSpeed: Number(nextSpeed.toFixed(2)),
    tailIntensity: Number(nextTailIntensity.toFixed(2)),
    expressionWarmth: Number(nextWarmth.toFixed(2)),
    reactionFrequency: Number(
      clamp(current.reactionFrequency + (liked ? 0.04 : -0.05), 0.5, 1.35).toFixed(2)
    ),
    likesCount: current.likesCount + (liked ? 1 : 0),
    dislikesCount: current.dislikesCount + (liked ? 0 : 1),
    gestureWeights: nextGestureWeights,
    tailWeights: nextTailWeights,
    expressionWeights: nextExpressionWeights,
    history: [entry, ...current.history].slice(0, 20),
    isSimulatedAdaptation: true,
  };
}

/**
 * Returns personality profile multipliers for motion & expressiveness.
 */
export function resolveEffectiveMotionProfile(
  personality: MomoPersonality,
  prefs: MomoUserPreferences
): {
  gestureIntensity: number;
  animationSpeed: number;
  tailSpeed: number;
  tailRange: number;
  tailIntensity: number;
} {
  switch (personality) {
    case 'cheerful':
      return {
        gestureIntensity: clamp(prefs.gestureIntensity * 1.18, 0.4, 1.5),
        animationSpeed: clamp(prefs.animationSpeed * 1.15, 0.5, 1.8),
        tailSpeed: clamp(prefs.tailSpeed * 1.22, 0.4, 1.8),
        tailRange: clamp(prefs.tailRange * 1.12, 0.4, 1.5),
        tailIntensity: clamp(prefs.tailIntensity * 1.2, 0.4, 1.5),
      };
    case 'calm':
      return {
        gestureIntensity: clamp(prefs.gestureIntensity * 0.62, 0.35, 1.0),
        animationSpeed: clamp(prefs.animationSpeed * 0.72, 0.45, 1.2),
        tailSpeed: clamp(prefs.tailSpeed * 0.65, 0.4, 1.1),
        tailRange: clamp(prefs.tailRange * 0.7, 0.4, 1.1),
        tailIntensity: clamp(prefs.tailIntensity * 0.68, 0.4, 1.1),
      };
    case 'funny':
      return {
        gestureIntensity: clamp(prefs.gestureIntensity * 1.32, 0.5, 1.5),
        animationSpeed: clamp(prefs.animationSpeed * 1.22, 0.6, 1.8),
        tailSpeed: clamp(prefs.tailSpeed * 1.3, 0.5, 1.8),
        tailRange: clamp(prefs.tailRange * 1.25, 0.5, 1.5),
        tailIntensity: clamp(prefs.tailIntensity * 1.28, 0.5, 1.5),
      };
    case 'study_buddy':
      return {
        gestureIntensity: clamp(prefs.gestureIntensity * 0.85, 0.4, 1.25),
        animationSpeed: clamp(prefs.animationSpeed * 0.92, 0.5, 1.4),
        tailSpeed: clamp(prefs.tailSpeed * 0.84, 0.4, 1.4),
        tailRange: clamp(prefs.tailRange * 0.85, 0.4, 1.3),
        tailIntensity: clamp(prefs.tailIntensity * 0.85, 0.4, 1.3),
      };
    case 'personalized':
    default:
      return {
        gestureIntensity: prefs.gestureIntensity,
        animationSpeed: prefs.animationSpeed,
        tailSpeed: prefs.tailSpeed,
        tailRange: prefs.tailRange,
        tailIntensity: prefs.tailIntensity,
      };
  }
}

export function getTopLearnedGesture(prefs: MomoUserPreferences): MomoGesture {
  let best: MomoGesture = 'wave';
  let bestScore = -999;
  for (const [k, v] of Object.entries(prefs.gestureWeights)) {
    if (typeof v === 'number' && v > bestScore) {
      bestScore = v;
      best = k as MomoGesture;
    }
  }
  return bestScore > 0 ? best : prefs.preferredPersonality === 'calm' ? 'gentle_greeting' : 'celebration';
}

export function computePersonalizationConfidence(prefs: MomoUserPreferences): number {
  const total = prefs.likesCount + prefs.dislikesCount;
  if (total === 0) return 15;
  return Math.min(96, Math.round(25 + total * 9));
}

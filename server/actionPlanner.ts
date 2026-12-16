export const ALLOWED_EMOTIONS = [
  'happy',
  'excited',
  'laughing',
  'curious',
  'confused',
  'thinking',
  'sleepy',
  'sad',
  'angry',
  'shy',
  'surprised',
  'love',
  'listening',
  'talking',
  'sarcastic',
  'reassuring',
  'proud',
  'bored',
  'playful',
  'focused',
  'scared',
  'relaxed',
  'celebrating',
  'crying',
  'mischievous',
] as const;

export type ValidEmotion = (typeof ALLOWED_EMOTIONS)[number];

export const ALLOWED_GESTURES = [
  'standing_idle',
  'sitting_idle',
  'walking',
  'happy_bounce',
  'happy_foot_wiggle',
  'excited_jump',
  'hands_on_hips',
  'wave_one_hand_other_on_hip',
  'excited_both_paws_up',
  'laugh_cover_mouth_other_on_hip',
  'think_chin_other_on_hip',
  'explain_open_palm_other_on_hip',
  'confused_palm_up_other_on_hip',
  'proud_hands_on_hips',
  'surprised_paws_near_cheeks',
  'greeting_wave_other_on_hip',
  'goodbye_slow_wave_other_on_hip',
  'warning_caution_other_on_hip',
  'wave',
  'thumbs_up',
  'pointing',
  'open_palm',
  'celebration',
  'gentle_greeting',
  'simulated_handshake',
  'thinking_pose',
  'comforting_pose',
  'dance',
  'hands_fold',
  'hug',
  'peekaboo',
  'heart_gesture',
  'clapping',
  'petting',
  'holding_object',
  'shy_pose',
  'baby_bounce',
  'tickle_laugh',
  'neutral_pose',
] as const;

export type ValidGesture = (typeof ALLOWED_GESTURES)[number];

export const ALLOWED_HEAD_ACTIONS = [
  'idle',
  'excited_nod',
  'gentle_nod',
  'curious_tilt',
  'laugh_bounce',
  'thinking_look',
  'sleep_droop',
  'dance_groove',
  'reassuring_tilt',
] as const;

export type ValidHeadAction = (typeof ALLOWED_HEAD_ACTIONS)[number];

export const ALLOWED_TAIL_ACTIONS = [
  'happy_wag',
  'curious_curl',
  'thinking_curl',
  'excited_wave',
  'sleep_curl',
  'sad_slow',
  'playful_rotation',
  'neutral_idle',
  'greeting_wave',
] as const;

export type ValidTailAction = (typeof ALLOWED_TAIL_ACTIONS)[number];

export const ALLOWED_SOUNDS = [
  'boop',
  'bloop',
  'happy_chirp',
  'laughing',
  'thinking',
  'excited',
  'greeting',
  'sleep',
  'celebration',
  'funny_reaction',
] as const;

export type ValidSound = (typeof ALLOWED_SOUNDS)[number];

export interface ValidatedActionPlan {
  id: string;
  text: string;
  assistant_text: string;
  emotion: ValidEmotion;
  face_expression: ValidEmotion;
  gesture: ValidGesture;
  hand_pose: ValidGesture;
  head_action: ValidHeadAction;
  tail_action: ValidTailAction;
  sound_effect: ValidSound;
  mouth_animation: 'talking' | 'smile' | 'idle';
  duration_ms: number;
  personality_used: 'cheerful' | 'calm' | 'funny' | 'study_buddy' | 'personalized';
  provider?: string;
  model?: string;
}

const GESTURE_ALIASES: Record<string, ValidGesture> = {
  idle: 'standing_idle',
  neutral: 'standing_idle',
  neutral_pose: 'standing_idle',
  stand: 'standing_idle',
  sit: 'sitting_idle',
  bounce: 'happy_bounce',
  wiggle: 'happy_foot_wiggle',
  foot_wiggle: 'happy_foot_wiggle',
  jump: 'excited_jump',
  hands_on_hip: 'hands_on_hips',
  happy_wave: 'wave_one_hand_other_on_hip',
  wave_other_on_hip: 'wave_one_hand_other_on_hip',
  excited: 'excited_both_paws_up',
  both_paws_up: 'excited_both_paws_up',
  celebrate: 'celebration',
  laugh: 'laugh_cover_mouth_other_on_hip',
  laugh_cover_mouth: 'laugh_cover_mouth_other_on_hip',
  cover_mouth: 'laugh_cover_mouth_other_on_hip',
  think: 'think_chin_other_on_hip',
  think_chin: 'think_chin_other_on_hip',
  explain: 'explain_open_palm_other_on_hip',
  explaining: 'explain_open_palm_other_on_hip',
  explain_open_palm: 'explain_open_palm_other_on_hip',
  confused: 'confused_palm_up_other_on_hip',
  confused_palm_up: 'confused_palm_up_other_on_hip',
  palm_up: 'confused_palm_up_other_on_hip',
  comfort: 'comforting_pose',
  sad: 'comforting_pose',
  proud: 'proud_hands_on_hips',
  surprised: 'surprised_paws_near_cheeks',
  paws_near_cheeks: 'surprised_paws_near_cheeks',
  greet: 'greeting_wave_other_on_hip',
  greeting: 'greeting_wave_other_on_hip',
  goodbye: 'goodbye_slow_wave_other_on_hip',
  slow_wave: 'goodbye_slow_wave_other_on_hip',
  warning: 'warning_caution_other_on_hip',
  caution: 'warning_caution_other_on_hip',
  serious: 'warning_caution_other_on_hip',
  point: 'pointing',
  handshake: 'simulated_handshake',
  shy: 'shy_pose',
  fold: 'hands_fold',
  sleep: 'hands_fold',
  heart: 'heart_gesture',
  clap: 'clapping',
  pet: 'petting',
  hold: 'holding_object',
};

const SOUND_ALIASES: Record<string, ValidSound> = {
  cute_boop: 'boop',
  chirp: 'happy_chirp',
  giggle: 'laughing',
  chime: 'bloop',
};

export function getDefaultHandPoseForEmotion(emotion: ValidEmotion): ValidGesture {
  switch (emotion) {
    case 'happy':
    case 'playful':
      return 'wave_one_hand_other_on_hip';
    case 'excited':
      return 'excited_both_paws_up';
    case 'celebrating':
      return 'celebration';
    case 'laughing':
    case 'mischievous':
      return 'laugh_cover_mouth_other_on_hip';
    case 'thinking':
      return 'think_chin_other_on_hip';
    case 'focused':
    case 'talking':
      return 'explain_open_palm_other_on_hip';
    case 'confused':
    case 'curious':
      return 'confused_palm_up_other_on_hip';
    case 'sad':
    case 'crying':
    case 'reassuring':
      return 'comforting_pose';
    case 'proud':
      return 'proud_hands_on_hips';
    case 'surprised':
    case 'scared':
      return 'surprised_paws_near_cheeks';
    case 'angry':
    case 'sarcastic':
      return 'warning_caution_other_on_hip';
    case 'sleepy':
    case 'bored':
      return 'hands_fold';
    case 'love':
      return 'heart_gesture';
    case 'shy':
      return 'shy_pose';
    case 'listening':
    case 'relaxed':
    default:
      return 'standing_idle';
  }
}

function asValidEmotion(raw: unknown, fallback: ValidEmotion = 'happy'): ValidEmotion {
  if (typeof raw === 'string' && (ALLOWED_EMOTIONS as readonly string[]).includes(raw)) {
    return raw as ValidEmotion;
  }
  return fallback;
}

function asValidGesture(raw: unknown, fallback: ValidGesture = 'hands_on_hips'): ValidGesture {
  if (typeof raw === 'string') {
    const normalized = raw.trim().toLowerCase();
    if ((ALLOWED_GESTURES as readonly string[]).includes(normalized)) {
      return normalized as ValidGesture;
    }
    if (GESTURE_ALIASES[normalized]) {
      return GESTURE_ALIASES[normalized];
    }
  }
  return fallback;
}

function asValidHead(raw: unknown, fallback: ValidHeadAction = 'gentle_nod'): ValidHeadAction {
  if (typeof raw === 'string' && (ALLOWED_HEAD_ACTIONS as readonly string[]).includes(raw)) {
    return raw as ValidHeadAction;
  }
  return fallback;
}

function asValidTail(raw: unknown, fallback: ValidTailAction = 'happy_wag'): ValidTailAction {
  if (typeof raw === 'string' && (ALLOWED_TAIL_ACTIONS as readonly string[]).includes(raw)) {
    return raw as ValidTailAction;
  }
  return fallback;
}

function asValidSound(raw: unknown, fallback: ValidSound = 'boop'): ValidSound {
  if (typeof raw === 'string') {
    const normalized = raw.trim().toLowerCase();
    if ((ALLOWED_SOUNDS as readonly string[]).includes(normalized)) {
      return normalized as ValidSound;
    }
    if (SOUND_ALIASES[normalized]) {
      return SOUND_ALIASES[normalized];
    }
  }
  return fallback;
}

/**
 * Derives a rich, context-aware deterministic animation mapping across all 15 emotion/gesture
 * categories when the model responds with plain text or omits optional animation metadata.
 */
export function inferEmotionDefaultsFromText(replyText: string): {
  emotion: ValidEmotion;
  gesture: ValidGesture;
  head_action: ValidHeadAction;
  tail_action: ValidTailAction;
  sound_effect: ValidSound;
} {
  const lower = replyText.toLowerCase();

  if (/(good night|sleep well|rest up|sweet dreams|bedtime|sleepy)/.test(lower)) {
    return {
      emotion: 'sleepy',
      gesture: 'hands_fold',
      head_action: 'sleep_droop',
      tail_action: 'sleep_curl',
      sound_effect: 'sleep',
    };
  }
  if (/(goodbye|bye|see you|take care|catch you later|talk soon)/.test(lower)) {
    return {
      emotion: 'happy',
      gesture: 'goodbye_slow_wave_other_on_hip',
      head_action: 'gentle_nod',
      tail_action: 'greeting_wave',
      sound_effect: 'greeting',
    };
  }
  if (/\b(hello|hi there|hey+|good morning|good evening|welcome|howdy)\b/.test(lower)) {
    return {
      emotion: 'happy',
      gesture: 'greeting_wave_other_on_hip',
      head_action: 'gentle_nod',
      tail_action: 'greeting_wave',
      sound_effect: 'greeting',
    };
  }
  if (/(congrat|celebrat|amazing job|nailed it|woohoo|victory|champion)/.test(lower)) {
    return {
      emotion: 'celebrating',
      gesture: 'celebration',
      head_action: 'excited_nod',
      tail_action: 'excited_wave',
      sound_effect: 'celebration',
    };
  }
  if (/(awesome|yay|super excited|can't wait|fantastic|thrilled)/.test(lower)) {
    return {
      emotion: 'excited',
      gesture: 'excited_both_paws_up',
      head_action: 'excited_nod',
      tail_action: 'excited_wave',
      sound_effect: 'excited',
    };
  }
  if (/(haha|hehe|joke|banana|punchline|funny|giggle|hilarious|silly)/.test(lower)) {
    return {
      emotion: 'laughing',
      gesture: 'laugh_cover_mouth_other_on_hip',
      head_action: 'laugh_bounce',
      tail_action: 'playful_rotation',
      sound_effect: 'laughing',
    };
  }
  if (/(whoa|wow|surpris|no way|unexpected|unbelievable|omg|astonish)/.test(lower)) {
    return {
      emotion: 'surprised',
      gesture: 'surprised_paws_near_cheeks',
      head_action: 'excited_nod',
      tail_action: 'curious_curl',
      sound_effect: 'excited',
    };
  }
  if (/(warning|caution|careful|danger|important to avoid|do not|never share|critical)/.test(lower)) {
    return {
      emotion: 'focused',
      gesture: 'warning_caution_other_on_hip',
      head_action: 'idle',
      tail_action: 'neutral_idle',
      sound_effect: 'bloop',
    };
  }
  if (/(sorry to hear|here for you|it's okay|breathe|support you|tough day|comfort|feel better)/.test(lower)) {
    return {
      emotion: 'reassuring',
      gesture: 'comforting_pose',
      head_action: 'reassuring_tilt',
      tail_action: 'sad_slow',
      sound_effect: 'boop',
    };
  }
  if (/(not sure|unclear|confus|which time|could you clarify|did you mean|puzzl)/.test(lower)) {
    return {
      emotion: 'confused',
      gesture: 'confused_palm_up_other_on_hip',
      head_action: 'curious_tilt',
      tail_action: 'curious_curl',
      sound_effect: 'bloop',
    };
  }
  if (/(hmm|let me think|interesting question|consider|weighing|analyz)/.test(lower)) {
    return {
      emotion: 'thinking',
      gesture: 'think_chin_other_on_hip',
      head_action: 'thinking_look',
      tail_action: 'thinking_curl',
      sound_effect: 'thinking',
    };
  }
  if (/(proud of|accomplished|reminder|task|scheduled|saved|done!|completed)/.test(lower)) {
    return {
      emotion: 'proud',
      gesture: 'proud_hands_on_hips',
      head_action: 'gentle_nod',
      tail_action: 'happy_wag',
      sound_effect: 'happy_chirp',
    };
  }
  if (/(study plan|step 1|algorithm|code|function|explain|summary|here are|let's break|enables|means|because|works by)/.test(lower)) {
    return {
      emotion: 'focused',
      gesture: 'explain_open_palm_other_on_hip',
      head_action: 'gentle_nod',
      tail_action: 'curious_curl',
      sound_effect: 'thinking',
    };
  }
  return {
    emotion: 'happy',
    gesture: 'wave_one_hand_other_on_hip',
    head_action: 'gentle_nod',
    tail_action: 'happy_wag',
    sound_effect: 'boop',
  };
}

/**
 * Validates and sanitizes an LLM-generated multimodal action plan so actuator bounds,
 * hand_pose validation, and non-conflicting animation rules are always guaranteed.
 */
export function sanitizeActionPlan(input: {
  text: string;
  rawPlan?: Partial<Record<string, unknown>>;
  personality: 'cheerful' | 'calm' | 'funny' | 'study_buddy' | 'personalized';
  provider?: string;
  model?: string;
  dislikedGestures?: string[];
  animationSpeed?: number;
}): ValidatedActionPlan {
  const cleanText = input.text.trim();
  const inferred = inferEmotionDefaultsFromText(cleanText);
  const raw = input.rawPlan ?? {};

  const emotion = asValidEmotion(raw.emotion, inferred.emotion);
  const faceExpression = asValidEmotion(raw.face_expression ?? raw.emotion, emotion);

  // Prefer explicit hand_pose, then gesture, then emotion-aligned default or inferred gesture
  const rawHandPose = raw.hand_pose ?? raw.gesture;
  const emotionDefaultGesture =
    raw.emotion !== undefined ? getDefaultHandPoseForEmotion(emotion) : inferred.gesture;
  let gesture = asValidGesture(rawHandPose, emotionDefaultGesture);
  let headAction = asValidHead(raw.head_action, inferred.head_action);
  let tailAction = asValidTail(raw.tail_action, inferred.tail_action);
  const soundEffect = asValidSound(raw.sound_effect, inferred.sound_effect);

  // Enforce non-conflicting sleep posture rules
  if (emotion === 'sleepy' || faceExpression === 'sleepy' || tailAction === 'sleep_curl') {
    gesture = 'hands_fold';
    headAction = 'sleep_droop';
    tailAction = 'sleep_curl';
  }

  // Respect user's learned disliked gestures
  if (
    input.dislikedGestures &&
    input.dislikedGestures.includes(gesture) &&
    gesture !== 'hands_fold' &&
    gesture !== 'hands_on_hips'
  ) {
    gesture = input.personality === 'calm' ? 'hands_on_hips' : 'explain_open_palm_other_on_hip';
  }

  const rawDuration = typeof raw.duration_ms === 'number' ? raw.duration_ms : 2800;
  const speed = Math.max(0.5, Math.min(1.8, input.animationSpeed ?? 1.0));
  const clampedDuration = Math.round(
    Math.max(1600, Math.min(5500, rawDuration / speed))
  );

  return {
    id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    text: cleanText,
    assistant_text: cleanText,
    emotion,
    face_expression: faceExpression,
    gesture,
    hand_pose: gesture,
    head_action: headAction,
    tail_action: tailAction,
    sound_effect: soundEffect,
    mouth_animation: emotion === 'sleepy' ? 'idle' : 'talking',
    duration_ms: clampedDuration,
    personality_used: input.personality,
    provider: input.provider,
    model: input.model,
  };
}

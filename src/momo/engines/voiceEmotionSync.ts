import type { MomoEmotion, MomoGesture, MomoHeadAction, MomoTailAction } from '../types';

export interface VoiceBehaviorCue {
  emotion: MomoEmotion;
  gesture: MomoGesture;
  headAction: MomoHeadAction;
  tailAction: MomoTailAction;
  label: string;
}

/**
 * Pure deterministic mapper that synchronizes Momo's 3D face expression,
 * emotion-based rounded mitten-paw pose, head movement, and posture cues with live spoken dialogue meaning.
 */
export function mapVoiceTranscriptToMomoBehavior(text: string): VoiceBehaviorCue {
  const lower = text.toLowerCase();

  // Sleepy / Good night -> folded paws inward & seated tuck
  if (/\b(good night|goodnight|sleep well|bedtime|sweet dreams|sleepy|time for bed)\b/.test(lower)) {
    return {
      emotion: 'sleepy',
      gesture: 'hands_fold',
      headAction: 'sleep_droop',
      tailAction: 'sleep_curl',
      label: 'Sleepy rest',
    };
  }

  // Goodbye -> slow farewell wave with other paw on hip
  if (/\b(bye|goodbye|see you|take care|catch you later|talk soon)\b/.test(lower)) {
    return {
      emotion: 'happy',
      gesture: 'goodbye_slow_wave_other_on_hip',
      headAction: 'gentle_nod',
      tailAction: 'greeting_wave',
      label: 'Goodbye wave',
    };
  }

  // Greeting -> friendly greeting wave with other paw on hip
  if (/\b(hey+|hello|hi there|good morning|good evening|welcome|nice to meet|howdy)\b/.test(lower)) {
    return {
      emotion: 'happy',
      gesture: 'greeting_wave_other_on_hip',
      headAction: 'gentle_nod',
      tailAction: 'greeting_wave',
      label: 'Friendly greeting',
    };
  }

  // Surprised -> both paws raised near cheeks
  if (/\b(whoa|wow|surpris|no way|unexpected|unbelievable|omg|really\?!)\b/.test(lower)) {
    return {
      emotion: 'surprised',
      gesture: 'surprised_paws_near_cheeks',
      headAction: 'excited_nod',
      tailAction: 'curious_curl',
      label: 'Surprised gasp',
    };
  }

  // Affection / Heart / Gratitude -> heart gesture or hug
  if (/\b(love|heart|thank you|thanks|sweet|adorable|cute|miss you|hug)\b/.test(lower)) {
    return {
      emotion: 'love',
      gesture: lower.includes('hug') ? 'hug' : 'heart_gesture',
      headAction: 'reassuring_tilt',
      tailAction: 'excited_wave',
      label: 'Warm affection',
    };
  }

  // Comforting / Reassuring / Sad -> both paws gently toward chest
  if (
    /\b(sorry|don't worry|it's okay|here for you|take a breath|breathe|stressed|tough day|comfort|feel better)\b/.test(
      lower
    )
  ) {
    return {
      emotion: 'reassuring',
      gesture: 'comforting_pose',
      headAction: 'reassuring_tilt',
      tailAction: 'sad_slow',
      label: 'Comforting companion',
    };
  }

  // Funny / Laughing -> one paw covers mouth, other on hip, laughing body shake
  if (/\b(haha|hehe|joke|funny|hilarious|giggle|banana|silly|laugh)\b/.test(lower)) {
    return {
      emotion: 'laughing',
      gesture: 'laugh_cover_mouth_other_on_hip',
      headAction: 'laugh_bounce',
      tailAction: 'playful_rotation',
      label: 'Funny giggle',
    };
  }

  // Celebration -> both paws raised high bouncing
  if (/\b(congrat|celebrat|well done|crushed it|nailed it|woohoo|victory|champion)\b/.test(lower)) {
    return {
      emotion: 'celebrating',
      gesture: 'celebration',
      headAction: 'excited_nod',
      tailAction: 'excited_wave',
      label: 'Happy celebration',
    };
  }

  // Excited -> both paws raised joyfully upward
  if (/\b(awesome|amazing|super happy|yay|fantastic|excited|thrilled)\b/.test(lower)) {
    return {
      emotion: 'excited',
      gesture: 'excited_both_paws_up',
      headAction: 'excited_nod',
      tailAction: 'excited_wave',
      label: 'Excited cheer',
    };
  }

  // Proud / Accomplished / Reminder saved -> confident hands on hips with chest raised
  if (/\b(proud|saved|scheduled|reminder set|task added|done!|completed|you got this)\b/.test(lower)) {
    return {
      emotion: 'proud',
      gesture: 'proud_hands_on_hips',
      headAction: 'gentle_nod',
      tailAction: 'happy_wag',
      label: 'Proud posture',
    };
  }

  // Confused / Clarification -> one paw palm-up, other on hip, tilted head
  if (/\b(what time|which time|clarify|not sure|confused|unclear|did you mean|hmm\?)\b/.test(lower)) {
    return {
      emotion: 'confused',
      gesture: 'confused_palm_up_other_on_hip',
      headAction: 'curious_tilt',
      tailAction: 'curious_curl',
      label: 'Curious clarification',
    };
  }

  // Thinking / Wondering -> paw touching chin/head, other on hip
  if (/\b(hmm+|let me think|let's see|interesting question|curious|wonder|consider)\b/.test(lower)) {
    return {
      emotion: 'thinking',
      gesture: 'think_chin_other_on_hip',
      headAction: 'thinking_look',
      tailAction: 'thinking_curl',
      label: 'Thoughtful chin pose',
    };
  }

  // Serious / Warning -> one paw raised gently as caution gesture, other on hip
  if (/\b(important|warning|careful|serious|note that|critical|caution|avoid|danger)\b/.test(lower)) {
    return {
      emotion: 'focused',
      gesture: 'warning_caution_other_on_hip',
      headAction: 'idle',
      tailAction: 'neutral_idle',
      label: 'Calm caution',
    };
  }

  // Explaining / Teaching / Coaching -> one paw forward open-palm, other on hip
  if (
    /\b(first|second|step|because|explain|interview|prepare|company|question|practice|answer|example|strategy|tip|enables|means|works)\b/.test(
      lower
    )
  ) {
    return {
      emotion: 'focused',
      gesture: 'explain_open_palm_other_on_hip',
      headAction: 'gentle_nod',
      tailAction: 'curious_curl',
      label: 'Explaining gesture',
    };
  }

  // Default cheerful conversational speaking -> happy one-paw wave with other on hip
  return {
    emotion: 'happy',
    gesture: 'wave_one_hand_other_on_hip',
    headAction: 'gentle_nod',
    tailAction: 'happy_wag',
    label: 'Friendly conversation',
  };
}

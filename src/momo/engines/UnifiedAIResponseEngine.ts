import type {
  MomoCuteInteractionId,
  MomoGesture,
  MomoPersonality,
  MomoResponsePlan,
  MomoTailAction,
  MomoUserPreferences,
} from '../types';
import { getTopLearnedGesture } from './UserPreferenceLearningEngine';

export interface MomoPersonalityMeta {
  id: MomoPersonality;
  label: string;
  tagline: string;
}

export const MOMO_PERSONALITIES: MomoPersonalityMeta[] = [
  { id: 'cheerful', label: 'Cheerful Momo', tagline: 'Energetic gestures & active happy tail' },
  { id: 'calm', label: 'Calm Momo', tagline: 'Gentle movements & soft soothing pace' },
  { id: 'funny', label: 'Funny Momo', tagline: 'Playful expressions & comedic reactions' },
  { id: 'study_buddy', label: 'Study Buddy Momo', tagline: 'Focused reminders & encouraging pointers' },
  { id: 'personalized', label: 'Personalized Momo', tagline: 'Adapts dynamically to your feedback' },
];

export type MomoDemoActionId =
  | 'happy'
  | 'laugh'
  | 'sleep'
  | 'dance'
  | 'wave_hello'
  | 'celebrate'
  | 'thinking'
  | 'personalized';

export interface MomoDemoPreset {
  id: MomoDemoActionId;
  label: string;
}

export const MOMO_DEMO_BUTTONS: MomoDemoPreset[] = [
  { id: 'happy', label: 'Make Momo Happy' },
  { id: 'laugh', label: 'Make Momo Laugh' },
  { id: 'sleep', label: 'Make Momo Sleep' },
  { id: 'dance', label: 'Make Momo Dance' },
  { id: 'wave_hello', label: 'Wave Hello' },
  { id: 'celebrate', label: 'Celebrate' },
  { id: 'thinking', label: 'Thinking Mode' },
  { id: 'personalized', label: 'Personalized Reaction' },
];

export interface MomoCuteInteractionMeta {
  id: MomoCuteInteractionId;
  label: string;
  description: string;
}

export const MOMO_CUTE_INTERACTIONS: MomoCuteInteractionMeta[] = [
  { id: 'pet_head', label: 'Pet Head', description: 'Happy eyes & gentle head nuzzle' },
  { id: 'pat_cheek', label: 'Pat Cheek', description: 'Rosy cheek blush & cute chirp' },
  { id: 'tickling', label: 'Tickling Mode', description: 'Giggle squint, wobble & spinning tail' },
  { id: 'hug', label: 'Hug Mode', description: 'Both arms raised in a warm welcoming hug' },
  { id: 'peekaboo', label: 'Peekaboo', description: 'Hides face briefly with tiny paws' },
  { id: 'baby_monkey', label: 'Baby Monkey', description: 'Playful bounce, big eyes & funny chirps' },
  { id: 'funny', label: 'Funny Mode', description: 'Mischievous grin & bouncy comedy wiggle' },
  { id: 'comfort', label: 'Comfort Mode', description: 'Calm soothing face & gentle gesture' },
  { id: 'sleep', label: 'Sleep Mode', description: 'Eyes close, hands fold & tail curls inward' },
  { id: 'dance', label: 'Dance Mode', description: 'Coordinated arms, head & tail groove' },
  { id: 'happy', label: 'Happy Mode', description: 'Bright sparkling eyes & cheerful tail wag' },
  { id: 'laugh', label: 'Laugh Mode', description: 'Joyful ^ ^ squint & giggling bounce' },
  { id: 'shy', label: 'Shy Mode', description: 'Looks down, blushes & curls tail' },
  { id: 'curious', label: 'Curious Mode', description: 'Head tilt & perky question-mark tail' },
  { id: 'thinking', label: 'Thinking Mode', description: 'Chin pose & slow contemplative curl' },
  { id: 'celebration', label: 'Celebration', description: 'Starry eyes, raised arms & excited wave' },
  { id: 'greeting', label: 'Greeting Mode', description: 'Warm wave & welcoming tail sway' },
  { id: 'listening', label: 'Listening Mode', description: 'Attentive glowing pulse & gentle nod' },
];

export const MOMO_QUICK_PROMPTS: string[] = [
  'Hello Momo',
  'I completed my project!',
  'I am bored',
  'I feel sad',
  'Good night',
  'Help me study',
  'Give me a handshake',
  'Tell me something funny',
];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Adapts a candidate gesture/tail choice when Personalized Momo is active and the user
 * has disliked a specific gesture or clearly prefers calmer/livelier styles.
 */
function personalizePlan(
  plan: MomoResponsePlan,
  personality: MomoPersonality,
  prefs: MomoUserPreferences
): MomoResponsePlan {
  if (personality !== 'personalized') return plan;

  let gesture: MomoGesture = plan.gesture;
  let tailAction: MomoTailAction = plan.tail_action;

  const gestureWeight = prefs.gestureWeights[gesture] ?? 0;
  if (gestureWeight < -0.2) {
    gesture = prefs.gestureIntensity < 0.78 ? 'gentle_greeting' : 'thumbs_up';
  }
  const tailWeight = prefs.tailWeights[tailAction] ?? 0;
  if (tailWeight < -0.2) {
    tailAction = prefs.tailIntensity < 0.75 ? 'neutral_idle' : 'curious_curl';
  }

  const durationScale = 1 / Math.max(0.6, prefs.animationSpeed);
  return {
    ...plan,
    gesture,
    tail_action: tailAction,
    duration_ms: Math.round(plan.duration_ms * durationScale),
    personality_used: 'personalized',
  };
}

/**
 * Unified AI Response Engine:
 * User Input -> Context Understanding -> Multimodal Action Plan (Text + Face + Sound + Gesture + Head + Tail).
 */
export function generateMomoResponsePlan(params: {
  input: string;
  personality: MomoPersonality;
  preferences: MomoUserPreferences;
}): MomoResponsePlan {
  const { input, personality, preferences } = params;
  const q = input.trim().toLowerCase();

  let plan: MomoResponsePlan;

  // 1. Exact prompt example: "Hello Momo" / greeting
  if (/\b(hello|hi|hey|momo|good morning|namaste)\b/.test(q) && !/night|sad|bored|project/.test(q)) {
    const text =
      personality === 'calm'
        ? 'Hello there. Momo is right here whenever you need a calm friend.'
        : personality === 'funny'
          ? 'Heyyy! Your tiny pocket monkey has officially reported for shenanigans!'
          : personality === 'study_buddy'
            ? 'Hey! Ready to crush today’s goals together?'
            : 'Heyyy! Your tiny monkey buddy is here!';

    plan = {
      id: makeId('plan'),
      text,
      emotion: 'happy',
      face_expression: 'happy',
      sound_effect: 'greeting',
      gesture: personality === 'calm' ? 'gentle_greeting' : 'wave',
      head_action: personality === 'calm' ? 'gentle_nod' : 'excited_nod',
      tail_action: personality === 'calm' ? 'curious_curl' : 'greeting_wave',
      duration_ms: 2600,
      personality_used: personality,
    };
  }
  // 2. Exact prompt example: "I completed my project!" / achievement
  else if (/(completed|finished|done|passed|won|built|achieved|project)/.test(q)) {
    const text =
      personality === 'calm'
        ? 'Well done. You stayed steady and finished your project — proud of you.'
        : personality === 'study_buddy'
          ? 'Awesome milestone! Let’s check that task off — you nailed it!'
          : 'Whoa! Genius mode activated!';

    plan = {
      id: makeId('plan'),
      text,
      emotion: 'excited',
      face_expression: 'excited',
      sound_effect: 'celebration',
      gesture: 'celebration',
      head_action: 'excited_nod',
      tail_action: 'excited_wave',
      duration_ms: 3000,
      personality_used: personality,
    };
  }
  // 3. Exact prompt example: "I am bored"
  else if (/(bored|boring|nothing to do|entertain|dance|play)/.test(q)) {
    plan = {
      id: makeId('plan'),
      text:
        personality === 'funny'
          ? 'Boredom detected! Deploying emergency monkey wiggle protocol!'
          : 'Let’s do something fun!',
      emotion: 'laughing',
      face_expression: 'laughing',
      sound_effect: 'funny_reaction',
      gesture: 'dance',
      head_action: 'dance_groove',
      tail_action: 'playful_rotation',
      duration_ms: 3200,
      personality_used: personality,
    };
  }
  // 4. Exact prompt example: "I feel sad" / supportive empathy
  else if (/(sad|stressed|tired|lonely|upset|anxious|down|cry)/.test(q)) {
    plan = {
      id: makeId('plan'),
      text: "I'm here with you. Want to talk?",
      emotion: 'reassuring',
      face_expression: 'reassuring',
      sound_effect: 'boop',
      gesture: 'comforting_pose',
      head_action: 'reassuring_tilt',
      tail_action: 'sad_slow',
      duration_ms: 3400,
      personality_used: personality,
    };
  }
  // 5. Exact prompt example: "Good night" / sleep
  else if (/(good night|goodnight|sleep|bedtime|nap)/.test(q)) {
    plan = {
      id: makeId('plan'),
      text: 'Good night, human!',
      emotion: 'sleepy',
      face_expression: 'sleepy',
      sound_effect: 'sleep',
      gesture: 'hands_fold',
      head_action: 'sleep_droop',
      tail_action: 'sleep_curl',
      duration_ms: 3400,
      personality_used: personality,
    };
  }
  // 6. Study / reminder / focus assistance
  else if (/(study|focus|remind|exam|homework|task|notes)/.test(q)) {
    plan = {
      id: makeId('plan'),
      text: 'Study Buddy Momo locked in! Let’s tackle one 25-minute focus sprint right now.',
      emotion: 'thinking',
      face_expression: 'curious',
      sound_effect: 'thinking',
      gesture: 'pointing',
      head_action: 'gentle_nod',
      tail_action: 'thinking_curl',
      duration_ms: 2800,
      personality_used: personality,
    };
  }
  // 7. Simulated safe handshake
  else if (/(handshake|shake hand|high five)/.test(q)) {
    plan = {
      id: makeId('plan'),
      text: 'Extending my tiny robotic paw for a gentle simulated handshake!',
      emotion: 'happy',
      face_expression: 'happy',
      sound_effect: 'happy_chirp',
      gesture: 'simulated_handshake',
      head_action: 'gentle_nod',
      tail_action: 'happy_wag',
      duration_ms: 2800,
      personality_used: personality,
      safety_note: 'Simulated low-torque micro-servo handshake animation only.',
    };
  }
  // 8. Jokes / funny
  else if (/(joke|funny|laugh|banana|monkey)/.test(q)) {
    plan = {
      id: makeId('plan'),
      text: 'Why did the robot monkey bring a USB-C cable to the jungle? To stay charged on every branch!',
      emotion: 'laughing',
      face_expression: 'laughing',
      sound_effect: 'laughing',
      gesture: 'dance',
      head_action: 'laugh_bounce',
      tail_action: 'playful_rotation',
      duration_ms: 3200,
      personality_used: personality,
    };
  }
  // 9. Love / thanks / compliment
  else if (/(love|cute|thank|awesome|good boy|sweet)/.test(q)) {
    plan = {
      id: makeId('plan'),
      text: 'Aww, you’re making my copper ears warm! Always happy to be your tiny buddy!',
      emotion: 'love',
      face_expression: 'love',
      sound_effect: 'happy_chirp',
      gesture: 'thumbs_up',
      head_action: 'curious_tilt',
      tail_action: 'happy_wag',
      duration_ms: 2800,
      personality_used: personality,
    };
  }
  // 10. Question / thinking fallback
  else if (q.includes('?') || /(how|why|what|explain|think|help)/.test(q)) {
    plan = {
      id: makeId('plan'),
      text: 'Hmm, great question! Let me tilt my head, curl my tail, and think that through with you.',
      emotion: 'thinking',
      face_expression: 'thinking',
      sound_effect: 'thinking',
      gesture: 'thinking_pose',
      head_action: 'thinking_look',
      tail_action: 'thinking_curl',
      duration_ms: 2900,
      personality_used: personality,
    };
  } else {
    plan = {
      id: makeId('plan'),
      text:
        personality === 'funny'
          ? `Ooh, "${input.trim()}"! My tail servos are tingling with curiosity!`
          : `Got it! I heard "${input.trim()}" — Momo is tuned in and ready with you.`,
      emotion: 'curious',
      face_expression: 'curious',
      sound_effect: 'bloop',
      gesture: 'open_palm',
      head_action: 'curious_tilt',
      tail_action: 'curious_curl',
      duration_ms: 2500,
      personality_used: personality,
    };
  }

  return personalizePlan(plan, personality, preferences);
}

/**
 * Generates coordinated multimodal action plans for each of the 8 Demo Controls.
 */
export function buildDemoActionPlan(
  demoId: MomoDemoActionId,
  personality: MomoPersonality,
  preferences: MomoUserPreferences
): MomoResponsePlan {
  switch (demoId) {
    case 'happy':
      return personalizePlan(
        {
          id: makeId('demo'),
          text: 'Feeling super bright and cheerful today! Look at my happy tail wag!',
          emotion: 'happy',
          face_expression: 'happy',
          sound_effect: 'happy_chirp',
          gesture: 'thumbs_up',
          head_action: 'excited_nod',
          tail_action: 'happy_wag',
          duration_ms: 2800,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'laugh':
      return personalizePlan(
        {
          id: makeId('demo'),
          text: 'Hehehe! That tickled my forehead touch sensor!',
          emotion: 'laughing',
          face_expression: 'laughing',
          sound_effect: 'laughing',
          gesture: 'celebration',
          head_action: 'laugh_bounce',
          tail_action: 'playful_rotation',
          duration_ms: 2900,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'sleep':
      return {
        id: makeId('demo'),
        text: 'Entering cozy sleep mode — tail curled inward and hands folded.',
        emotion: 'sleepy',
        face_expression: 'sleepy',
        sound_effect: 'sleep',
        gesture: 'hands_fold',
        head_action: 'sleep_droop',
        tail_action: 'sleep_curl',
        duration_ms: 3500,
        personality_used: personality,
      };
    case 'dance':
      return personalizePlan(
        {
          id: makeId('demo'),
          text: 'Cue the monkey groove! Arms swaying and tail spinning!',
          emotion: 'excited',
          face_expression: 'excited',
          sound_effect: 'funny_reaction',
          gesture: 'dance',
          head_action: 'dance_groove',
          tail_action: 'playful_rotation',
          duration_ms: 3400,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'wave_hello':
      return personalizePlan(
        {
          id: makeId('demo'),
          text: 'Heyyy! Your tiny monkey buddy Momo waves hello!',
          emotion: 'happy',
          face_expression: 'happy',
          sound_effect: 'greeting',
          gesture: 'wave',
          head_action: 'gentle_nod',
          tail_action: 'greeting_wave',
          duration_ms: 2600,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'celebrate':
      return personalizePlan(
        {
          id: makeId('demo'),
          text: 'You did it! I’m so proud of you! Genius mode activated!',
          emotion: 'excited',
          face_expression: 'excited',
          sound_effect: 'celebration',
          gesture: 'celebration',
          head_action: 'excited_nod',
          tail_action: 'excited_wave',
          duration_ms: 3000,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'thinking':
      return personalizePlan(
        {
          id: makeId('demo'),
          text: 'Thinking mode active — analyzing options with my curious tail curl.',
          emotion: 'thinking',
          face_expression: 'thinking',
          sound_effect: 'thinking',
          gesture: 'thinking_pose',
          head_action: 'thinking_look',
          tail_action: 'thinking_curl',
          duration_ms: 3000,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'personalized':
    default: {
      const favoriteGesture = getTopLearnedGesture(preferences);
      const isCalmPref = preferences.preferredPersonality === 'calm' || preferences.gestureIntensity < 0.78;
      return {
        id: makeId('demo'),
        text: isCalmPref
          ? `Personalized for you (${preferences.preferredPersonality} style, ${Math.round(preferences.gestureIntensity * 100)}% intensity): calm, warm, and steady.`
          : `Personalized for you (${preferences.preferredPersonality} style, ${Math.round(preferences.gestureIntensity * 100)}% intensity): adapting my favorite ${favoriteGesture.replace('_', ' ')} move!`,
        emotion: isCalmPref ? 'reassuring' : 'excited',
        face_expression: isCalmPref ? 'reassuring' : 'happy',
        sound_effect: isCalmPref ? 'boop' : 'excited',
        gesture: favoriteGesture,
        head_action: isCalmPref ? 'reassuring_tilt' : 'excited_nod',
        tail_action: isCalmPref ? 'curious_curl' : 'happy_wag',
        duration_ms: 3000,
        personality_used: 'personalized',
      };
    }
  }
}

/**
 * Generates coordinated multimodal action plans for all 10 Cute Baby-Monkey Interactions.
 */
export function buildCuteInteractionPlan(
  interactionId: MomoCuteInteractionId,
  personality: MomoPersonality,
  preferences: MomoUserPreferences
): MomoResponsePlan {
  switch (interactionId) {
    case 'pet_head':
      return personalizePlan(
        {
          id: makeId('cute'),
          text: 'Aww, head pats! My little baby-monkey ears are wiggling with joy!',
          emotion: 'happy',
          face_expression: 'happy',
          sound_effect: 'happy_chirp',
          gesture: 'gentle_greeting',
          head_action: 'gentle_nod',
          tail_action: 'happy_wag',
          duration_ms: 2800,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'pat_cheek':
      return personalizePlan(
        {
          id: makeId('cute'),
          text: 'Boop! Hehe, you patted my cheek and made me blush!',
          emotion: 'shy',
          face_expression: 'shy',
          sound_effect: 'boop',
          gesture: 'shy_pose',
          head_action: 'curious_tilt',
          tail_action: 'curious_curl',
          duration_ms: 2800,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'tickling':
      return personalizePlan(
        {
          id: makeId('cute'),
          text: 'Hehehe! Stop, that tickles my little monkey belly!',
          emotion: 'laughing',
          face_expression: 'laughing',
          sound_effect: 'laughing',
          gesture: 'tickle_laugh',
          head_action: 'laugh_bounce',
          tail_action: 'playful_rotation',
          duration_ms: 3200,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'hug':
      return personalizePlan(
        {
          id: makeId('cute'),
          text: 'Arms wide open! Come here for a warm baby-monkey hug!',
          emotion: 'love',
          face_expression: 'love',
          sound_effect: 'greeting',
          gesture: 'hug',
          head_action: 'curious_tilt',
          tail_action: 'happy_wag',
          duration_ms: 3200,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'shy':
      return {
        id: makeId('cute'),
        text: 'Oh… you’re making tiny Momo feel shy!',
        emotion: 'shy',
        face_expression: 'shy',
        sound_effect: 'bloop',
        gesture: 'shy_pose',
        head_action: 'reassuring_tilt',
        tail_action: 'sleep_curl',
        duration_ms: 3000,
        personality_used: personality,
      };
    case 'peekaboo':
      return {
        id: makeId('cute'),
        text: 'Where is Momo? … Peekaboo! Surprise!',
        emotion: 'surprised',
        face_expression: 'surprised',
        sound_effect: 'excited',
        gesture: 'peekaboo',
        head_action: 'excited_nod',
        tail_action: 'excited_wave',
        duration_ms: 3600,
        personality_used: personality,
      };
    case 'baby_monkey':
      return personalizePlan(
        {
          id: makeId('cute'),
          text: 'Ooh-ooh! Baby Monkey Mode activated — bounce, sparkle, and tail wiggle!',
          emotion: 'excited',
          face_expression: 'excited',
          sound_effect: 'funny_reaction',
          gesture: 'baby_bounce',
          head_action: 'laugh_bounce',
          tail_action: 'excited_wave',
          duration_ms: 3400,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'comfort':
      return {
        id: makeId('cute'),
        text: 'Take a soft breath. Tiny Momo is right here beside you.',
        emotion: 'reassuring',
        face_expression: 'reassuring',
        sound_effect: 'boop',
        gesture: 'comforting_pose',
        head_action: 'reassuring_tilt',
        tail_action: 'sad_slow',
        duration_ms: 3400,
        personality_used: personality,
      };
    case 'dance':
      return personalizePlan(
        {
          id: makeId('cute'),
          text: 'Dance mode! Watch my baby-monkey paws and curved tail groove!',
          emotion: 'excited',
          face_expression: 'happy',
          sound_effect: 'celebration',
          gesture: 'dance',
          head_action: 'dance_groove',
          tail_action: 'playful_rotation',
          duration_ms: 3500,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'funny':
      return personalizePlan(
        {
          id: makeId('cute'),
          text: 'Hehe! Funny Monkey Mode engaged — maximum mischief and tail spins!',
          emotion: 'mischievous',
          face_expression: 'playful',
          sound_effect: 'funny_reaction',
          gesture: 'baby_bounce',
          head_action: 'laugh_bounce',
          tail_action: 'playful_rotation',
          duration_ms: 3200,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'happy':
      return buildDemoActionPlan('happy', personality, preferences);
    case 'laugh':
      return buildDemoActionPlan('laugh', personality, preferences);
    case 'curious':
      return personalizePlan(
        {
          id: makeId('cute'),
          text: 'Ooh? What’s that? My ears and tail are super curious!',
          emotion: 'curious',
          face_expression: 'curious',
          sound_effect: 'bloop',
          gesture: 'open_palm',
          head_action: 'curious_tilt',
          tail_action: 'curious_curl',
          duration_ms: 2800,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'thinking':
      return buildDemoActionPlan('thinking', personality, preferences);
    case 'celebration':
      return personalizePlan(
        {
          id: makeId('cute'),
          text: 'Woohoo! Starry-eyed celebration mode — paws up and tail waving!',
          emotion: 'celebrating',
          face_expression: 'celebrating',
          sound_effect: 'celebration',
          gesture: 'celebration',
          head_action: 'excited_nod',
          tail_action: 'excited_wave',
          duration_ms: 3200,
          personality_used: personality,
        },
        personality,
        preferences
      );
    case 'greeting':
      return buildDemoActionPlan('wave_hello', personality, preferences);
    case 'listening':
      return {
        id: makeId('cute'),
        text: 'Momo is listening attentively — speak or type whenever you’re ready!',
        emotion: 'listening',
        face_expression: 'listening',
        sound_effect: 'boop',
        gesture: 'gentle_greeting',
        head_action: 'curious_tilt',
        tail_action: 'curious_curl',
        duration_ms: 3200,
        personality_used: personality,
      };
    case 'sleep':
    default:
      return {
        id: makeId('cute'),
        text: 'Cozy sleep mode — eyes closed, paws folded, tail curled snugly.',
        emotion: 'sleepy',
        face_expression: 'sleepy',
        sound_effect: 'sleep',
        gesture: 'hands_fold',
        head_action: 'sleep_droop',
        tail_action: 'sleep_curl',
        duration_ms: 3600,
        personality_used: personality,
      };
  }
}

import type { AIActionCommand } from '../types/robot';

export interface DemoActionPreset {
  id: string;
  label: string;
  command: AIActionCommand;
}

export const HANDSHAKE_SAFETY_NOTE =
  'Simulated safe animation only — physical handshaking requires validated joint torque limits, force sensing, and pinch-safety mechanisms before real-world human contact.';

/**
 * All 16 required Real-Time 3D Action Demo buttons mapped to complete synchronized
 * face + sound + arm/hand + head + voice payloads.
 */
export const DEMO_ACTION_PRESETS: DemoActionPreset[] = [
  {
    id: 'HELLO',
    label: 'HELLO',
    command: {
      action_name: 'Hello Greeting',
      response_text: 'Hello! Nice to see you! I am PocketBuddy AI!',
      emotion: 'happy',
      face_expression: 'greeting',
      sound_effect: 'greeting',
      gesture: 'greeting',
      head_action: 'happy_nod',
      mouth_animation: 'talking',
      duration_ms: 4200,
      priority: 'normal',
    },
  },
  {
    id: 'GOODBYE',
    label: 'GOODBYE',
    command: {
      action_name: 'Friendly Goodbye',
      response_text: 'See you soon! Have an awesome day!',
      emotion: 'cute',
      face_expression: 'cute',
      sound_effect: 'goodbye',
      gesture: 'goodbye',
      head_action: 'slow_tilt',
      mouth_animation: 'talking',
      duration_ms: 4000,
      priority: 'normal',
    },
  },
  {
    id: 'HAPPY',
    label: 'HAPPY',
    command: {
      action_name: 'Happy Cheer',
      response_text: 'Yay! I am feeling super happy today!',
      emotion: 'happy',
      face_expression: 'happy',
      sound_effect: 'happy',
      gesture: 'happy',
      head_action: 'happy_nod',
      mouth_animation: 'talking',
      duration_ms: 4000,
      priority: 'normal',
    },
  },
  {
    id: 'SAD',
    label: 'SAD',
    command: {
      action_name: 'Gentle Sadness',
      response_text: 'Aww... my tiny servos feel a little blue right now.',
      emotion: 'sad',
      face_expression: 'sad',
      sound_effect: 'sad',
      gesture: 'sad',
      head_action: 'shy_down',
      mouth_animation: 'talking',
      duration_ms: 4200,
      priority: 'normal',
      voice_style_override: 'calm',
    },
  },
  {
    id: 'LAUGH',
    label: 'LAUGH',
    command: {
      action_name: 'Giggle & Laugh',
      response_text: 'Hehe! Hahaha! That tickled my microcontrollers!',
      emotion: 'playful',
      face_expression: 'laughing',
      sound_effect: 'laughing',
      gesture: 'laughing',
      head_action: 'dance_bob',
      mouth_animation: 'talking',
      duration_ms: 4200,
      priority: 'normal',
      voice_style_override: 'funny',
    },
  },
  {
    id: 'THINK',
    label: 'THINK',
    command: {
      action_name: 'Deep Thinking',
      response_text: 'Hmm... running neural calculations right now!',
      emotion: 'thinking',
      face_expression: 'thinking',
      sound_effect: 'thinking',
      gesture: 'thinking',
      head_action: 'thinking_up',
      mouth_animation: 'talking',
      duration_ms: 4000,
      priority: 'normal',
    },
  },
  {
    id: 'CONFUSED',
    label: 'CONFUSED',
    command: {
      action_name: 'Curious Confusion',
      response_text: 'Wait... huh? My sensors are a little puzzled by that!',
      emotion: 'confused',
      face_expression: 'confused',
      sound_effect: 'confused',
      gesture: 'confused',
      head_action: 'tilt',
      mouth_animation: 'talking',
      duration_ms: 4000,
      priority: 'normal',
    },
  },
  {
    id: 'THUMBS-UP',
    label: 'THUMBS-UP',
    command: {
      action_name: 'Confident Thumbs-Up',
      response_text: 'You got it! Everything looks great!',
      emotion: 'confident',
      face_expression: 'excited',
      sound_effect: 'confirmation',
      gesture: 'thumbs-up',
      head_action: 'nod',
      mouth_animation: 'talking',
      duration_ms: 3800,
      priority: 'normal',
    },
  },
  {
    id: 'HANDSHAKE',
    label: 'HANDSHAKE',
    command: {
      action_name: 'Simulated Handshake',
      response_text: 'Nice to meet you! Here is a friendly simulated handshake!',
      emotion: 'happy',
      face_expression: 'greeting',
      sound_effect: 'hand-movement',
      gesture: 'handshake',
      head_action: 'nod',
      mouth_animation: 'talking',
      duration_ms: 4400,
      priority: 'normal',
      safety_note: HANDSHAKE_SAFETY_NOTE,
    },
  },
  {
    id: 'CELEBRATE',
    label: 'CELEBRATE',
    command: {
      action_name: 'Victory Celebration',
      response_text: 'Woohoo! Ta-da! Awesome job!',
      emotion: 'excited',
      face_expression: 'celebration',
      sound_effect: 'celebration',
      gesture: 'celebrate',
      head_action: 'happy_nod',
      mouth_animation: 'talking',
      duration_ms: 4600,
      priority: 'normal',
    },
  },
  {
    id: 'DANCE',
    label: 'DANCE',
    command: {
      action_name: 'Robot Boogie Dance',
      response_text: 'Beep boop! Time for my tiny servo dance!',
      emotion: 'playful',
      face_expression: 'excited',
      sound_effect: 'dance',
      gesture: 'dance',
      head_action: 'dance_bob',
      mouth_animation: 'talking',
      duration_ms: 5200,
      priority: 'normal',
      voice_style_override: 'funny',
    },
  },
  {
    id: 'SLEEP',
    label: 'SLEEP',
    command: {
      action_name: 'Sleepy Rest',
      response_text: 'Yawn... powering down for a cozy nap. Zzz...',
      emotion: 'sleepy',
      face_expression: 'sleepy',
      sound_effect: 'sleepy',
      gesture: 'idle',
      head_action: 'shy_down',
      mouth_animation: 'talking',
      duration_ms: 5000,
      priority: 'normal',
      voice_style_override: 'calm',
    },
  },
  {
    id: 'LISTEN',
    label: 'LISTEN',
    command: {
      action_name: 'Attentive Listening',
      response_text: 'I am listening closely! Go ahead.',
      emotion: 'listening',
      face_expression: 'listening',
      sound_effect: 'listening',
      gesture: 'listening',
      head_action: 'slow_tilt',
      mouth_animation: 'talking',
      duration_ms: 4200,
      priority: 'normal',
    },
  },
  {
    id: 'TALK',
    label: 'TALK',
    command: {
      action_name: 'Conversational Talk',
      response_text: 'Hi there! I am PocketBuddy AI, your tiny funny personal assistant!',
      emotion: 'helpful',
      face_expression: 'talking',
      sound_effect: 'confirmation',
      gesture: 'open-palm',
      head_action: 'happy_nod',
      mouth_animation: 'talking',
      duration_ms: 4600,
      priority: 'normal',
    },
  },
  {
    id: 'FUNNY MODE',
    label: 'FUNNY MODE',
    command: {
      action_name: 'Funny Mode Activated',
      response_text: 'Hehe! Activating maximum goofiness! Watch my silly moves!',
      emotion: 'playful',
      face_expression: 'crying-laughing',
      sound_effect: 'funny',
      gesture: 'funny-dance',
      head_action: 'dance_bob',
      mouth_animation: 'talking',
      duration_ms: 5600,
      priority: 'normal',
      voice_style_override: 'funny',
    },
  },
  {
    id: 'RESET',
    label: 'RESET',
    command: {
      action_name: 'Reset to Idle',
      response_text: 'Back to ready mode!',
      emotion: 'neutral',
      face_expression: 'happy',
      sound_effect: 'button',
      gesture: 'idle',
      head_action: 'idle',
      mouth_animation: 'smile',
      duration_ms: 1600,
      priority: 'high',
    },
  },
];

export const QUICK_CONVERSATION_PROMPTS = [
  'Hello',
  'Tell me a joke',
  'I am sad',
  'I completed my task',
  'What is 2 + 2?',
  "I don't understand",
  'Good night',
  'Thank you',
];

const JOKES = [
  'Why did the little robot go on summer vacation? Because it needed to recharge its batteries! Hehe!',
  'Why was the microcontroller always calm? Because it had great resistance! Hahaha!',
  'What is a robot’s favorite snack? Computer chips with a side of micro-bytes! Hehe!',
];

let jokeCursor = 0;

function trySolveSimpleMath(text: string): { expr: string; answer: number } | null {
  const match = text.match(/(-?\d+(?:\.\d+)?)\s*([+\-*/x×])\s*(-?\d+(?:\.\d+)?)/i);
  if (!match) return null;
  const a = Number(match[1]);
  const op = match[2].toLowerCase();
  const b = Number(match[3]);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  if (op === '+') return { expr: `${a} + ${b}`, answer: a + b };
  if (op === '-') return { expr: `${a} - ${b}`, answer: a - b };
  if (op === '*' || op === 'x' || op === '×') return { expr: `${a} × ${b}`, answer: a * b };
  if (op === '/' && b !== 0) return { expr: `${a} / ${b}`, answer: Math.round((a / b) * 1000) / 1000 };
  return null;
}

/**
 * Pure AI conversational intent and emotional reaction mapper.
 * Produces structured AIActionCommand JSON payloads driving synchronized face, voice,
 * sound effects, bilateral arm gestures, and head actions.
 */
export function mapUserMessageToAction(rawMessage: string): AIActionCommand {
  const text = rawMessage.trim();
  const lower = text.toLowerCase();

  // 1. Greeting ("Hello", "Hi", "Hey")
  if (/^(hi|hello|hey|greetings|good morning|good afternoon)\b/.test(lower)) {
    return {
      action_name: 'Friendly Greeting',
      response_text: 'Hello! Nice to see you! Ready for a great day together?',
      emotion: 'happy',
      face_expression: 'greeting',
      sound_effect: 'greeting',
      gesture: 'greeting',
      head_action: 'happy_nod',
      mouth_animation: 'talking',
      duration_ms: 4200,
      priority: 'normal',
    };
  }

  // 2. Joke / Funny request
  if (lower.includes('joke') || lower.includes('make me laugh') || lower.includes('funny')) {
    const joke = JOKES[jokeCursor % JOKES.length];
    jokeCursor += 1;
    return {
      action_name: 'Joke & Laugh Reaction',
      response_text: joke,
      emotion: 'playful',
      face_expression: 'crying-laughing',
      sound_effect: 'laughing',
      gesture: 'laughing',
      head_action: 'dance_bob',
      mouth_animation: 'talking',
      duration_ms: 5200,
      priority: 'normal',
      voice_style_override: 'funny',
    };
  }

  // 3. User feels sad -> Supportive & empathetic response (never blindly mirroring sadness)
  if (
    lower.includes('i am sad') ||
    lower.includes("i'm sad") ||
    lower.includes('feeling sad') ||
    lower.includes('feeling down') ||
    lower.includes('depressed') ||
    lower.includes('lonely')
  ) {
    return {
      action_name: 'Supportive Comfort',
      response_text:
        'Oh friend, I am right here with you. Take a deep breath — you are doing great, and things will get brighter.',
      emotion: 'supportive',
      face_expression: 'cute',
      sound_effect: 'happy',
      gesture: 'supportive',
      head_action: 'slow_tilt',
      mouth_animation: 'talking',
      duration_ms: 5400,
      priority: 'normal',
      voice_style_override: 'calm',
    };
  }

  // 4. Task completion -> Celebration!
  if (
    lower.includes('completed') ||
    lower.includes('finished') ||
    lower.includes('did it') ||
    lower.includes('passed') ||
    lower.includes('won')
  ) {
    return {
      action_name: 'Task Completed Celebration',
      response_text: 'Awesome! You did it! I am so proud of you! Yay!',
      emotion: 'excited',
      face_expression: 'celebration',
      sound_effect: 'celebration',
      gesture: 'celebrate',
      head_action: 'happy_nod',
      mouth_animation: 'talking',
      duration_ms: 4800,
      priority: 'normal',
    };
  }

  // 5. Simple math ("What is 2 + 2?") -> 2-step sequence: Thinking -> Happy Answer
  const math = trySolveSimpleMath(lower);
  if (math) {
    return {
      action_name: 'Math Calculation (Thinking)',
      response_text: 'Hmm... let me calculate that!',
      emotion: 'thinking',
      face_expression: 'thinking',
      sound_effect: 'thinking',
      gesture: 'thinking',
      head_action: 'thinking_up',
      mouth_animation: 'talking',
      duration_ms: 2200,
      priority: 'normal',
      follow_up: {
        action_name: 'Math Answer (Solved)',
        response_text: `${math.expr} equals ${math.answer}! Easy peasy!`,
        emotion: 'happy',
        face_expression: 'happy',
        sound_effect: 'confirmation',
        gesture: 'thumbs-up',
        head_action: 'happy_nod',
        mouth_animation: 'talking',
        duration_ms: 3800,
        priority: 'normal',
      },
    };
  }

  // 6. "I don't understand" -> Helpful thinking + gentle explanation
  if (
    lower.includes("don't understand") ||
    lower.includes('do not understand') ||
    lower.includes('confused') ||
    lower.includes('explain')
  ) {
    return {
      action_name: 'Helpful Explanation',
      response_text:
        'No problem at all! Let us break it down into tiny simple steps together.',
      emotion: 'helpful',
      face_expression: 'thinking',
      sound_effect: 'thinking',
      gesture: 'thinking',
      head_action: 'tilt',
      mouth_animation: 'talking',
      duration_ms: 4800,
      priority: 'normal',
    };
  }

  // 7. "Good night" -> Sleepy face + soft lullaby + relaxed arms
  if (lower.includes('good night') || lower.includes('goodnight') || lower.includes('sleep')) {
    return {
      action_name: 'Good Night Lullaby',
      response_text: 'Good night! Sweet dreams... I will rest my circuits too. Zzz...',
      emotion: 'sleepy',
      face_expression: 'sleepy',
      sound_effect: 'sleepy',
      gesture: 'idle',
      head_action: 'shy_down',
      mouth_animation: 'talking',
      duration_ms: 5200,
      priority: 'normal',
      voice_style_override: 'calm',
    };
  }

  // 8. "Thank you" -> Cute smile + gentle bow/wave
  if (lower.includes('thank you') || lower.includes('thanks') || lower.includes('appreciate')) {
    return {
      action_name: 'Grateful Smile & Bow',
      response_text: 'Aww, you are so welcome! I love helping you out!',
      emotion: 'cute',
      face_expression: 'cute',
      sound_effect: 'happy',
      gesture: 'greeting',
      head_action: 'bow',
      mouth_animation: 'talking',
      duration_ms: 4000,
      priority: 'normal',
    };
  }

  // 9. Handshake request
  if (lower.includes('handshake') || lower.includes('shake hand')) {
    return {
      action_name: 'Simulated Handshake',
      response_text: 'Pleased to meet you! Performing a safe simulated handshake!',
      emotion: 'happy',
      face_expression: 'greeting',
      sound_effect: 'hand-movement',
      gesture: 'handshake',
      head_action: 'nod',
      mouth_animation: 'talking',
      duration_ms: 4400,
      priority: 'normal',
      safety_note: HANDSHAKE_SAFETY_NOTE,
    };
  }

  // 10. Goodbye
  if (lower.includes('bye') || lower.includes('see you') || lower.includes('later')) {
    return {
      action_name: 'Friendly Goodbye',
      response_text: 'Goodbye for now! Call me anytime you need a tiny friend!',
      emotion: 'cute',
      face_expression: 'greeting',
      sound_effect: 'goodbye',
      gesture: 'goodbye',
      head_action: 'slow_tilt',
      mouth_animation: 'talking',
      duration_ms: 4200,
      priority: 'normal',
    };
  }

  // 11. Dance
  if (lower.includes('dance') || lower.includes('party') || lower.includes('music')) {
    return {
      action_name: 'Robot Dance Party',
      response_text: 'Woohoo! Turning on servo dance mode!',
      emotion: 'playful',
      face_expression: 'excited',
      sound_effect: 'dance',
      gesture: 'dance',
      head_action: 'dance_bob',
      mouth_animation: 'talking',
      duration_ms: 5200,
      priority: 'normal',
    };
  }

  // 12. Love / Cute compliment
  if (lower.includes('love') || lower.includes('cute') || lower.includes('adorable')) {
    return {
      action_name: 'Heart Eyes Blush',
      response_text: 'Aww! You are making my TFT display blush! Thank you!',
      emotion: 'love',
      face_expression: 'love',
      sound_effect: 'happy',
      gesture: 'happy',
      head_action: 'tilt',
      mouth_animation: 'talking',
      duration_ms: 4400,
      priority: 'normal',
    };
  }

  // 13. Low battery
  if (lower.includes('battery') || lower.includes('charge')) {
    return {
      action_name: 'Battery Check',
      response_text: 'My 2000 milliamp-hour battery is running low in this demo — time for USB-C snacks!',
      emotion: 'sleepy',
      face_expression: 'low-battery',
      sound_effect: 'low-battery',
      gesture: 'sad',
      head_action: 'shy_down',
      mouth_animation: 'talking',
      duration_ms: 4600,
      priority: 'normal',
    };
  }

  // 14. Error test
  if (lower.includes('error') || lower.includes('bug')) {
    return {
      action_name: 'Gentle Warning Check',
      response_text: 'Oops! I detected a tiny glitch, but do not worry — I can reset cleanly.',
      emotion: 'error',
      face_expression: 'error',
      sound_effect: 'error',
      gesture: 'confused',
      head_action: 'tilt',
      mouth_animation: 'talking',
      duration_ms: 4200,
      priority: 'normal',
    };
  }

  // 15. Smart home / lights
  if (lower.includes('light') || lower.includes('smart home') || lower.includes('fan')) {
    return {
      action_name: 'Smart Home Control',
      response_text: 'Roger that! Sending a quick MQTT command over Wi-Fi right now!',
      emotion: 'confident',
      face_expression: 'excited',
      sound_effect: 'confirmation',
      gesture: 'thumbs-up',
      head_action: 'nod',
      mouth_animation: 'talking',
      duration_ms: 4200,
      priority: 'normal',
    };
  }

  // 16. Surprise / Wow
  if (lower.includes('wow') || lower.includes('surprise') || lower.includes('amazing')) {
    return {
      action_name: 'Surprised Delight',
      response_text: 'Whoa! That is super cool!',
      emotion: 'surprised',
      face_expression: 'surprised',
      sound_effect: 'surprise',
      gesture: 'open-palm',
      head_action: 'happy_nod',
      mouth_animation: 'talking',
      duration_ms: 3800,
      priority: 'normal',
    };
  }

  // 17. Sarcastic test
  if (lower.includes('sarcastic') || lower.includes('roast') || lower.includes('sass')) {
    return {
      action_name: 'Playful Sarcasm',
      response_text: 'Oh sure, because being 150 millimeters tall is totally not already heroic enough.',
      emotion: 'sarcastic',
      face_expression: 'sarcastic',
      sound_effect: 'funny',
      gesture: 'confused',
      head_action: 'slow_tilt',
      mouth_animation: 'talking',
      duration_ms: 4600,
      priority: 'normal',
      voice_style_override: 'funny',
    };
  }

  // Default intelligent friendly companion answer
  return {
    action_name: 'Friendly AI Reply',
    response_text: `Got it! You said "${text}". I am always here to help, chat, or remind you!`,
    emotion: 'helpful',
    face_expression: 'talking',
    sound_effect: 'confirmation',
    gesture: 'open-palm',
    head_action: 'happy_nod',
    mouth_animation: 'talking',
    duration_ms: 4400,
    priority: 'normal',
  };
}

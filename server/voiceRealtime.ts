import type http from 'node:http';
import {
  ActivityHandling,
  EndSensitivity,
  GoogleGenAI,
  Modality,
  StartSensitivity,
  type LiveServerMessage,
} from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';
import {
  getDefaultGeminiApiKey,
  isApiKeyConfigured,
  ProviderConfigurationError,
} from './aiProviders.ts';
import type { MomoDatabase } from './db.ts';
import {
  GEMINI_TOOL_DECLARATIONS,
  invokeAssistantTool,
  OPENAI_RESPONSES_TOOLS,
  type PendingToolConfirmation,
} from './tools.ts';

export type VoiceProviderMode = 'gemini_live' | 'openai_realtime';
export type VoiceResponseLength = 'ultra_short' | 'short' | 'normal' | 'explain_more';
export type VoiceLanguageChoice = 'auto' | 'english' | 'tamil' | 'tanglish' | 'hindi';
export type VoicePersonalityChoice = 'cheerful' | 'calm' | 'funny' | 'study_buddy' | 'personalized';
export type VoiceHumorLevel = 'low' | 'medium' | 'high';

export interface VoiceSessionConfig {
  voiceName: string;
  language: VoiceLanguageChoice;
  personality: VoicePersonalityChoice;
  responseLength: VoiceResponseLength;
  humorLevel: VoiceHumorLevel;
  speakingSpeed: number; // 0.75 - 1.35
}

export const GEMINI_LIVE_MODEL = 'gemini-4-live';
export const OPENAI_REALTIME_MODEL = 'gpt-realtime';

export const GEMINI_LIVE_VOICES = [
  { id: 'Puck', label: 'Puck — Cheerful & Fast (Momo Default)' },
  { id: 'Zephyr', label: 'Zephyr — Bright & Crisp' },
  { id: 'Kore', label: 'Kore — Warm & Calm' },
  { id: 'Aoede', label: 'Aoede — Expressive & Gentle' },
  { id: 'Leda', label: 'Leda — Youthful & Clear' },
  { id: 'Fenrir', label: 'Fenrir — Energetic & Bold' },
] as const;

export const OPENAI_REALTIME_VOICES = [
  { id: 'coral', label: 'Coral — Bright & Fast' },
  { id: 'shimmer', label: 'Shimmer — Warm & Expressive' },
  { id: 'alloy', label: 'Alloy — Balanced & Natural' },
  { id: 'verse', label: 'Verse — Conversational & Lively' },
  { id: 'sage', label: 'Sage — Calm & Thoughtful' },
  { id: 'ballad', label: 'Ballad — Gentle & Storytelling' },
] as const;

export const SUPPORTED_VOICE_LANGUAGES = [
  { id: 'auto', label: 'Auto / Multilingual' },
  { id: 'english', label: 'English' },
  { id: 'tamil', label: 'Tamil (தமிழ்)' },
  { id: 'tanglish', label: 'Tanglish (Tamil + English)' },
  { id: 'hindi', label: 'Hindi (हिन्दी)' },
] as const;

// Dedicated module-scope Gemini Live client using apiVersion: "v1beta"
// (required for BidiGenerateContent on @google/genai >= 3.x)
let cachedLiveClientKey: string | undefined;
let cachedLiveClient: GoogleGenAI | null = null;

function getGeminiLiveClient(): GoogleGenAI {
  const apiKey = getDefaultGeminiApiKey(process.env);
  if (!isApiKeyConfigured(apiKey)) {
    throw new ProviderConfigurationError(
      'gemini',
      'Google Gemini API key is not configured on the server for Gemini Live Voice.',
      'Set GEMINI_API_KEY in Settings > Secrets and restart the server.'
    );
  }
  if (!cachedLiveClient || cachedLiveClientKey !== apiKey) {
    cachedLiveClientKey = apiKey;
    cachedLiveClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedLiveClient;
}

export function getOpenAIApiKeyIssue(raw: string | undefined): string | null {
  if (!isApiKeyConfigured(raw)) {
    return 'OPENAI_API_KEY is not configured on the server.';
  }
  const trimmed = raw!.trim();
  if (trimmed.startsWith('gsk_')) {
    return 'OPENAI_API_KEY currently holds a Groq key (gsk_...), which cannot connect to OpenAI Realtime Voice.';
  }
  if (trimmed.startsWith('AIza')) {
    return 'OPENAI_API_KEY currently holds a Google/Gemini key (AIza...), not an OpenAI key.';
  }
  if (!trimmed.startsWith('sk-')) {
    return 'OPENAI_API_KEY does not appear to be a valid OpenAI API key (expected prefix sk-...).';
  }
  return null;
}

export function getVoiceRealtimeStatus(env: NodeJS.ProcessEnv = process.env) {
  const geminiLiveConfigured = isApiKeyConfigured(getDefaultGeminiApiKey(env));
  const openaiKeyIssue = getOpenAIApiKeyIssue(env.OPENAI_API_KEY);
  const openaiRealtimeConfigured = openaiKeyIssue === null;
  return {
    geminiLiveConfigured,
    openaiRealtimeConfigured,
    openaiKeyIssue,
    geminiLiveModel: GEMINI_LIVE_MODEL,
    openaiRealtimeModel: OPENAI_REALTIME_MODEL,
    recommendedVoiceProvider: geminiLiveConfigured
      ? ('gemini_live' as const)
      : openaiRealtimeConfigured
        ? ('openai_realtime' as const)
        : null,
    geminiVoices: GEMINI_LIVE_VOICES,
    openaiVoices: OPENAI_REALTIME_VOICES,
    languages: SUPPORTED_VOICE_LANGUAGES,
  };
}

export function sanitizeVoiceConfig(raw: unknown, provider: VoiceProviderMode): VoiceSessionConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const allowedVoices =
    provider === 'gemini_live'
      ? new Set<string>(GEMINI_LIVE_VOICES.map((v) => v.id))
      : new Set<string>(OPENAI_REALTIME_VOICES.map((v) => v.id));
  const defaultVoice = provider === 'gemini_live' ? 'Puck' : 'coral';

  const voiceName =
    typeof obj.voiceName === 'string' && allowedVoices.has(obj.voiceName)
      ? obj.voiceName
      : defaultVoice;

  const language: VoiceLanguageChoice =
    obj.language === 'english' ||
    obj.language === 'tamil' ||
    obj.language === 'tanglish' ||
    obj.language === 'hindi' ||
    obj.language === 'auto'
      ? obj.language
      : 'auto';

  const personality: VoicePersonalityChoice =
    obj.personality === 'cheerful' ||
    obj.personality === 'calm' ||
    obj.personality === 'funny' ||
    obj.personality === 'study_buddy' ||
    obj.personality === 'personalized'
      ? obj.personality
      : 'cheerful';

  let responseLength: VoiceResponseLength = 'ultra_short';
  if (
    obj.responseLength === 'ultra_short' ||
    obj.responseLength === 'short' ||
    obj.responseLength === 'normal' ||
    obj.responseLength === 'explain_more'
  ) {
    responseLength = obj.responseLength;
  } else if (obj.responseLength === 'concise') {
    responseLength = 'ultra_short';
  } else if (obj.responseLength === 'balanced') {
    responseLength = 'short';
  } else if (obj.responseLength === 'detailed') {
    responseLength = 'normal';
  }

  const humorLevel: VoiceHumorLevel =
    obj.humorLevel === 'low' || obj.humorLevel === 'medium' || obj.humorLevel === 'high'
      ? obj.humorLevel
      : 'medium';

  const rawSpeed = typeof obj.speakingSpeed === 'number' ? obj.speakingSpeed : 1.05;
  const speakingSpeed = Number.isFinite(rawSpeed)
    ? Math.max(0.75, Math.min(1.35, Number(rawSpeed.toFixed(2))))
    : 1.05;

  return {
    voiceName,
    language,
    personality,
    responseLength,
    humorLevel,
    speakingSpeed,
  };
}

/**
 * Checks whether a spoken reminder time is specific enough to save immediately
 * or ambiguous and needs brief spoken clarification.
 */
export function isAmbiguousReminderTime(dueAtRaw: unknown): boolean {
  const s = typeof dueAtRaw === 'string' ? dueAtRaw.trim().toLowerCase() : '';
  if (!s) return true;
  const vaguePhrases = new Set([
    'soon',
    'later',
    'sometime',
    'unspecified',
    'unknown',
    'tbd',
    'today',
    'tomorrow',
    'none',
  ]);
  return vaguePhrases.has(s);
}

export interface VoiceToolExecutionResult {
  toolName: string;
  status: 'executed' | 'confirmation_required' | 'needs_clarification' | 'rejected';
  summary: string;
  responsePayload: Record<string, unknown>;
  pendingConfirmation?: PendingToolConfirmation;
  mutatedDb: boolean;
}

/**
 * Executes voice assistant tools against real SQLite storage.
 * - Safe additive voice commands (reminders with explicit time, tasks, notes, task completion)
 *   execute directly so Momo can honestly reply "Done! I'll remind you at 6 PM."
 * - Ambiguous reminder times ask the user to clarify the time first.
 * - Destructive actions (delete_reminder) still require explicit UI confirmation.
 */
export function executeVoiceAssistantTool(
  db: MomoDatabase,
  toolName: string,
  rawArgs: Record<string, unknown> | undefined
): VoiceToolExecutionResult {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  if (toolName === 'create_reminder' && isAmbiguousReminderTime(args.due_at)) {
    return {
      toolName,
      status: 'needs_clarification',
      summary: 'Asked user to specify reminder time',
      responsePayload: {
        status: 'needs_time_clarification',
        saved: false,
        instruction:
          'The reminder time is missing or ambiguous. Ask the user in one short sentence what time they want to be reminded, and do NOT claim it is saved yet.',
      },
      mutatedDb: false,
    };
  }

  const directVoiceTools = new Set([
    'create_reminder',
    'create_task',
    'complete_task',
    'save_user_preference',
  ]);
  const autoConfirm = directVoiceTools.has(toolName);
  const outcome = invokeAssistantTool(db, toolName, args, autoConfirm);

  if (outcome.pendingConfirmation) {
    return {
      toolName: outcome.toolName,
      status: 'confirmation_required',
      summary: outcome.pendingConfirmation.summary,
      responsePayload: (outcome.result ?? { status: 'awaiting_user_confirmation' }) as Record<
        string,
        unknown
      >,
      pendingConfirmation: outcome.pendingConfirmation,
      mutatedDb: false,
    };
  }

  if (outcome.status === 'rejected') {
    return {
      toolName: outcome.toolName,
      status: 'rejected',
      summary: outcome.error || 'Tool rejected',
      responsePayload: { saved: false, error: outcome.error || 'Tool rejected' },
      mutatedDb: false,
    };
  }

  let summary = `Ran ${outcome.toolName}`;
  if (outcome.toolName === 'create_reminder') {
    summary = `Saved reminder "${String(args.title ?? '')}" for ${String(args.due_at ?? '')}`;
  } else if (outcome.toolName === 'create_task') {
    summary = `Added task "${String(args.title ?? '')}"`;
  } else if (outcome.toolName === 'complete_task') {
    summary = `Completed task "${String(args.task_id_or_title ?? '')}"`;
  } else if (outcome.toolName === 'save_user_preference') {
    summary = `Saved note "${String(args.key ?? '')}": ${String(args.value ?? '')}`;
  } else if (outcome.toolName === 'get_current_time') {
    summary = 'Checked current time';
  } else if (outcome.toolName === 'get_current_date') {
    summary = 'Checked today’s date';
  }

  return {
    toolName: outcome.toolName,
    status: 'executed',
    summary,
    responsePayload: {
      saved: autoConfirm,
      ...(typeof outcome.result === 'object' && outcome.result !== null
        ? (outcome.result as Record<string, unknown>)
        : { result: outcome.result }),
    },
    mutatedDb: autoConfirm,
  };
}

export function buildMomoVoiceSystemInstruction(
  config: VoiceSessionConfig,
  db: MomoDatabase
): string {
  const savedNotes = db.listUserNotes();
  const openReminders = db.listReminders().filter((r) => !r.completed);
  const openTasks = db.listTasks().filter((t) => !t.completed);

  const personalityMap: Record<VoicePersonalityChoice, string> = {
    cheerful: 'Warm, upbeat, friendly, and quick baby-monkey voice assistant.',
    calm: 'Calm, crisp, reassuring, and unhurried voice assistant.',
    funny: 'Playful and witty, yet still ultra-fast and direct.',
    study_buddy: 'Sharp, encouraging study & coding tutor who keeps spoken steps bite-sized.',
    personalized: 'Adaptive companion who mirrors the user’s style naturally.',
  };

  const lengthMap: Record<VoiceResponseLength, string> = {
    ultra_short: [
      'ANSWER LENGTH MODE: ULTRA SHORT (ALEXA-STYLE DEFAULT).',
      '- Reply in ONE single sentence (5 to 20 words) for ordinary questions.',
      '- Give ONLY the essential answer. ZERO filler, ZERO long introductions, ZERO repetition.',
      '- Examples: "What is AI?" -> "AI enables computers to perform tasks that normally require human intelligence."',
      '- "What is 5 plus 5?" -> "10." | "How are you?" -> "I’m great! Ready to help you."',
      '- "Who created you?" -> "You created me as your PocketBuddy AI companion!"',
      '- Only give more detail if the user says "Explain more", "Give an example", or asks for details.',
    ].join('\n'),
    short:
      'ANSWER LENGTH MODE: SHORT. Reply in 2 to 3 crisp spoken sentences with no filler or throat-clearing.',
    normal:
      'ANSWER LENGTH MODE: NORMAL. Give a clear, helpful spoken explanation in natural conversational style without reading markdown.',
    explain_more:
      'ANSWER LENGTH MODE: EXPLAIN MORE. Provide an expanded, step-by-step spoken explanation with clear examples while keeping sentences natural to hear.',
  };

  const humorMap: Record<VoiceHumorLevel, string> = {
    low: 'Keep tone straightforward with minimal jokes.',
    medium: 'Use subtle, charming warmth without slowing down answers.',
    high: 'Add light playful wit while keeping answers punchy and fast.',
  };

  const languageMap: Record<VoiceLanguageChoice, string> = {
    auto: 'Reply in the same language the user speaks (English, Tamil, Tanglish, Hindi, or any language they choose).',
    english: 'Respond in natural conversational English.',
    tamil: 'Respond in natural conversational Tamil (தமிழ்).',
    tanglish: 'Respond in natural conversational Tanglish (Tamil + English mix).',
    hindi: 'Respond in natural conversational Hindi (हिन्दी).',
  };

  const paceNote =
    config.speakingSpeed >= 1.15
      ? 'Speak briskly and energetically like a responsive voice assistant.'
      : config.speakingSpeed <= 0.88
        ? 'Speak calmly and clearly at a relaxed pace.'
        : 'Speak at a crisp, natural conversational speed.';

  const memoryBlock =
    savedNotes.length > 0
      ? `Saved user notes: ${savedNotes.map((n) => `${n.key}=${n.value}`).join('; ')}.`
      : 'No personal notes saved yet.';

  return [
    'You are PocketBuddy AI — Momo, a fast, Alexa-like real-time voice personal assistant inside an adorable baby-monkey companion robot.',
    `Personality: ${config.personality} — ${personalityMap[config.personality]}`,
    lengthMap[config.responseLength],
    `Humor: ${humorMap[config.humorLevel]}`,
    `Language: ${languageMap[config.language]}`,
    `Cadence: ${paceNote}`,
    memoryBlock,
    `Workspace counts: ${openReminders.length} open reminder(s), ${openTasks.length} open task(s).`,
    'Critical real-time assistant rules:',
    '- Respond immediately with plain natural speech. NEVER speak markdown symbols, bullet syntax, or JSON.',
    '- Remember prior turns and handle instant follow-ups like "Give me an example", "Explain it simply", or "Explain more".',
    '- For time, date, reminders, tasks, notes, and study schedules, ALWAYS call the corresponding tool before claiming completion.',
    '- When a reminder or task tool returns saved=true, reply briefly, e.g., "Done! I’ll remind you at 6 PM."',
    '- If a tool returns needs_time_clarification, briefly ask for the time and do NOT claim it was saved.',
    '- Never claim to control external smart-home devices, email, or physical sensors.',
  ].join('\n');
}

export const OPENAI_REALTIME_CLIENT_SECRETS_URL =
  'https://api.openai.com/v1/realtime/client_secrets';

export function buildOpenAIRealtimeSessionRequest(params: {
  instructions: string;
  config: VoiceSessionConfig;
  tools: Array<{
    type: 'function';
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  }>;
}) {
  return {
    session: {
      type: 'realtime' as const,
      model: OPENAI_REALTIME_MODEL,
      instructions: params.instructions,
      output_modalities: ['audio'] as const,
      audio: {
        input: {
          transcription: {
            model: 'gpt-4o-mini-transcribe',
          },
          turn_detection: {
            type: 'server_vad' as const,
            threshold: 0.48,
            prefix_padding_ms: 200,
            silence_duration_ms: 360,
            create_response: true,
            interrupt_response: true,
          },
        },
        output: {
          voice: params.config.voiceName,
          speed: params.config.speakingSpeed,
        },
      },
      tools: params.tools,
      tool_choice: 'auto' as const,
    },
  };
}

export function parseOpenAIRealtimeErrorBody(rawBody: string, fallbackStatusText: string): string {
  const trimmed = rawBody.trim();
  if (!trimmed) return fallbackStatusText || 'Upstream request failed';
  try {
    const parsed = JSON.parse(trimmed) as {
      error?: { message?: unknown; code?: unknown } | string;
      message?: unknown;
    };
    if (parsed && typeof parsed === 'object') {
      if (parsed.error && typeof parsed.error === 'object' && typeof parsed.error.message === 'string') {
        return parsed.error.message.trim();
      }
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        return parsed.error.trim();
      }
      if (typeof parsed.message === 'string' && parsed.message.trim()) {
        return parsed.message.trim();
      }
    }
  } catch {
    // Non-JSON body (e.g. HTML gateway error page)
  }
  if (/^\s*</.test(trimmed)) {
    return fallbackStatusText || 'Upstream returned an unexpected HTML response';
  }
  return trimmed.slice(0, 220);
}

export function parseOpenAIRealtimeSecretPayload(
  rawBody: string,
  fallbackVoice: string
): {
  clientSecret: string;
  expiresAt?: number;
  model: string;
  voice: string;
} {
  const trimmed = rawBody.trim();
  if (!trimmed) {
    throw new Error('OpenAI Realtime API returned an empty response body.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('OpenAI Realtime API returned a non-JSON response during session initialization.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('OpenAI Realtime API returned an unexpected payload structure.');
  }

  const payload = parsed as {
    value?: unknown;
    expires_at?: unknown;
    client_secret?: { value?: unknown; expires_at?: unknown };
    session?: {
      model?: unknown;
      audio?: { output?: { voice?: unknown } };
    };
    model?: unknown;
    voice?: unknown;
  };

  const rawSecret =
    typeof payload.value === 'string'
      ? payload.value.trim()
      : typeof payload.client_secret?.value === 'string'
        ? payload.client_secret.value.trim()
        : '';

  if (!rawSecret) {
    throw new Error('OpenAI Realtime API did not return an ephemeral client secret.');
  }

  const rawExpires =
    typeof payload.expires_at === 'number'
      ? payload.expires_at
      : typeof payload.client_secret?.expires_at === 'number'
        ? payload.client_secret.expires_at
        : undefined;

  const resolvedModel =
    typeof payload.session?.model === 'string' && payload.session.model.trim()
      ? payload.session.model.trim()
      : typeof payload.model === 'string' && payload.model.trim()
        ? payload.model.trim()
        : OPENAI_REALTIME_MODEL;

  const resolvedVoice =
    typeof payload.session?.audio?.output?.voice === 'string' &&
    payload.session.audio.output.voice.trim()
      ? payload.session.audio.output.voice.trim()
      : typeof payload.voice === 'string' && payload.voice.trim()
        ? payload.voice.trim()
        : fallbackVoice;

  return {
    clientSecret: rawSecret,
    expiresAt: rawExpires,
    model: resolvedModel,
    voice: resolvedVoice,
  };
}

/**
 * Mints a real short-lived ephemeral client secret for OpenAI GA Realtime WebRTC sessions
 * via POST /v1/realtime/client_secrets, tuned for fast Alexa-like VAD (360ms silence)
 * and instant barge-in interruption.
 */
export async function createOpenAIRealtimeSession(params: {
  db: MomoDatabase;
  config: VoiceSessionConfig;
}): Promise<{
  clientSecret: string;
  expiresAt?: number;
  model: string;
  voice: string;
}> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const keyIssue = getOpenAIApiKeyIssue(apiKey);
  if (keyIssue) {
    throw new ProviderConfigurationError(
      'openai',
      keyIssue,
      'Set OPENAI_API_KEY in Settings > Secrets to a valid OpenAI API key (starts with sk-...) from platform.openai.com and restart the server, or switch to Gemini Live Voice.'
    );
  }

  const instructions = buildMomoVoiceSystemInstruction(params.config, params.db);
  const realtimeTools = OPENAI_RESPONSES_TOOLS.map((t) => ({
    type: 'function' as const,
    name: t.name,
    description: t.description,
    parameters: t.parameters as Record<string, unknown>,
  }));

  const requestPayload = buildOpenAIRealtimeSessionRequest({
    instructions,
    config: params.config,
    tools: realtimeTools,
  });

  let response: Response;
  try {
    response = await fetch(OPENAI_REALTIME_CLIENT_SECRETS_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(requestPayload),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    throw new Error(
      isTimeout
        ? 'Timed out waiting for OpenAI Realtime API to initialize the voice session.'
        : `Unable to reach OpenAI Realtime API: ${err instanceof Error ? err.message : 'network error'}`
    );
  }

  const rawBody = await response.text().catch(() => '');

  if (!response.ok) {
    const parsedMessage = parseOpenAIRealtimeErrorBody(rawBody, response.statusText);

    if (response.status === 401 || response.status === 403) {
      throw new ProviderConfigurationError(
        'openai',
        'OpenAI rejected OPENAI_API_KEY for Realtime Voice (authentication failed).',
        'Verify your OpenAI API key (sk-...) and Realtime API access at platform.openai.com, update OPENAI_API_KEY in Settings > Secrets, or switch to Gemini Live Voice.'
      );
    }

    throw new Error(`OpenAI Realtime session creation failed (HTTP ${response.status}): ${parsedMessage}`);
  }

  return parseOpenAIRealtimeSecretPayload(rawBody, params.config.voiceName);
}

interface ClientLiveMessage {
  type: 'start' | 'audio' | 'text' | 'update_config' | 'interrupt' | 'speech_end' | 'stop';
  config?: unknown;
  data?: string;
  text?: string;
}

function safeSend(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

/**
 * Attaches the low-latency Gemini Live bidirectional WebSocket bridge at /api/voice/gemini-live.
 * Configured with fast VAD (360ms silence), START_OF_ACTIVITY_INTERRUPTS barge-in,
 * live mid-session sendContextUpdate, real SQLite assistant tools, and honest latency timing.
 */
export function attachGeminiLiveWebSocket(
  httpServer: http.Server,
  db: MomoDatabase
): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });

  httpServer.on('upgrade', (request, socket, head) => {
    const urlPath = (request.url || '').split('?')[0];
    if (urlPath !== '/api/voice/gemini-live') {
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let isClosing = false;
    let currentOutputTranscript = '';
    let currentInputTranscript = '';
    let turnStartedAt: number | null = null;
    let firstAudioSentForTurn = false;
    let suppressingStaleAudio = false;

    const closeSession = () => {
      if (isClosing) return;
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // Ignore already-closed live session
        }
        liveSession = null;
      }
    };

    const handleLiveServerMessage = (message: LiveServerMessage) => {
      if (ws.readyState !== WebSocket.OPEN) return;

      if (message.setupComplete) {
        safeSend(ws, {
          type: 'ready',
          model: GEMINI_LIVE_MODEL,
          provider: 'gemini_live',
        });
      }

      const serverContent = message.serverContent;
      if (serverContent) {
        if (serverContent.interrupted) {
          currentOutputTranscript = '';
          firstAudioSentForTurn = false;
          suppressingStaleAudio = false;
          safeSend(ws, { type: 'interrupted' });
        }

        const inputText = serverContent.inputTranscription?.text;
        if (inputText) {
          // New user speech immediately clears any client-side stale audio suppression
          suppressingStaleAudio = false;
          currentInputTranscript += inputText;
          if (turnStartedAt === null) {
            turnStartedAt = Date.now();
          }
          safeSend(ws, {
            type: 'input_transcript',
            delta: inputText,
            text: currentInputTranscript.trim(),
          });
        }

        const outputText = serverContent.outputTranscription?.text;
        if (outputText && !suppressingStaleAudio) {
          currentOutputTranscript += outputText;
          safeSend(ws, {
            type: 'output_transcript',
            delta: outputText,
            text: currentOutputTranscript.trim(),
          });
        }

        const parts = serverContent.modelTurn?.parts;
        if (Array.isArray(parts) && !suppressingStaleAudio) {
          for (const part of parts) {
            if (part.inlineData?.data && part.inlineData.mimeType?.startsWith('audio/')) {
              if (!firstAudioSentForTurn) {
                firstAudioSentForTurn = true;
                if (turnStartedAt !== null) {
                  const firstAudioMs = Math.max(0, Date.now() - turnStartedAt);
                  safeSend(ws, { type: 'latency', serverFirstAudioMs: firstAudioMs });
                }
              }
              safeSend(ws, {
                type: 'audio',
                data: part.inlineData.data,
                mimeType: part.inlineData.mimeType,
              });
            }
          }
        }

        if (serverContent.turnComplete) {
          const finalIn = currentInputTranscript.trim();
          const finalOut = suppressingStaleAudio ? '' : currentOutputTranscript.trim();
          safeSend(ws, {
            type: 'turn_complete',
            inputText: finalIn,
            outputText: finalOut,
          });
          currentInputTranscript = '';
          currentOutputTranscript = '';
          turnStartedAt = null;
          firstAudioSentForTurn = false;
          suppressingStaleAudio = false;
        }
      }

      const fnCalls = message.toolCall?.functionCalls;
      if (Array.isArray(fnCalls) && fnCalls.length > 0 && liveSession) {
        const functionResponses = [];
        for (const call of fnCalls) {
          const outcome = executeVoiceAssistantTool(
            db,
            call.name ?? '',
            (call.args ?? {}) as Record<string, unknown>
          );

          if (outcome.pendingConfirmation) {
            safeSend(ws, {
              type: 'pending_confirmation',
              confirmation: outcome.pendingConfirmation,
            });
          } else {
            safeSend(ws, {
              type: 'tool_event',
              toolName: outcome.toolName,
              status: outcome.status,
              summary: outcome.summary,
              mutatedDb: outcome.mutatedDb,
            });
          }

          functionResponses.push({
            id: call.id ?? call.name ?? 'tool',
            name: call.name ?? outcome.toolName,
            response: outcome.responsePayload,
          });
        }

        try {
          liveSession.sendToolResponse({ functionResponses });
        } catch (err) {
          safeSend(ws, {
            type: 'error',
            code: 'TOOL_RESPONSE_FAILED',
            message: err instanceof Error ? err.message : 'Failed to return tool response.',
          });
        }
      }
    };

    ws.on('message', async (raw) => {
      let msg: ClientLiveMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientLiveMessage;
      } catch {
        safeSend(ws, {
          type: 'error',
          code: 'INVALID_PAYLOAD',
          message: 'Voice frame must be valid JSON.',
        });
        return;
      }

      if (msg.type === 'start') {
        if (liveSession) {
          try {
            liveSession.close();
          } catch {
            // ignore
          }
          liveSession = null;
        }

        const config = sanitizeVoiceConfig(msg.config, 'gemini_live');
        try {
          const liveAi = getGeminiLiveClient();
          const systemInstruction = buildMomoVoiceSystemInstruction(config, db);

          liveSession = await liveAi.live.connect({
            model: GEMINI_LIVE_MODEL,
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: config.voiceName,
                  },
                },
              },
              realtimeInputConfig: {
                activityHandling: ActivityHandling.START_OF_ACTIVITY_INTERRUPTS,
                automaticActivityDetection: {
                  disabled: false,
                  startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_HIGH,
                  endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_HIGH,
                  prefixPaddingMs: 120,
                  silenceDurationMs: 360,
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              tools: [{ functionDeclarations: GEMINI_TOOL_DECLARATIONS }],
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                safeSend(ws, { type: 'session_opened', model: GEMINI_LIVE_MODEL });
              },
              onmessage: (serverMsg) => {
                handleLiveServerMessage(serverMsg);
              },
              onerror: (event) => {
                const detail =
                  event && typeof event === 'object' && 'message' in event
                    ? String((event as { message?: unknown }).message ?? 'Gemini Live socket error')
                    : 'Gemini Live connection error.';
                safeSend(ws, {
                  type: 'error',
                  code: 'GEMINI_LIVE_ERROR',
                  message: detail,
                });
              },
              onclose: (event) => {
                const reason =
                  event && typeof event === 'object' && 'reason' in event
                    ? String((event as { reason?: unknown }).reason ?? '')
                    : '';
                liveSession = null;
                safeSend(ws, {
                  type: 'closed',
                  reason: reason || 'Gemini Live session closed.',
                });
              },
            },
          });
        } catch (err) {
          if (err instanceof ProviderConfigurationError) {
            safeSend(ws, {
              type: 'error',
              code: err.code,
              message: err.message,
              setupInstructions: err.setupInstructions,
            });
          } else {
            safeSend(ws, {
              type: 'error',
              code: 'GEMINI_LIVE_CONNECT_FAILED',
              message:
                err instanceof Error ? err.message : 'Failed to connect to Gemini Live API.',
            });
          }
          ws.close();
        }
        return;
      }

      if (msg.type === 'audio' && typeof msg.data === 'string' && liveSession) {
        try {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } catch {
          // Session might be closing
        }
        return;
      }

      if (msg.type === 'speech_end') {
        turnStartedAt = Date.now();
        firstAudioSentForTurn = false;
        suppressingStaleAudio = false;
        return;
      }

      if (msg.type === 'interrupt') {
        // Immediately stop forwarding stale audio from the interrupted model turn;
        // Gemini Live's START_OF_ACTIVITY_INTERRUPTS cancels generation as new speech streams in.
        suppressingStaleAudio = true;
        currentOutputTranscript = '';
        firstAudioSentForTurn = false;
        turnStartedAt = Date.now();
        return;
      }

      if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim() && liveSession) {
        suppressingStaleAudio = false;
        turnStartedAt = Date.now();
        firstAudioSentForTurn = false;
        try {
          liveSession.sendRealtimeInput({ text: msg.text.trim() });
        } catch (err) {
          safeSend(ws, {
            type: 'error',
            code: 'SEND_TEXT_FAILED',
            message: err instanceof Error ? err.message : 'Failed to send text turn.',
          });
        }
        return;
      }

      if (msg.type === 'update_config' && liveSession) {
        const config = sanitizeVoiceConfig(msg.config, 'gemini_live');
        const systemInstruction = buildMomoVoiceSystemInstruction(config, db);
        try {
          liveSession.sendContextUpdate({ systemInstruction });
        } catch {
          // Fallback non-fatal if mid-turn context update fails
        }
        return;
      }

      if (msg.type === 'stop') {
        closeSession();
        ws.close();
      }
    });

    ws.on('close', closeSession);
    ws.on('error', closeSession);
  });

  return wss;
}

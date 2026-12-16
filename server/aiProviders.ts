import { GoogleGenAI, type Content, type Part } from '@google/genai';
import OpenAI from 'openai';
import {
  ALLOWED_EMOTIONS,
  ALLOWED_GESTURES,
  ALLOWED_HEAD_ACTIONS,
  ALLOWED_SOUNDS,
  ALLOWED_TAIL_ACTIONS,
  sanitizeActionPlan,
  type ValidatedActionPlan,
} from './actionPlanner.ts';
import type { AssistantSettingsRecord, MomoDatabase } from './db.ts';
import {
  GEMINI_TOOL_DECLARATIONS,
  invokeAssistantTool,
  OPENAI_RESPONSES_TOOLS,
  type PendingToolConfirmation,
} from './tools.ts';

export type AIProviderChoice = 'auto' | 'gemini' | 'openai';
export type ResolvedAIProvider = 'gemini' | 'openai';

export const AVAILABLE_GEMINI_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Fast & Capable)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Ultra Low Latency)' },
] as const;

export const AVAILABLE_OPENAI_MODELS = [
  { id: 'gpt-4.1-mini', label: 'GPT-4.1 Mini (Responses API Default)' },
  { id: 'gpt-4o-mini', label: 'GPT-4o Mini (Responses API Fast)' },
  { id: 'gpt-4.1', label: 'GPT-4.1 (Responses API Flagship)' },
] as const;

export interface ProviderStatusSnapshot {
  geminiConfigured: boolean;
  openaiConfigured: boolean;
  recommendedProvider: ResolvedAIProvider | null;
  availableGeminiModels: typeof AVAILABLE_GEMINI_MODELS;
  availableOpenAIModels: typeof AVAILABLE_OPENAI_MODELS;
}

export interface ToolEventLog {
  toolName: string;
  status: 'executed' | 'confirmation_required' | 'rejected';
  summary: string;
}

export interface AIChatResult {
  provider: ResolvedAIProvider;
  model: string;
  replyText: string;
  plan: ValidatedActionPlan;
  toolEvents: ToolEventLog[];
  pendingConfirmations: PendingToolConfirmation[];
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  };
}

export class ProviderConfigurationError extends Error {
  public readonly statusCode = 503;
  public readonly code = 'API_KEY_NOT_CONFIGURED';
  public readonly provider: AIProviderChoice;
  public readonly setupInstructions: string;

  constructor(provider: AIProviderChoice, message: string, setupInstructions: string) {
    super(message);
    this.name = 'ProviderConfigurationError';
    this.provider = provider;
    this.setupInstructions = setupInstructions;
  }
}

export class UpstreamAIError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly provider: ResolvedAIProvider;
  public readonly retryable: boolean;
  public readonly setupInstructions?: string;
  public readonly model?: string;

  constructor(params: {
    statusCode: number;
    code: string;
    provider: ResolvedAIProvider;
    message: string;
    retryable: boolean;
    setupInstructions?: string;
    model?: string;
  }) {
    super(params.message);
    this.name = 'UpstreamAIError';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.provider = params.provider;
    this.retryable = params.retryable;
    this.setupInstructions = params.setupInstructions;
    this.model = params.model;
  }
}

interface ParsedUpstreamFields {
  numericStatus?: number;
  statusText?: string;
  cleanMessage: string;
}

function extractUpstreamErrorFields(err: unknown): ParsedUpstreamFields {
  const errObj = err && typeof err === 'object' ? (err as Record<string, unknown>) : null;
  const rawMessage =
    err instanceof Error ? err.message : typeof err === 'string' ? err : String(err ?? '');

  let numericStatus =
    typeof errObj?.status === 'number'
      ? errObj.status
      : typeof errObj?.statusCode === 'number'
        ? errObj.statusCode
        : undefined;
  let statusText = typeof errObj?.statusText === 'string' ? errObj.statusText : undefined;
  let cleanMessage = rawMessage.trim();

  // Many @google/genai errors stringify a JSON payload like:
  // {"error":{"code":503,"message":"This model is currently experiencing high demand...","status":"UNAVAILABLE"}}
  const firstBrace = rawMessage.indexOf('{');
  const lastBrace = rawMessage.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const jsonCandidate = rawMessage.slice(firstBrace, lastBrace + 1);
    try {
      const parsed = JSON.parse(jsonCandidate) as {
        error?: { code?: unknown; message?: unknown; status?: unknown };
        code?: unknown;
        message?: unknown;
        status?: unknown;
      };
      const inner = parsed.error ?? parsed;
      if (typeof inner.code === 'number') {
        numericStatus = inner.code;
      }
      if (typeof inner.status === 'string' && inner.status.trim()) {
        statusText = inner.status.trim();
      }
      if (typeof inner.message === 'string' && inner.message.trim()) {
        cleanMessage = inner.message.trim();
      }
    } catch {
      // Non-JSON braces; fall back to rawMessage cleanup below
    }
  }

  return {
    numericStatus,
    statusText,
    cleanMessage: cleanMessage || 'Upstream AI provider request failed.',
  };
}

export function parseUpstreamAIError(
  err: unknown,
  provider: ResolvedAIProvider,
  model?: string
): UpstreamAIError {
  if (err instanceof UpstreamAIError) {
    return err;
  }

  const providerLabel = provider === 'gemini' ? 'Google Gemini' : 'OpenAI';
  const { numericStatus, statusText, cleanMessage } = extractUpstreamErrorFields(err);
  const combined = `${numericStatus ?? ''} ${statusText ?? ''} ${cleanMessage}`.toLowerCase();

  if (
    numericStatus === 503 ||
    statusText === 'UNAVAILABLE' ||
    combined.includes('high demand') ||
    combined.includes('overloaded') ||
    combined.includes('temporarily unavailable')
  ) {
    return new UpstreamAIError({
      statusCode: 503,
      code: provider === 'gemini' ? 'GEMINI_HIGH_DEMAND' : 'OPENAI_TEMP_UNAVAILABLE',
      provider,
      model,
      retryable: true,
      message: `${providerLabel}${model ? ` (${model})` : ''} is currently experiencing high demand (503 UNAVAILABLE). Spikes in demand are usually temporary.`,
      setupInstructions:
        provider === 'gemini'
          ? 'Tap Retry in a few seconds, select "Gemini 3.5 Flash-Lite" in Settings, or switch to "Auto Select" / "OpenAI" if configured.'
          : 'Tap Retry in a few seconds, or switch to "Auto Select" / "Gemini" in Settings.',
    });
  }

  if (
    numericStatus === 429 ||
    statusText === 'RESOURCE_EXHAUSTED' ||
    combined.includes('resource_exhausted') ||
    combined.includes('rate limit') ||
    combined.includes('quota')
  ) {
    return new UpstreamAIError({
      statusCode: 429,
      code: provider === 'gemini' ? 'GEMINI_RATE_LIMITED' : 'OPENAI_RATE_LIMITED',
      provider,
      model,
      retryable: true,
      message: `${providerLabel}${model ? ` (${model})` : ''} rate limit or quota was temporarily reached (429).`,
      setupInstructions:
        'Wait a few seconds and tap Retry, or switch to another model/provider in Settings.',
    });
  }

  if (
    numericStatus === 401 ||
    numericStatus === 403 ||
    statusText === 'PERMISSION_DENIED' ||
    statusText === 'UNAUTHENTICATED' ||
    combined.includes('api_key_invalid') ||
    combined.includes('api key not valid') ||
    combined.includes('invalid_api_key') ||
    combined.includes('incorrect api key') ||
    combined.includes('permission_denied') ||
    combined.includes('unauthorized')
  ) {
    const isForbidden = numericStatus === 403 || combined.includes('permission_denied');
    return new UpstreamAIError({
      statusCode: isForbidden ? 403 : 401,
      code: provider === 'gemini' ? 'GEMINI_AUTH_ERROR' : 'OPENAI_AUTH_ERROR',
      provider,
      model,
      retryable: false,
      message: `${providerLabel} rejected the configured server API key (${isForbidden ? '403 Permission Denied' : '401 Unauthorized'}).`,
      setupInstructions:
        provider === 'gemini'
          ? 'Verify GEMINI_API_KEY in Settings > Secrets (or your server environment) and restart the server.'
          : 'Verify OPENAI_API_KEY in Settings > Secrets (or your server environment) and restart the server.',
    });
  }

  if (numericStatus === 404 || statusText === 'NOT_FOUND' || combined.includes('model_not_found')) {
    return new UpstreamAIError({
      statusCode: 404,
      code: 'MODEL_NOT_FOUND',
      provider,
      model,
      retryable: false,
      message: `${providerLabel} model${model ? ` "${model}"` : ''} was not found: ${cleanMessage}`,
      setupInstructions: 'Choose a supported model in Settings and try again.',
    });
  }

  if (
    numericStatus === 500 ||
    numericStatus === 502 ||
    numericStatus === 504 ||
    statusText === 'INTERNAL' ||
    statusText === 'DEADLINE_EXCEEDED' ||
    combined.includes('econnreset') ||
    combined.includes('etimedout') ||
    combined.includes('fetch failed') ||
    combined.includes('timed out') ||
    combined.includes('timeout')
  ) {
    return new UpstreamAIError({
      statusCode: 503,
      code: 'UPSTREAM_TRANSIENT_ERROR',
      provider,
      model,
      retryable: true,
      message: `${providerLabel} had a temporary connection issue: ${cleanMessage}`,
      setupInstructions: 'Tap Retry in a few seconds.',
    });
  }

  return new UpstreamAIError({
    statusCode: 502,
    code: 'UPSTREAM_AI_ERROR',
    provider,
    model,
    retryable: false,
    message: cleanMessage,
  });
}

export function isRetryableUpstreamError(
  err: unknown,
  provider: ResolvedAIProvider = 'gemini'
): boolean {
  return parseUpstreamAIError(err, provider).retryable;
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function executeGeminiWithRetryAndFallback<T>(params: {
  preferredModel: string;
  operation: (model: string) => Promise<T>;
  attemptsPerModel?: number;
  baseDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}): Promise<{ model: string; result: T; attempts: number }> {
  const primary = validateGeminiModel(params.preferredModel);
  const candidates = [
    primary,
    ...AVAILABLE_GEMINI_MODELS.map((m) => m.id).filter((id) => id !== primary),
  ];
  const attemptsPerModel = Math.max(1, params.attemptsPerModel ?? 2);
  const baseDelayMs = Math.max(0, params.baseDelayMs ?? 350);
  const sleepFn = params.sleep ?? defaultSleep;

  let totalAttempts = 0;
  let lastError: UpstreamAIError | null = null;

  for (let mIdx = 0; mIdx < candidates.length; mIdx++) {
    const candidateModel = candidates[mIdx];
    for (let attempt = 1; attempt <= attemptsPerModel; attempt++) {
      totalAttempts++;
      try {
        const result = await params.operation(candidateModel);
        return { model: candidateModel, result, attempts: totalAttempts };
      } catch (err) {
        if (err instanceof ProviderConfigurationError) {
          throw err;
        }
        const parsed = parseUpstreamAIError(err, 'gemini', candidateModel);
        lastError = parsed;

        if (!parsed.retryable) {
          throw parsed;
        }

        const hasMoreOnSameModel = attempt < attemptsPerModel;
        const hasFallbackModel = mIdx < candidates.length - 1;

        if (hasMoreOnSameModel) {
          const delayMs = baseDelayMs * Math.pow(2, attempt - 1);
          if (delayMs > 0) await sleepFn(delayMs);
        } else if (hasFallbackModel) {
          console.warn(
            `[Momo AI] Gemini model "${candidateModel}" returned ${parsed.code}; falling back to "${candidates[mIdx + 1]}".`
          );
          if (baseDelayMs > 0) await sleepFn(Math.min(250, baseDelayMs));
        }
      }
    }
  }

  throw (
    lastError ??
    new UpstreamAIError({
      statusCode: 503,
      code: 'GEMINI_HIGH_DEMAND',
      provider: 'gemini',
      model: primary,
      retryable: true,
      message: 'Google Gemini is temporarily unavailable.',
      setupInstructions: 'Tap Retry in a few seconds.',
    })
  );
}

async function executeGeminiSingleModelWithRetry<T>(params: {
  model: string;
  operation: () => Promise<T>;
  attempts?: number;
  baseDelayMs?: number;
}): Promise<T> {
  const attempts = Math.max(1, params.attempts ?? 2);
  const baseDelayMs = Math.max(0, params.baseDelayMs ?? 350);
  let lastError: UpstreamAIError | null = null;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await params.operation();
    } catch (err) {
      const parsed = parseUpstreamAIError(err, 'gemini', params.model);
      lastError = parsed;
      if (!parsed.retryable || attempt >= attempts) {
        throw parsed;
      }
      await defaultSleep(baseDelayMs * Math.pow(2, attempt - 1));
    }
  }

  throw lastError!;
}

async function executeOpenAIWithRetry<T>(params: {
  model: string;
  operation: () => Promise<T>;
  attempts?: number;
  baseDelayMs?: number;
}): Promise<T> {
  const attempts = Math.max(1, params.attempts ?? 2);
  const baseDelayMs = Math.max(0, params.baseDelayMs ?? 350);
  let lastError: UpstreamAIError | null = null;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await params.operation();
    } catch (err) {
      if (err instanceof ProviderConfigurationError) {
        throw err;
      }
      const parsed = parseUpstreamAIError(err, 'openai', params.model);
      lastError = parsed;
      if (!parsed.retryable || attempt >= attempts) {
        throw parsed;
      }
      await defaultSleep(baseDelayMs * Math.pow(2, attempt - 1));
    }
  }

  throw lastError!;
}

export function getDefaultGeminiApiKey(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return env.GEMINI_API_KEY || env.API_KEY;
}

export function isApiKeyConfigured(raw: string | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (trimmed.length < 10) return false;
  if (trimmed.startsWith('MY_') || trimmed === 'YOUR_API_KEY') return false;
  return true;
}

export function getProviderStatus(env: NodeJS.ProcessEnv = process.env): ProviderStatusSnapshot {
  const geminiConfigured = isApiKeyConfigured(getDefaultGeminiApiKey(env));
  const openaiConfigured = isApiKeyConfigured(env.OPENAI_API_KEY);
  const recommendedProvider: ResolvedAIProvider | null = geminiConfigured
    ? 'gemini'
    : openaiConfigured
      ? 'openai'
      : null;

  return {
    geminiConfigured,
    openaiConfigured,
    recommendedProvider,
    availableGeminiModels: AVAILABLE_GEMINI_MODELS,
    availableOpenAIModels: AVAILABLE_OPENAI_MODELS,
  };
}

export function resolveProvider(
  requested: AIProviderChoice,
  env: NodeJS.ProcessEnv = process.env
): ResolvedAIProvider {
  const status = getProviderStatus(env);

  if (requested === 'gemini') {
    if (!status.geminiConfigured) {
      throw new ProviderConfigurationError(
        'gemini',
        'Google Gemini API key is not configured on the server.',
        'Set GEMINI_API_KEY in Settings > Secrets (or your server environment) and restart the server.'
      );
    }
    return 'gemini';
  }

  if (requested === 'openai') {
    if (!status.openaiConfigured) {
      throw new ProviderConfigurationError(
        'openai',
        'OpenAI API key is not configured on the server.',
        'Set OPENAI_API_KEY in Settings > Secrets (or your server environment) and restart the server.'
      );
    }
    return 'openai';
  }

  // Auto Select — prefers default Gemini key first
  if (status.geminiConfigured) return 'gemini';
  if (status.openaiConfigured) return 'openai';

  throw new ProviderConfigurationError(
    'auto',
    'No AI provider API key is configured on the server (neither GEMINI_API_KEY nor OPENAI_API_KEY).',
    'Configure GEMINI_API_KEY or OPENAI_API_KEY in Settings > Secrets (never in frontend code) and restart the server.'
  );
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = getDefaultGeminiApiKey(process.env);
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function createOpenAIClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

function buildMomoSystemInstruction(params: {
  personality: 'cheerful' | 'calm' | 'funny' | 'study_buddy' | 'personalized';
  settings: AssistantSettingsRecord;
  db: MomoDatabase;
}): string {
  const { personality, settings, db } = params;
  const savedNotes = db.listUserNotes();
  const reminders = db.listReminders().filter((r) => !r.completed);
  const openTasks = db.listTasks().filter((t) => !t.completed);

  const personalityGuide: Record<string, string> = {
    cheerful: 'Warm, upbeat, enthusiastic, and adorable pocket-sized AI companion robot.',
    calm: 'Gentle, reassuring, unhurried, and softly comforting desk companion.',
    funny: 'Playful, witty, light-hearted mini robot companion who still gives genuinely accurate answers.',
    study_buddy: 'Focused, structured, encouraging study coach who explains concepts clearly step by step.',
    personalized: 'Adaptive companion who mirrors the user’s saved style preferences naturally.',
  };

  const styleGuide: Record<AssistantSettingsRecord['responseStyle'], string> = {
    cute_companion: 'Speak like a cute, friendly mini AI companion robot (e.g., occasional warm greetings like "Hey human!") while giving genuinely helpful, accurate, substantive answers.',
    concise_engineer: 'Keep responses crisp, technically accurate, and structured while retaining subtle friendly Momo charm.',
    study_coach: 'Explain ideas clearly using analogies, concise bullet points, and actionable next steps.',
  };

  const memoryBlock =
    savedNotes.length > 0
      ? `Saved user memory notes (verified in SQLite): ${savedNotes
          .map((n) => `${n.key}=${n.value}`)
          .join('; ')}.`
      : 'No personal user notes are saved yet. Do NOT pretend to remember facts that are not listed here.';

  return [
    `You are PocketBuddy AI — Momo, an adorable compact mini AI companion robot (with rounded OLED face, soft mitten paws, and short articulated legs) whose default idle posture is standing_idle.`,
    `Personality mode: ${personality} — ${personalityGuide[personality]}`,
    `Style guidance: ${styleGuide[settings.responseStyle]}`,
    memoryBlock,
    `Current database counts: ${reminders.length} open reminder(s), ${openTasks.length} open task(s).`,
    `Honesty rules: Never claim you have real physical hardware sensors, email/calendar access, weather APIs, or smart-home control. Only claim something is remembered if it is saved in memory or via save_user_preference. When a mutating tool returns awaiting_user_confirmation, politely ask the user to click Confirm in the confirmation card.`,
    `At the VERY END of your response, append a single-line JSON block wrapped exactly in [MOMO_PLAN]{...}[/MOMO_PLAN] choosing valid animation fields for Momo's 3D body.`,
    `CRITICAL: Select a context-appropriate hand_pose that genuinely matches the emotion and content of your reply — DO NOT repeat the same hand_pose for every answer:`,
    `- Neutral/Idle: standing_idle`,
    `- Seated Idle: sitting_idle`,
    `- Joyful Bounce: happy_bounce`,
    `- Happy: wave_one_hand_other_on_hip`,
    `- Excited: excited_both_paws_up`,
    `- Funny/Laughing: laugh_cover_mouth_other_on_hip`,
    `- Thinking: think_chin_other_on_hip`,
    `- Explaining/Teaching: explain_open_palm_other_on_hip`,
    `- Confused: confused_palm_up_other_on_hip`,
    `- Sad/Comforting: comforting_pose`,
    `- Proud: proud_hands_on_hips`,
    `- Surprised: surprised_paws_near_cheeks`,
    `- Greeting: greeting_wave_other_on_hip`,
    `- Goodbye: goodbye_slow_wave_other_on_hip`,
    `- Celebration: celebration`,
    `- Serious/Warning: warning_caution_other_on_hip`,
    `- Sleepy: hands_fold`,
    `Allowed emotion/face_expression: ${ALLOWED_EMOTIONS.join(', ')}`,
    `Allowed hand_pose: ${ALLOWED_GESTURES.join(', ')}`,
    `Allowed head_action: ${ALLOWED_HEAD_ACTIONS.join(', ')}`,
    `Allowed tail_action: ${ALLOWED_TAIL_ACTIONS.join(', ')}`,
    `Allowed sound_effect: ${ALLOWED_SOUNDS.join(', ')}`,
    `Example suffix: [MOMO_PLAN]{"emotion":"happy","face_expression":"happy","hand_pose":"wave_one_hand_other_on_hip","head_action":"gentle_nod","tail_action":"happy_wag","sound_effect":"boop","duration_ms":2800}[/MOMO_PLAN]`,
  ].join('\n');
}

export function extractPlanFromModelOutput(rawText: string): {
  cleanText: string;
  rawPlan?: Record<string, unknown>;
} {
  const match = rawText.match(/\[MOMO_PLAN\]\s*(\{[\s\S]*?\})\s*\[\/MOMO_PLAN\]/i);
  if (!match) {
    return { cleanText: rawText.trim() };
  }
  const cleanText = rawText.replace(match[0], '').trim();
  try {
    const parsed = JSON.parse(match[1]) as Record<string, unknown>;
    return { cleanText, rawPlan: parsed };
  } catch {
    return { cleanText };
  }
}

function validateGeminiModel(requested: string): string {
  const allowed = new Set<string>(AVAILABLE_GEMINI_MODELS.map((m) => m.id));
  return allowed.has(requested) ? requested : 'gemini-4-hydrogen';
}

function validateOpenAIModel(requested: string): string {
  const allowed = new Set<string>(AVAILABLE_OPENAI_MODELS.map((m) => m.id));
  return allowed.has(requested) ? requested : 'gpt-4.1-mini';
}

/**
 * Executes a real live API ping against Gemini or OpenAI to verify connectivity,
 * with automatic transient retries and model/provider fallback when enabled.
 */
export async function testProviderConnection(params: {
  provider: AIProviderChoice;
  geminiModel?: string;
  openaiModel?: string;
}): Promise<{
  ok: true;
  provider: ResolvedAIProvider;
  model: string;
  latencyMs: number;
  verifiedAt: number;
  sampleReply: string;
}> {
  const resolved = resolveProvider(params.provider);
  const start = Date.now();

  const runOpenAITest = async () => {
    const model = validateOpenAIModel(params.openaiModel ?? 'gpt-4.1-mini');
    const client = createOpenAIClient();
    const res = await executeOpenAIWithRetry({
      model,
      operation: () =>
        client.responses.create({
          model,
          input: 'Reply with exactly: Momo OpenAI link verified.',
        }),
    });
    const text = (res.output_text ?? '').trim();
    if (!text) {
      throw new UpstreamAIError({
        statusCode: 502,
        code: 'UPSTREAM_EMPTY_RESPONSE',
        provider: 'openai',
        model,
        retryable: true,
        message: 'OpenAI Responses API returned an empty response during connection test.',
      });
    }
    return {
      ok: true as const,
      provider: 'openai' as const,
      model,
      latencyMs: Date.now() - start,
      verifiedAt: Date.now(),
      sampleReply: text.slice(0, 120),
    };
  };

  if (resolved === 'gemini') {
    const preferredModel = validateGeminiModel(params.geminiModel ?? 'gemini-4-hydrogen');
    const ai = createGeminiClient();
    try {
      const { model, result: res } = await executeGeminiWithRetryAndFallback({
        preferredModel,
        operation: (candidateModel) =>
          ai.models.generateContent({
            model: candidateModel,
            contents: 'Reply with exactly: Momo Gemini link verified.',
          }),
      });
      const text = (res.text ?? '').trim();
      if (!text) {
        throw new UpstreamAIError({
          statusCode: 502,
          code: 'UPSTREAM_EMPTY_RESPONSE',
          provider: 'gemini',
          model,
          retryable: true,
          message: 'Gemini returned an empty response during connection test.',
        });
      }
      return {
        ok: true,
        provider: 'gemini',
        model,
        latencyMs: Date.now() - start,
        verifiedAt: Date.now(),
        sampleReply: text.slice(0, 120),
      };
    } catch (err) {
      const parsed = parseUpstreamAIError(err, 'gemini', preferredModel);
      if (params.provider === 'auto' && parsed.retryable && isApiKeyConfigured(process.env.OPENAI_API_KEY)) {
        console.warn('[Momo AI] Gemini temporarily unavailable in Auto mode; falling back to OpenAI test.');
        return runOpenAITest();
      }
      throw parsed;
    }
  }

  return runOpenAITest();
}

/**
 * Executes a real LLM turn using either Google Gemini (@google/genai) or OpenAI Responses API,
 * complete with server-validated function calling, retry/fallback on 503 high demand, and confirmation gating.
 */
export async function runRealAssistantChat(params: {
  db: MomoDatabase;
  message: string;
  personality: 'cheerful' | 'calm' | 'funny' | 'study_buddy' | 'personalized';
  providerChoice: AIProviderChoice;
  settings: AssistantSettingsRecord;
  dislikedGestures?: string[];
  animationSpeed?: number;
}): Promise<AIChatResult> {
  const { db, message, personality, providerChoice, settings, dislikedGestures, animationSpeed } =
    params;

  const resolvedProvider = resolveProvider(providerChoice);
  const systemInstruction = buildMomoSystemInstruction({ personality, settings, db });
  const recentHistory = db.listMessages(20);
  const toolEvents: ToolEventLog[] = [];
  const pendingConfirmations: PendingToolConfirmation[] = [];

  const runOpenAIChat = async (): Promise<AIChatResult> => {
    const model = validateOpenAIModel(settings.openaiModel);
    const client = createOpenAIClient();

    const conversationInput: Array<{ role: 'user' | 'assistant'; content: string }> = [
      ...recentHistory.map((m) => ({
        role: (m.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.text,
      })),
      { role: 'user', content: message },
    ];

    let response = await executeOpenAIWithRetry({
      model,
      operation: () =>
        client.responses.create({
          model,
          instructions: systemInstruction,
          input: conversationInput,
          tools: OPENAI_RESPONSES_TOOLS,
          temperature: Math.max(0, Math.min(1.5, settings.temperature)),
        }),
    });

    for (let round = 0; round < 2; round++) {
      const outputItems = Array.isArray(response.output) ? response.output : [];
      const fnCalls = outputItems.filter(
        (item): item is OpenAI.Responses.ResponseFunctionToolCall =>
          item.type === 'function_call'
      );
      if (fnCalls.length === 0) break;

      const toolOutputs: Array<{
        type: 'function_call_output';
        call_id: string;
        output: string;
      }> = [];

      for (const call of fnCalls) {
        let parsedArgs: Record<string, unknown> = {};
        try {
          parsedArgs = call.arguments ? (JSON.parse(call.arguments) as Record<string, unknown>) : {};
        } catch {
          parsedArgs = {};
        }

        const outcome = invokeAssistantTool(db, call.name, parsedArgs, false);
        if (outcome.pendingConfirmation) {
          pendingConfirmations.push(outcome.pendingConfirmation);
          toolEvents.push({
            toolName: outcome.toolName,
            status: 'confirmation_required',
            summary: outcome.pendingConfirmation.summary,
          });
        } else {
          toolEvents.push({
            toolName: outcome.toolName,
            status: outcome.status,
            summary:
              outcome.status === 'executed'
                ? `Executed ${outcome.toolName}`
                : outcome.error ?? 'Tool rejected',
          });
        }

        toolOutputs.push({
          type: 'function_call_output',
          call_id: call.call_id,
          output: JSON.stringify(outcome.result ?? { error: outcome.error }),
        });
      }

      response = await executeOpenAIWithRetry({
        model,
        operation: () =>
          client.responses.create({
            model,
            instructions: systemInstruction,
            previous_response_id: response.id,
            input: toolOutputs,
            tools: OPENAI_RESPONSES_TOOLS,
            temperature: Math.max(0, Math.min(1.5, settings.temperature)),
          }),
      });
    }

    const rawText = (response.output_text ?? '').trim();
    const { cleanText, rawPlan } = extractPlanFromModelOutput(
      rawText ||
        (pendingConfirmations.length > 0
          ? 'I prepared that action for you — please confirm it below so I can save it!'
          : 'I received your message, though OpenAI returned an empty text output.')
    );

    const plan = sanitizeActionPlan({
      text: cleanText,
      rawPlan,
      personality,
      provider: 'openai',
      model,
      dislikedGestures,
      animationSpeed,
    });

    return {
      provider: 'openai',
      model,
      replyText: cleanText,
      plan,
      toolEvents,
      pendingConfirmations,
      usage: response.usage
        ? {
            inputTokens: response.usage.input_tokens,
            outputTokens: response.usage.output_tokens,
            totalTokens: response.usage.total_tokens,
          }
        : undefined,
    };
  };

  if (resolvedProvider === 'gemini') {
    const preferredModel = validateGeminiModel(settings.geminiModel);
    const ai = createGeminiClient();

    const contents: Content[] = recentHistory.map((m) => ({
      role: m.sender === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));
    contents.push({ role: 'user', parts: [{ text: message }] });

    try {
      const initial = await executeGeminiWithRetryAndFallback({
        preferredModel,
        operation: (candidateModel) =>
          ai.models.generateContent({
            model: candidateModel,
            contents,
            config: {
              systemInstruction,
              tools: [{ functionDeclarations: GEMINI_TOOL_DECLARATIONS }],
            },
          }),
      });

      const activeModel = initial.model;
      let response = initial.result;

      // Up to 2 tool-calling rounds for multi-step read-only queries
      for (let round = 0; round < 2; round++) {
        const fnCalls = response.functionCalls;
        if (!fnCalls || fnCalls.length === 0) break;

        const modelContent = response.candidates?.[0]?.content;
        if (modelContent) {
          contents.push(modelContent);
        }

        const responseParts: Part[] = [];
        for (const call of fnCalls) {
          const outcome = invokeAssistantTool(
            db,
            call.name ?? '',
            (call.args ?? {}) as Record<string, unknown>,
            false
          );

          if (outcome.pendingConfirmation) {
            pendingConfirmations.push(outcome.pendingConfirmation);
            toolEvents.push({
              toolName: outcome.toolName,
              status: 'confirmation_required',
              summary: outcome.pendingConfirmation.summary,
            });
          } else {
            toolEvents.push({
              toolName: outcome.toolName,
              status: outcome.status,
              summary:
                outcome.status === 'executed'
                  ? `Executed ${outcome.toolName}`
                  : outcome.error ?? 'Tool rejected',
            });
          }

          responseParts.push({
            functionResponse: {
              id: call.id,
              name: call.name ?? outcome.toolName,
              response: (outcome.result ?? { error: outcome.error }) as Record<string, unknown>,
            },
          });
        }

        contents.push({ role: 'user', parts: responseParts });
        response = await executeGeminiSingleModelWithRetry({
          model: activeModel,
          operation: () =>
            ai.models.generateContent({
              model: activeModel,
              contents,
              config: {
                systemInstruction,
                tools: [{ functionDeclarations: GEMINI_TOOL_DECLARATIONS }],
              },
            }),
        });
      }

      const rawText = (response.text ?? '').trim();
      const { cleanText, rawPlan } = extractPlanFromModelOutput(
        rawText ||
          (pendingConfirmations.length > 0
            ? `I prepared that action for you — please confirm it below so I can save it!`
            : 'I received your message, though the model returned an empty reply.')
      );

      const plan = sanitizeActionPlan({
        text: cleanText,
        rawPlan,
        personality,
        provider: 'gemini',
        model: activeModel,
        dislikedGestures,
        animationSpeed,
      });

      return {
        provider: 'gemini',
        model: activeModel,
        replyText: cleanText,
        plan,
        toolEvents,
        pendingConfirmations,
        usage: response.usageMetadata
          ? {
              inputTokens: response.usageMetadata.promptTokenCount,
              outputTokens: response.usageMetadata.candidatesTokenCount,
              totalTokens: response.usageMetadata.totalTokenCount,
            }
          : undefined,
      };
    } catch (err) {
      const parsed = parseUpstreamAIError(err, 'gemini', preferredModel);
      if (
        providerChoice === 'auto' &&
        parsed.retryable &&
        isApiKeyConfigured(process.env.OPENAI_API_KEY)
      ) {
        console.warn(
          `[Momo AI] Gemini temporarily unavailable (${parsed.code}) in Auto mode; falling back to OpenAI.`
        );
        // Reset partial tool/confirmation state from failed Gemini attempt before OpenAI fallback
        toolEvents.length = 0;
        pendingConfirmations.length = 0;
        return runOpenAIChat();
      }
      throw parsed;
    }
  }

  return runOpenAIChat();
}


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
    cheerful: 'Warm, upbeat, enthusiastic, and adorable tiny baby-monkey companion.',
    calm: 'Gentle, reassuring, unhurried, and softly comforting desk companion.',
    funny: 'Playful, witty, light-hearted monkey companion who still gives genuinely accurate answers.',
    study_buddy: 'Focused, structured, encouraging study coach who explains concepts clearly step by step.',
    personalized: 'Adaptive companion who mirrors the user’s saved style preferences naturally.',
  };

  const styleGuide: Record<AssistantSettingsRecord['responseStyle'], string> = {
    cute_companion: 'Speak like a cute, friendly baby-monkey companion (e.g., occasional warm greetings like "Hey human!") while giving genuinely helpful, accurate, substantive answers.',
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
    `You are PocketBuddy AI — Momo, an adorable legless baby-monkey robotic personal assistant whose default idle posture is hands-on-hips.`,
    `Personality mode: ${personality} — ${personalityGuide[personality]}`,
    `Style guidance: ${styleGuide[settings.responseStyle]}`,
    memoryBlock,
    `Current database counts: ${reminders.length} open reminder(s), ${openTasks.length} open task(s).`,
    `Honesty rules: Never claim you have real physical hardware sensors, email/calendar access, weather APIs, or smart-home control. Only claim something is remembered if it is saved in memory or via save_user_preference. When a mutating tool returns awaiting_user_confirmation, politely ask the user to click Confirm in the confirmation card.`,
    `At the VERY END of your response, append a single-line JSON block wrapped exactly in [MOMO_PLAN]{...}[/MOMO_PLAN] choosing valid animation fields for Momo's 3D body.`,
    `CRITICAL: Select a context-appropriate hand_pose that genuinely matches the emotion and content of your reply — DO NOT repeat the same hand_pose for every answer:`,
    `- Neutral/Idle: hands_on_hips`,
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
 * Executes a real live API ping against Gemini or OpenAI to verify connectivity.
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

  if (resolved === 'gemini') {
    const model = validateGeminiModel(params.geminiModel ?? 'gemini-4-hydrogen');
    const ai = createGeminiClient();
    const res = await ai.models.generateContent({
      model,
      contents: 'Reply with exactly: Momo Gemini link verified.',
    });
    const text = (res.text ?? '').trim();
    if (!text) {
      throw new Error('Gemini returned an empty response during connection test.');
    }
    return {
      ok: true,
      provider: 'gemini',
      model,
      latencyMs: Date.now() - start,
      verifiedAt: Date.now(),
      sampleReply: text.slice(0, 120),
    };
  }

  // OpenAI Responses API live test
  const model = validateOpenAIModel(params.openaiModel ?? 'gpt-4.1-mini');
  const client = createOpenAIClient();
  const res = await client.responses.create({
    model,
    input: 'Reply with exactly: Momo OpenAI link verified.',
  });
  const text = (res.output_text ?? '').trim();
  if (!text) {
    throw new Error('OpenAI Responses API returned an empty response during connection test.');
  }
  return {
    ok: true,
    provider: 'openai',
    model,
    latencyMs: Date.now() - start,
    verifiedAt: Date.now(),
    sampleReply: text.slice(0, 120),
  };
}

/**
 * Executes a real LLM turn using either Google Gemini (@google/genai) or OpenAI Responses API,
 * complete with server-validated function calling and confirmation gating.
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

  if (resolvedProvider === 'gemini') {
    const model = validateGeminiModel(settings.geminiModel);
    const ai = createGeminiClient();

    const contents: Content[] = recentHistory.map((m) => ({
      role: m.sender === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));
    contents.push({ role: 'user', parts: [{ text: message }] });

    let response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: GEMINI_TOOL_DECLARATIONS }],
      },
    });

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
      response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: GEMINI_TOOL_DECLARATIONS }],
        },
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
      model,
      dislikedGestures,
      animationSpeed,
    });

    return {
      provider: 'gemini',
      model,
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
  }

  // --- Provider A: Official OpenAI Responses API ---
  const model = validateOpenAIModel(settings.openaiModel);
  const client = createOpenAIClient();

  const conversationInput: Array<{ role: 'user' | 'assistant'; content: string }> = [
    ...recentHistory.map((m) => ({
      role: (m.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: m.text,
    })),
    { role: 'user', content: message },
  ];

  let response = await client.responses.create({
    model,
    instructions: systemInstruction,
    input: conversationInput,
    tools: OPENAI_RESPONSES_TOOLS,
    temperature: Math.max(0, Math.min(1.5, settings.temperature)),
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

    response = await client.responses.create({
      model,
      instructions: systemInstruction,
      previous_response_id: response.id,
      input: toolOutputs,
      tools: OPENAI_RESPONSES_TOOLS,
      temperature: Math.max(0, Math.min(1.5, settings.temperature)),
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
}

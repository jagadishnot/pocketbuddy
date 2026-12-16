import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import {
  ALLOWED_EMOTIONS,
  sanitizeActionPlan,
} from './actionPlanner.ts';
import {
  executeGeminiWithRetryAndFallback,
  extractPlanFromModelOutput,
  getProviderStatus,
  parseUpstreamAIError,
  ProviderConfigurationError,
  resolveProvider,
  UpstreamAIError,
} from './aiProviders.ts';
import { createApiApp } from './apiApp.ts';
import { MomoDatabase, resolveDefaultDbPath } from './db.ts';
import { ALLOWED_TOOL_NAMES, invokeAssistantTool } from './tools.ts';
import vercelWsServer from '../api/voice/gemini-live.ts';
import {
  buildMomoVoiceSystemInstruction,
  buildOpenAIRealtimeSessionRequest,
  createOpenAIRealtimeSession,
  executeVoiceAssistantTool,
  formatGeminiConnectError,
  getOpenAIApiKeyIssue,
  getVoiceRealtimeStatus,
  isAmbiguousReminderTime,
  OPENAI_REALTIME_CLIENT_SECRETS_URL,
  OPENAI_REALTIME_MODEL,
  parseOpenAIRealtimeErrorBody,
  parseOpenAIRealtimeSecretPayload,
  sanitizeVoiceConfig,
} from './voiceRealtime.ts';

test('MomoDatabase persists reminders, tasks, user memory notes, and chat history in SQLite', () => {
  const db = new MomoDatabase(':memory:');
  try {
    const rem = db.createReminder({ title: 'Study ML notes', dueAt: 'Today 7:00 PM', notes: 'Ch 4' });
    assert.equal(db.listReminders().length, 1);
    assert.equal(db.listReminders()[0].title, 'Study ML notes');

    const task = db.createTask({ title: 'Test OpenAI Responses API', priority: 'high' });
    assert.equal(db.listTasks().length, 1);
    assert.equal(db.completeTask(task.id, true).updated, true);
    assert.equal(db.listTasks()[0].completed, true);

    db.saveUserNote('preferred_style', 'funny and concise');
    assert.equal(db.listUserNotes().length, 1);
    assert.equal(db.listUserNotes()[0].value, 'funny and concise');

    db.addMessage({
      id: 'm-1',
      sender: 'user',
      text: 'Hello Momo',
      timestamp: Date.now(),
    });
    assert.equal(db.listMessages().length, 1);

    assert.equal(db.deleteReminder(rem.id).deleted, true);
    assert.equal(db.listReminders().length, 0);

    db.clearAllMemory();
    assert.equal(db.listTasks().length, 0);
    assert.equal(db.listMessages().length, 0);
    assert.equal(db.listUserNotes().length, 0);
  } finally {
    db.close();
  }
});

test('Assistant tools enforce allowlist and confirmation gates for mutating actions', () => {
  const db = new MomoDatabase(':memory:');
  try {
    assert.equal(ALLOWED_TOOL_NAMES.length, 13);

    // Read-only tools execute immediately
    const timeRes = invokeAssistantTool(db, 'get_current_time', {}, false);
    assert.equal(timeRes.status, 'executed');

    const planRes = invokeAssistantTool(db, 'generate_study_plan', { topic: 'Robotics', days: 3 }, false);
    assert.equal(planRes.status, 'executed');

    // Mutating tools require confirmation before modifying DB
    const unconfirmed = invokeAssistantTool(
      db,
      'create_reminder',
      { title: 'Study at 7 PM', due_at: '7:00 PM' },
      false
    );
    assert.equal(unconfirmed.status, 'confirmation_required');
    assert.ok(unconfirmed.pendingConfirmation);
    assert.equal(db.listReminders().length, 0);

    // After explicit confirmation, executes and persists
    const confirmed = invokeAssistantTool(
      db,
      'create_reminder',
      { title: 'Study at 7 PM', due_at: '7:00 PM' },
      true
    );
    assert.equal(confirmed.status, 'executed');
    assert.equal(db.listReminders().length, 1);

    // Unknown tool rejected
    const bad = invokeAssistantTool(db, 'send_secret_email', {}, true);
    assert.equal(bad.status, 'rejected');
  } finally {
    db.close();
  }
});

test('Provider resolution honestly reports missing keys instead of pretending to connect', () => {
  const emptyEnv = {} as NodeJS.ProcessEnv;
  const status = getProviderStatus(emptyEnv);
  assert.equal(status.geminiConfigured, false);
  assert.equal(status.openaiConfigured, false);
  assert.equal(status.recommendedProvider, null);

  assert.throws(
    () => resolveProvider('auto', emptyEnv),
    (err: unknown) => err instanceof ProviderConfigurationError && err.code === 'API_KEY_NOT_CONFIGURED'
  );
  assert.throws(
    () => resolveProvider('openai', { GEMINI_API_KEY: 'valid-sample-token-12345' }),
    (err: unknown) => err instanceof ProviderConfigurationError && err.provider === 'openai'
  );
  assert.equal(resolveProvider('auto', { OPENAI_API_KEY: 'valid-sample-token-12345' }), 'openai');
});

test('Action plan sanitizer supports all 25 emotions, unified hand_pose schema, strips plan tags, and prevents sleep conflicts', () => {
  assert.equal(ALLOWED_EMOTIONS.length, 25);

  const parsed = extractPlanFromModelOutput(
    'Hey human! Great job!\n[MOMO_PLAN]{"emotion":"happy","face_expression":"happy","hand_pose":"wave_one_hand_other_on_hip","head_action":"gentle_nod","tail_action":"happy_wag","sound_effect":"cute_boop","duration_ms":3000}[/MOMO_PLAN]'
  );
  assert.equal(parsed.cleanText, 'Hey human! Great job!');

  const sanitized = sanitizeActionPlan({
    text: parsed.cleanText,
    rawPlan: parsed.rawPlan,
    personality: 'cheerful',
  });
  assert.equal(sanitized.assistant_text, 'Hey human! Great job!');
  assert.equal(sanitized.emotion, 'happy');
  assert.equal(sanitized.hand_pose, 'wave_one_hand_other_on_hip');
  assert.equal(sanitized.gesture, 'wave_one_hand_other_on_hip');
  assert.equal(sanitized.sound_effect, 'boop');

  // Contextually varied hand poses across different reply types (never hardcoded to one pose)
  const jokePlan = sanitizeActionPlan({
    text: 'Haha, why did the monkey bring a charger? Because it was funny!',
    personality: 'funny',
  });
  assert.equal(jokePlan.hand_pose, 'laugh_cover_mouth_other_on_hip');

  const explainPlan = sanitizeActionPlan({
    text: 'AI enables computers to learn patterns because neural networks adjust weights.',
    personality: 'study_buddy',
  });
  assert.equal(explainPlan.hand_pose, 'explain_open_palm_other_on_hip');

  const surprisedPlan = sanitizeActionPlan({
    text: 'Whoa! No way, that is totally unexpected!',
    personality: 'cheerful',
  });
  assert.equal(surprisedPlan.hand_pose, 'surprised_paws_near_cheeks');

  const warningPlan = sanitizeActionPlan({
    text: 'Caution: never share your private API keys in frontend code.',
    personality: 'calm',
  });
  assert.equal(warningPlan.hand_pose, 'warning_caution_other_on_hip');

  // Sleep conflict protection
  const sleepSafe = sanitizeActionPlan({
    text: 'Good night!',
    rawPlan: { emotion: 'sleepy', hand_pose: 'dance', head_action: 'dance_groove', tail_action: 'excited_wave' },
    personality: 'calm',
  });
  assert.equal(sleepSafe.hand_pose, 'hands_fold');
  assert.equal(sleepSafe.gesture, 'hands_fold');
  assert.equal(sleepSafe.head_action, 'sleep_droop');
  assert.equal(sleepSafe.tail_action, 'sleep_curl');
});

test('Real-time voice backend sanitizes config, builds multilingual prompt, and reports missing keys honestly', async () => {
  const emptyStatus = getVoiceRealtimeStatus({} as NodeJS.ProcessEnv);
  assert.equal(emptyStatus.geminiLiveConfigured, false);
  assert.equal(emptyStatus.openaiRealtimeConfigured, false);
  assert.equal(emptyStatus.recommendedVoiceProvider, null);
  assert.equal(emptyStatus.geminiLiveModel, 'gemini-4-live');

  const geminiOnly = getVoiceRealtimeStatus({
    GEMINI_API_KEY: 'sample-valid-gemini-key-12345',
  } as NodeJS.ProcessEnv);
  assert.equal(geminiOnly.geminiLiveConfigured, true);
  assert.equal(geminiOnly.recommendedVoiceProvider, 'gemini_live');

  const sanitized = sanitizeVoiceConfig(
    {
      voiceName: 'InvalidVoice',
      language: 'tanglish',
      personality: 'study_buddy',
      responseLength: 'ultra_short',
      humorLevel: 'high',
      speakingSpeed: 2.5,
    },
    'gemini_live'
  );
  assert.equal(sanitized.voiceName, 'Puck');
  assert.equal(sanitized.language, 'tanglish');
  assert.equal(sanitized.responseLength, 'ultra_short');
  assert.equal(sanitized.speakingSpeed, 1.35);

  const defaultCfg = sanitizeVoiceConfig({}, 'gemini_live');
  assert.equal(defaultCfg.responseLength, 'ultra_short');

  assert.equal(isAmbiguousReminderTime('later'), true);
  assert.equal(isAmbiguousReminderTime(''), true);
  assert.equal(isAmbiguousReminderTime('6:00 PM'), false);

  const db = new MomoDatabase(':memory:');
  try {
    db.saveUserNote('goal', 'Prepare for software engineering interview');
    const prompt = buildMomoVoiceSystemInstruction(sanitized, db);
    assert.match(prompt, /ULTRA SHORT/i);
    assert.match(prompt, /ONE single sentence/i);
    assert.match(prompt, /Tanglish/i);
    assert.match(prompt, /Prepare for software engineering interview/i);

    // Ambiguous reminder time must ask for clarification and NOT save
    const ambiguous = executeVoiceAssistantTool(db, 'create_reminder', {
      title: 'Study',
      due_at: 'later',
    });
    assert.equal(ambiguous.status, 'needs_clarification');
    assert.equal(ambiguous.mutatedDb, false);
    assert.equal(db.listReminders().length, 0);

    // Clear reminder time saves directly to SQLite so Momo can honestly confirm
    const saved = executeVoiceAssistantTool(db, 'create_reminder', {
      title: 'Study',
      due_at: '6 PM',
    });
    assert.equal(saved.status, 'executed');
    assert.equal(saved.mutatedDb, true);
    assert.equal(db.listReminders().length, 1);
    assert.equal(db.listReminders()[0].dueAt, '6 PM');

    // Destructive delete still requires confirmation
    const del = executeVoiceAssistantTool(db, 'delete_reminder', {
      reminder_id_or_title: 'Study',
    });
    assert.equal(del.status, 'confirmation_required');
    assert.equal(db.listReminders().length, 1);

    // Verify GA OpenAI Realtime client_secrets request schema (/v1/realtime/client_secrets + gpt-realtime)
    assert.equal(
      OPENAI_REALTIME_CLIENT_SECRETS_URL,
      'https://api.openai.com/v1/realtime/client_secrets'
    );
    const oaiReq = buildOpenAIRealtimeSessionRequest({
      instructions: prompt,
      config: sanitizeVoiceConfig({ voiceName: 'coral', speakingSpeed: 1.05 }, 'openai_realtime'),
      tools: [],
    });
    assert.equal(oaiReq.session.type, 'realtime');
    assert.equal(oaiReq.session.model, OPENAI_REALTIME_MODEL);
    assert.equal(oaiReq.session.audio.output.voice, 'coral');
    assert.equal(oaiReq.session.audio.input.turn_detection.type, 'server_vad');

    // Verify safe JSON & error parsing for OpenAI Realtime client_secrets responses
    const gaParsed = parseOpenAIRealtimeSecretPayload(
      JSON.stringify({
        value: 'ek_live_test_secret_123',
        expires_at: 1799999999,
        session: { model: 'gpt-realtime', audio: { output: { voice: 'verse' } } },
      }),
      'coral'
    );
    assert.equal(gaParsed.clientSecret, 'ek_live_test_secret_123');
    assert.equal(gaParsed.model, 'gpt-realtime');
    assert.equal(gaParsed.voice, 'verse');
    assert.equal(gaParsed.expiresAt, 1799999999);

    const legacyParsed = parseOpenAIRealtimeSecretPayload(
      JSON.stringify({ client_secret: { value: 'ek_legacy_123', expires_at: 1800000000 } }),
      'coral'
    );
    assert.equal(legacyParsed.clientSecret, 'ek_legacy_123');
    assert.equal(legacyParsed.voice, 'coral');

    assert.throws(
      () => parseOpenAIRealtimeSecretPayload('', 'coral'),
      /empty response body/i
    );
    assert.throws(
      () => parseOpenAIRealtimeSecretPayload('<html>502 Bad Gateway</html>', 'coral'),
      /non-JSON response/i
    );
    assert.throws(
      () => parseOpenAIRealtimeSecretPayload(JSON.stringify({ ok: true }), 'coral'),
      /did not return an ephemeral client secret/i
    );

    assert.equal(
      parseOpenAIRealtimeErrorBody(JSON.stringify({ error: { message: 'Invalid model' } }), 'Bad Request'),
      'Invalid model'
    );
    assert.equal(
      parseOpenAIRealtimeErrorBody('<!DOCTYPE html><html>Error</html>', 'Bad Gateway'),
      'Bad Gateway'
    );

    // Key format diagnostics must catch Groq/Gemini keys honestly
    assert.match(getOpenAIApiKeyIssue('gsk_1234567890abcdef') ?? '', /Groq key/i);
    assert.match(getOpenAIApiKeyIssue('AIzaSyExampleKey123456') ?? '', /Google\/Gemini key/i);
    assert.equal(getOpenAIApiKeyIssue('sk-proj-valid-openai-key-1234'), null);
    assert.equal(getVoiceRealtimeStatus({ OPENAI_API_KEY: 'gsk_1234567890abcdef' }).openaiRealtimeConfigured, false);
    assert.equal(getVoiceRealtimeStatus({ OPENAI_API_KEY: 'sk-proj-valid-openai-key-1234' }).openaiRealtimeConfigured, true);

    const prevKey = process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    try {
      await assert.rejects(
        () => createOpenAIRealtimeSession({ db, config: sanitizeVoiceConfig({}, 'openai_realtime') }),
        (err: unknown) => err instanceof ProviderConfigurationError && err.code === 'API_KEY_NOT_CONFIGURED'
      );

      process.env.OPENAI_API_KEY = 'gsk_example_groq_key_1234567890';
      await assert.rejects(
        () => createOpenAIRealtimeSession({ db, config: sanitizeVoiceConfig({}, 'openai_realtime') }),
        (err: unknown) =>
          err instanceof ProviderConfigurationError && /Groq key/i.test(err.message)
      );
    } finally {
      if (prevKey !== undefined) process.env.OPENAI_API_KEY = prevKey;
      else delete process.env.OPENAI_API_KEY;
    }
  } finally {
    db.close();
  }
});

test('Vercel DB path resolves to os.tmpdir() and Gemini Live WebSocket route answers HTTP 426 probe + WebSocket upgrade', async () => {
  const vercelPath = resolveDefaultDbPath({ VERCEL: '1' } as NodeJS.ProcessEnv);
  assert.equal(vercelPath, path.join(os.tmpdir(), 'momo-studio.db'));

  const customPath = resolveDefaultDbPath({ MOMO_DB_PATH: '/tmp/custom-momo.db' } as NodeJS.ProcessEnv);
  assert.equal(customPath, '/tmp/custom-momo.db');

  // Verify Express API exposes HTTP 426 JSON diagnostic on /api/voice/gemini-live
  const app = createApiApp();
  const apiServer = http.createServer(app);
  await new Promise<void>((resolve) => apiServer.listen(0, '127.0.0.1', () => resolve()));
  try {
    const addr = apiServer.address();
    assert.ok(addr && typeof addr === 'object');
    const probeRes = await fetch(`http://127.0.0.1:${addr.port}/api/voice/gemini-live`);
    assert.equal(probeRes.status, 426);
    const probeJson = (await probeRes.json()) as { upgradeRequired?: boolean; model?: string };
    assert.equal(probeJson.upgradeRequired, true);
    assert.equal(probeJson.model, 'gemini-4-live');
  } finally {
    await new Promise<void>((resolve) => apiServer.close(() => resolve()));
  }

  // Verify Vercel Fluid Compute WebSocket Function handles both HTTP 426 probe and real WS ping/pong
  await new Promise<void>((resolve) => vercelWsServer.listen(0, '127.0.0.1', () => resolve()));
  try {
    const addr = vercelWsServer.address();
    assert.ok(addr && typeof addr === 'object');

    const httpProbe = await fetch(`http://127.0.0.1:${addr.port}/api/voice/gemini-live`);
    assert.equal(httpProbe.status, 426);
    const httpJson = (await httpProbe.json()) as { runtime?: string; upgradeRequired?: boolean };
    assert.equal(httpJson.upgradeRequired, true);
    assert.equal(httpJson.runtime, 'vercel-fluid-compute');

    const pongMsg = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const ws = new WebSocket(`ws://127.0.0.1:${addr.port}/api/voice/gemini-live`);
      ws.on('open', () => {
        ws.send(JSON.stringify({ type: 'ping' }));
      });
      ws.on('message', (data) => {
        const parsed = JSON.parse(data.toString()) as Record<string, unknown>;
        ws.close(1000, 'test done');
        resolve(parsed);
      });
      ws.on('error', reject);
    });
    assert.equal(pongMsg.type, 'pong');
  } finally {
    await new Promise<void>((resolve) => vercelWsServer.close(() => resolve()));
  }
});

test('Upstream 503 UNAVAILABLE JSON errors are formatted cleanly and retried with Gemini model fallback', async () => {
  const raw503 =
    '{"error":{"code":503,"message":"This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.","status":"UNAVAILABLE"}}';

  const parsed503 = parseUpstreamAIError(new Error(raw503), 'gemini', 'gemini-4-hydrogen');
  assert.equal(parsed503.statusCode, 503);
  assert.equal(parsed503.code, 'GEMINI_HIGH_DEMAND');
  assert.equal(parsed503.retryable, true);
  assert.equal(parsed503.message.includes('{'), false);
  assert.match(parsed503.message, /high demand/i);
  assert.match(parsed503.setupInstructions ?? '', /Flash-Lite/i);

  const parsedVoice503 = formatGeminiConnectError(new Error(raw503));
  assert.equal(parsedVoice503.code, 'GEMINI_HIGH_DEMAND');
  assert.equal(parsedVoice503.message.includes('{'), false);
  assert.match(parsedVoice503.message, /503 UNAVAILABLE/i);

  const parsed429 = parseUpstreamAIError(
    new Error('{"error":{"code":429,"message":"Resource exhausted","status":"RESOURCE_EXHAUSTED"}}'),
    'gemini'
  );
  assert.equal(parsed429.statusCode, 429);
  assert.equal(parsed429.retryable, true);

  // 1. Recovers on retry of primary model without switching
  let retryCalls = 0;
  const recovered = await executeGeminiWithRetryAndFallback({
    preferredModel: 'gemini-4-hydrogen',
    attemptsPerModel: 2,
    baseDelayMs: 0,
    operation: async (model) => {
      retryCalls++;
      if (retryCalls === 1) {
        throw new Error(raw503);
      }
      return `ok:${model}`;
    },
  });
  assert.equal(recovered.model, 'gemini-4-hydrogen');
  assert.equal(recovered.result, 'ok:gemini-4-hydrogen');
  assert.equal(recovered.attempts, 2);

  // 2. Falls back to gemini-3.5-flash-lite when gemini-4-hydrogen stays 503 UNAVAILABLE
  const triedModels: string[] = [];
  const fellBack = await executeGeminiWithRetryAndFallback({
    preferredModel: 'gemini-4-hydrogen',
    attemptsPerModel: 2,
    baseDelayMs: 0,
    operation: async (model) => {
      triedModels.push(model);
      if (model === 'gemini-4-hydrogen') {
        throw new Error(raw503);
      }
      return `ok:${model}`;
    },
  });
  assert.deepEqual(triedModels, ['gemini-4-hydrogen', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite']);
  assert.equal(fellBack.model, 'gemini-3.5-flash-lite');
  assert.equal(fellBack.result, 'ok:gemini-3.5-flash-lite');

  // 3. Never retries non-retryable auth errors
  let authCalls = 0;
  await assert.rejects(
    () =>
      executeGeminiWithRetryAndFallback({
        preferredModel: 'gemini-4-hydrogen',
        attemptsPerModel: 2,
        baseDelayMs: 0,
        operation: async () => {
          authCalls++;
          throw new Error('{"error":{"code":401,"message":"API_KEY_INVALID","status":"UNAUTHENTICATED"}}');
        },
      }),
    (err: unknown) => err instanceof UpstreamAIError && err.statusCode === 401 && err.retryable === false
  );
  assert.equal(authCalls, 1);

  // 4. Throws clean 503 UpstreamAIError when all candidate models remain 503
  await assert.rejects(
    () =>
      executeGeminiWithRetryAndFallback({
        preferredModel: 'gemini-4-hydrogen',
        attemptsPerModel: 2,
        baseDelayMs: 0,
        operation: async () => {
          throw new Error(raw503);
        },
      }),
    (err: unknown) =>
      err instanceof UpstreamAIError &&
      err.statusCode === 503 &&
      err.code === 'GEMINI_HIGH_DEMAND' &&
      !err.message.includes('{')
  );
});


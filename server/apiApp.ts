import express, { type NextFunction, type Request, type Response } from 'express';
import {
  getProviderStatus,
  parseUpstreamAIError,
  ProviderConfigurationError,
  runRealAssistantChat,
  testProviderConnection,
  UpstreamAIError,
  type AIProviderChoice,
} from './aiProviders.ts';
import { getMomoDb, type AssistantSettingsRecord } from './db.ts';
import { invokeAssistantTool } from './tools.ts';
import {
  buildMomoVoiceSystemInstruction,
  createOpenAIRealtimeSession,
  executeVoiceAssistantTool,
  GEMINI_LIVE_MODEL,
  GEMINI_LIVE_WS_PATH,
  getVoiceRealtimeStatus,
  sanitizeVoiceConfig,
} from './voiceRealtime.ts';

// Lightweight sliding-window rate limiter per client IP
export function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'local';
    const now = Date.now();
    const bucket = (hits.get(ip) ?? []).filter((ts) => now - ts < windowMs);
    if (bucket.length >= maxRequests) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please pause briefly before sending more requests.',
        retryAfterSec: Math.ceil(windowMs / 1000),
      });
      return;
    }
    bucket.push(now);
    hits.set(ip, bucket);
    next();
  };
}

function parseProviderChoice(raw: unknown): AIProviderChoice {
  if (raw === 'gemini' || raw === 'openai' || raw === 'auto') return raw;
  return 'auto';
}

function parsePersonality(
  raw: unknown
): 'cheerful' | 'calm' | 'funny' | 'study_buddy' | 'personalized' {
  if (
    raw === 'cheerful' ||
    raw === 'calm' ||
    raw === 'funny' ||
    raw === 'study_buddy' ||
    raw === 'personalized'
  ) {
    return raw;
  }
  return 'cheerful';
}

export function createApiApp() {
  const app = express();
  const db = getMomoDb();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  const generalApiLimiter = createRateLimiter(240, 60_000);
  const aiApiLimiter = createRateLimiter(35, 60_000);

  app.use('/api', generalApiLimiter);

  // --- AI Provider Status (never exposes secret values) ---
  app.get('/api/ai/status', (_req, res) => {
    const status = getProviderStatus();
    const settings = db.getSettings();
    res.json({
      ...status,
      settings,
      database: {
        engine: 'SQLite (node:sqlite)',
        persistent: true,
      },
    });
  });

  // --- Real-Time Voice Provider Status (never exposes secret values) ---
  app.get('/api/voice/status', (_req, res) => {
    res.json({
      ...getVoiceRealtimeStatus(),
      websocketPath: GEMINI_LIVE_WS_PATH,
      runtime: process.env.VERCEL ? 'vercel-fluid-compute' : 'node-express',
    });
  });

  // --- Diagnostic HTTP Probe on the Gemini Live WebSocket Path ---
  // Plain HTTP requests (without Upgrade: websocket) return 426 JSON so clients can verify
  // that the WebSocket endpoint is deployed and whether GEMINI_API_KEY is configured.
  app.get(GEMINI_LIVE_WS_PATH, (_req, res) => {
    const status = getVoiceRealtimeStatus();
    res
      .status(426)
      .set('Upgrade', 'websocket')
      .json({
        ok: true,
        upgradeRequired: true,
        endpoint: GEMINI_LIVE_WS_PATH,
        geminiLiveConfigured: status.geminiLiveConfigured,
        model: GEMINI_LIVE_MODEL,
        runtime: process.env.VERCEL ? 'vercel-fluid-compute' : 'node-express',
        message: 'Connect via WebSocket (wss:// in production HTTPS) to start a Gemini Live voice session.',
      });
  });

  // --- OpenAI Realtime Ephemeral Session Token (server-side secret only) ---
  app.post('/api/voice/openai-session', aiApiLimiter, async (req, res) => {
    try {
      const bodyObj =
        req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const config = sanitizeVoiceConfig(bodyObj.config, 'openai_realtime');
      const session = await createOpenAIRealtimeSession({ db, config });
      res.status(200).json({
        ok: true,
        ...session,
      });
    } catch (err) {
      if (err instanceof ProviderConfigurationError) {
        res.status(err.statusCode).json({
          ok: false,
          code: err.code,
          provider: err.provider,
          error: err.message,
          setupInstructions: err.setupInstructions,
        });
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Failed to create OpenAI Realtime voice session.';
      res.status(502).json({
        ok: false,
        code: 'OPENAI_REALTIME_ERROR',
        error: message,
      });
    }
  });

  // --- Optional Voice Transcript Persistence (only called when user enables Save History) ---
  app.post('/api/voice/transcript', (req, res) => {
    const sender = req.body?.sender === 'user' ? 'user' : req.body?.sender === 'momo' ? 'momo' : null;
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 4000) : '';
    if (!sender || !text) {
      res.status(400).json({ error: 'Valid sender and transcript text are required.' });
      return;
    }
    const provider =
      req.body?.provider === 'openai' || req.body?.provider === 'gemini'
        ? req.body.provider
        : undefined;
    const model = typeof req.body?.model === 'string' ? req.body.model.slice(0, 64) : undefined;
    const timestamp = Date.now();
    const id = `voice-${sender}-${timestamp}-${Math.random().toString(36).slice(2, 6)}`;
    db.addMessage({
      id,
      sender,
      text,
      timestamp,
      provider,
      model,
    });
    res.status(201).json({ id, timestamp });
  });

  // --- Voice Assistant Tool Execution ---
  app.post('/api/voice/tool', (req, res) => {
    const toolName = typeof req.body?.toolName === 'string' ? req.body.toolName : '';
    const args =
      req.body?.args && typeof req.body.args === 'object'
        ? (req.body.args as Record<string, unknown>)
        : {};
    const outcome = executeVoiceAssistantTool(db, toolName, args);
    res.json({
      ...outcome,
      reminders: db.listReminders(),
      tasks: db.listTasks(),
      notes: db.listUserNotes(),
    });
  });

  // --- Build updated voice instructions ---
  app.post('/api/voice/instructions', (req, res) => {
    const provider = req.body?.provider === 'openai_realtime' ? 'openai_realtime' : 'gemini_live';
    const config = sanitizeVoiceConfig(req.body?.config, provider);
    res.json({
      instructions: buildMomoVoiceSystemInstruction(config, db),
      config,
    });
  });

  // --- Live Provider Connection Test ---
  app.post('/api/ai/test', aiApiLimiter, async (req, res) => {
    const provider = parseProviderChoice(req.body?.provider);
    try {
      const settings = db.getSettings();
      const result = await testProviderConnection({
        provider,
        geminiModel:
          typeof req.body?.geminiModel === 'string' ? req.body.geminiModel : settings.geminiModel,
        openaiModel:
          typeof req.body?.openaiModel === 'string' ? req.body.openaiModel : settings.openaiModel,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof ProviderConfigurationError) {
        res.status(err.statusCode).json({
          ok: false,
          code: err.code,
          provider: err.provider,
          error: err.message,
          setupInstructions: err.setupInstructions,
        });
        return;
      }
      const upstream =
        err instanceof UpstreamAIError
          ? err
          : parseUpstreamAIError(err, provider === 'openai' ? 'openai' : 'gemini');
      res.status(upstream.statusCode).json({
        ok: false,
        code: upstream.code,
        provider: upstream.provider,
        retryable: upstream.retryable,
        error: upstream.message,
        setupInstructions: upstream.setupInstructions,
      });
    }
  });

  // --- Real AI Personal Assistant Chat Endpoint ---
  app.post('/api/ai/chat', aiApiLimiter, async (req, res) => {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage || rawMessage.length > 4000) {
      res.status(400).json({
        error: 'Message must be between 1 and 4000 characters.',
      });
      return;
    }

    const personality = parsePersonality(req.body?.personality);
    const settings = db.getSettings();
    const providerChoice = parseProviderChoice(req.body?.provider ?? settings.provider);
    const dislikedGestures = Array.isArray(req.body?.dislikedGestures)
      ? req.body.dislikedGestures.filter((g: unknown): g is string => typeof g === 'string')
      : [];
    const animationSpeed =
      typeof req.body?.animationSpeed === 'number' ? req.body.animationSpeed : 1.0;

    try {
      const result = await runRealAssistantChat({
        db,
        message: rawMessage,
        personality,
        providerChoice,
        settings,
        dislikedGestures,
        animationSpeed,
      });

      const userTimestamp = Date.now();
      const userId = `user-${userTimestamp}`;
      const momoId = `momo-${userTimestamp + 1}-${Math.random().toString(36).slice(2, 5)}`;

      db.addMessage({
        id: userId,
        sender: 'user',
        text: rawMessage,
        timestamp: userTimestamp,
      });

      db.addMessage({
        id: momoId,
        sender: 'momo',
        text: result.replyText,
        timestamp: userTimestamp + 1,
        provider: result.provider,
        model: result.model,
        planJson: JSON.stringify(result.plan),
        toolEventsJson: JSON.stringify(result.toolEvents),
      });

      res.json({
        userMessageId: userId,
        momoMessageId: momoId,
        ...result,
      });
    } catch (err) {
      if (err instanceof ProviderConfigurationError) {
        res.status(err.statusCode).json({
          code: err.code,
          provider: err.provider,
          error: err.message,
          setupInstructions: err.setupInstructions,
        });
        return;
      }
      const upstream =
        err instanceof UpstreamAIError
          ? err
          : parseUpstreamAIError(err, providerChoice === 'openai' ? 'openai' : 'gemini');
      res.status(upstream.statusCode).json({
        code: upstream.code,
        provider: upstream.provider,
        retryable: upstream.retryable,
        error: upstream.message,
        setupInstructions: upstream.setupInstructions,
      });
    }
  });

  // --- Confirmed Tool Execution ---
  app.post('/api/tools/confirm', (req, res) => {
    const toolName = typeof req.body?.toolName === 'string' ? req.body.toolName : '';
    const args =
      req.body?.args && typeof req.body.args === 'object'
        ? (req.body.args as Record<string, unknown>)
        : {};
    const outcome = invokeAssistantTool(db, toolName, args, true);
    if (outcome.status === 'rejected') {
      res.status(400).json(outcome);
      return;
    }
    res.json({
      ...outcome,
      reminders: db.listReminders(),
      tasks: db.listTasks(),
      notes: db.listUserNotes(),
    });
  });

  // --- Reminders CRUD ---
  app.get('/api/reminders', (_req, res) => {
    res.json({ reminders: db.listReminders() });
  });

  app.post('/api/reminders', (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const dueAt = typeof req.body?.dueAt === 'string' ? req.body.dueAt.trim() : 'Today';
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';
    if (!title) {
      res.status(400).json({ error: 'Reminder title is required.' });
      return;
    }
    const created = db.createReminder({ title, dueAt, notes });
    res.status(201).json({ reminder: created, reminders: db.listReminders() });
  });

  app.patch('/api/reminders/:id', (req, res) => {
    const completed = Boolean(req.body?.completed);
    const updated = db.toggleReminder(req.params.id, completed);
    if (!updated) {
      res.status(404).json({ error: 'Reminder not found.' });
      return;
    }
    res.json({ reminders: db.listReminders() });
  });

  app.delete('/api/reminders/:id', (req, res) => {
    const out = db.deleteReminder(req.params.id);
    if (!out.deleted) {
      res.status(404).json({ error: 'Reminder not found.' });
      return;
    }
    res.json({ reminders: db.listReminders() });
  });

  // --- Tasks CRUD ---
  app.get('/api/tasks', (_req, res) => {
    res.json({ tasks: db.listTasks() });
  });

  app.post('/api/tasks', (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const rawPrio = typeof req.body?.priority === 'string' ? req.body.priority : 'medium';
    const priority = rawPrio === 'high' || rawPrio === 'low' ? rawPrio : 'medium';
    if (!title) {
      res.status(400).json({ error: 'Task title is required.' });
      return;
    }
    const created = db.createTask({ title, priority });
    res.status(201).json({ task: created, tasks: db.listTasks() });
  });

  app.patch('/api/tasks/:id', (req, res) => {
    const completed = Boolean(req.body?.completed);
    const out = db.completeTask(req.params.id, completed);
    if (!out.updated) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    res.json({ tasks: db.listTasks() });
  });

  app.delete('/api/tasks/:id', (req, res) => {
    const deleted = db.deleteTask(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    res.json({ tasks: db.listTasks() });
  });

  // --- Persistent Memory, Preferences, Settings & Chat History ---
  app.get('/api/memory', (_req, res) => {
    res.json({
      messages: db.listMessages(80),
      reminders: db.listReminders(),
      tasks: db.listTasks(),
      notes: db.listUserNotes(),
      preferences: db.getKv<Record<string, unknown> | null>('user_preferences', null),
      settings: db.getSettings(),
    });
  });

  app.put('/api/memory/preferences', (req, res) => {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid preferences payload.' });
      return;
    }
    db.setKv('user_preferences', req.body);
    res.json({ ok: true });
  });

  app.put('/api/memory/settings', (req, res) => {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid settings payload.' });
      return;
    }
    const patch: Partial<AssistantSettingsRecord> = {};
    if (req.body.provider === 'auto' || req.body.provider === 'gemini' || req.body.provider === 'openai') {
      patch.provider = req.body.provider;
    }
    if (typeof req.body.geminiModel === 'string') patch.geminiModel = req.body.geminiModel.slice(0, 64);
    if (typeof req.body.openaiModel === 'string') patch.openaiModel = req.body.openaiModel.slice(0, 64);
    if (typeof req.body.temperature === 'number' && Number.isFinite(req.body.temperature)) {
      patch.temperature = Math.max(0, Math.min(1.5, req.body.temperature));
    }
    if (
      req.body.responseStyle === 'cute_companion' ||
      req.body.responseStyle === 'concise_engineer' ||
      req.body.responseStyle === 'study_coach'
    ) {
      patch.responseStyle = req.body.responseStyle;
    }
    if (typeof req.body.cadHeightMm === 'number') {
      patch.cadHeightMm = Math.max(150, Math.min(200, Math.round(req.body.cadHeightMm)));
    }
    if (typeof req.body.cadWidthMm === 'number') {
      patch.cadWidthMm = Math.max(120, Math.min(170, Math.round(req.body.cadWidthMm)));
    }
    if (typeof req.body.cadDepthMm === 'number') {
      patch.cadDepthMm = Math.max(110, Math.min(160, Math.round(req.body.cadDepthMm)));
    }
    if (typeof req.body.cadTargetWeightG === 'number') {
      patch.cadTargetWeightG = Math.max(350, Math.min(800, Math.round(req.body.cadTargetWeightG)));
    }
    const saved = db.saveSettings(patch);
    res.json({ settings: saved });
  });

  app.post('/api/memory/notes', (req, res) => {
    const key = typeof req.body?.key === 'string' ? req.body.key.trim() : '';
    const value = typeof req.body?.value === 'string' ? req.body.value.trim() : '';
    if (!key || !value) {
      res.status(400).json({ error: 'Both key and value are required.' });
      return;
    }
    const note = db.saveUserNote(key, value);
    res.status(201).json({ note, notes: db.listUserNotes() });
  });

  app.delete('/api/memory/notes/:id', (req, res) => {
    db.deleteUserNote(req.params.id);
    res.json({ notes: db.listUserNotes() });
  });

  app.post('/api/chat/feedback', (req, res) => {
    const messageId = typeof req.body?.messageId === 'string' ? req.body.messageId : '';
    const feedback = req.body?.feedback === 'liked' ? 'liked' : 'disliked';
    if (messageId) {
      db.setMessageFeedback(messageId, feedback);
    }
    res.json({ ok: true });
  });

  app.delete('/api/chat/history', (_req, res) => {
    db.clearMessages();
    res.json({ ok: true });
  });

  app.delete('/api/memory', (_req, res) => {
    db.clearAllMemory();
    res.json({ ok: true });
  });

  // Always return JSON for unmatched /api/* routes (never fall through to SPA HTML)
  app.use('/api', (req, res) => {
    res.status(404).json({
      ok: false,
      code: 'API_NOT_FOUND',
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Always return JSON for malformed request bodies or uncaught API errors
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.originalUrl.startsWith('/api')) {
      next(err);
      return;
    }
    const isSyntaxErr =
      err instanceof SyntaxError &&
      typeof (err as { status?: unknown }).status === 'number' &&
      (err as { status?: number }).status === 400;
    if (isSyntaxErr) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_JSON',
        error: 'Request body must be valid JSON.',
      });
      return;
    }
    const message = err instanceof Error ? err.message : 'Internal server error.';
    res.status(500).json({
      ok: false,
      code: 'INTERNAL_API_ERROR',
      error: message,
    });
  });

  return app;
}

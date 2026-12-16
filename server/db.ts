import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function resolveDefaultDbPath(env: NodeJS.ProcessEnv = process.env): string {
  if (env.MOMO_DB_PATH && env.MOMO_DB_PATH.trim()) {
    return env.MOMO_DB_PATH.trim();
  }
  if (env.VERCEL === '1' || Boolean(env.VERCEL) || Boolean(env.AWS_LAMBDA_FUNCTION_NAME)) {
    return path.join(os.tmpdir(), 'momo-studio.db');
  }
  return path.resolve(process.cwd(), 'data', 'momo-studio.db');
}

export interface ReminderRecord {
  id: string;
  title: string;
  dueAt: string;
  notes: string;
  completed: boolean;
  createdAt: number;
}

export interface TaskRecord {
  id: string;
  title: string;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  createdAt: number;
  completedAt: number | null;
}

export interface StoredChatRecord {
  id: string;
  sender: 'user' | 'momo';
  text: string;
  timestamp: number;
  provider?: string;
  model?: string;
  planJson?: string;
  feedback?: 'liked' | 'disliked';
  toolEventsJson?: string;
}

export interface AssistantSettingsRecord {
  provider: 'auto' | 'gemini' | 'openai';
  geminiModel: string;
  openaiModel: string;
  temperature: number;
  responseStyle: 'cute_companion' | 'concise_engineer' | 'study_coach';
  cadHeightMm: number;
  cadWidthMm: number;
  cadDepthMm: number;
  cadTargetWeightG: number;
}

export const DEFAULT_ASSISTANT_SETTINGS: AssistantSettingsRecord = {
  provider: 'gemini',
  geminiModel: 'gemini-4-hydrogen',
  openaiModel: 'gpt-4.1-mini',
  temperature: 0.7,
  responseStyle: 'cute_companion',
  cadHeightMm: 125,
  cadWidthMm: 90,
  cadDepthMm: 80,
  cadTargetWeightG: 360,
};

export interface UserMemoryNote {
  id: string;
  key: string;
  value: string;
  updatedAt: number;
}

export class MomoDatabase {
  private db: DatabaseSync;
  public readonly dbPath: string;

  constructor(dbPath?: string) {
    let resolvedPath = dbPath ?? resolveDefaultDbPath(process.env);
    let database: DatabaseSync | null = null;

    if (resolvedPath !== ':memory:') {
      try {
        const dir = path.dirname(resolvedPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        database = new DatabaseSync(resolvedPath);
      } catch (err) {
        const tmpFallback = path.join(os.tmpdir(), 'momo-studio.db');
        console.warn(
          `[Momo DB] Unable to open SQLite at "${resolvedPath}" (${err instanceof Error ? err.message : String(err)}); falling back to "${tmpFallback}".`
        );
        try {
          resolvedPath = tmpFallback;
          database = new DatabaseSync(resolvedPath);
        } catch {
          console.warn('[Momo DB] Falling back to in-memory SQLite database.');
          resolvedPath = ':memory:';
          database = new DatabaseSync(':memory:');
        }
      }
    } else {
      database = new DatabaseSync(':memory:');
    }

    this.dbPath = resolvedPath;
    this.db = database;
    this.initializeSchema();
  }

  private initializeSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id TEXT PRIMARY KEY,
        sender TEXT NOT NULL CHECK(sender IN ('user', 'momo')),
        text TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        provider TEXT,
        model TEXT,
        plan_json TEXT,
        feedback TEXT CHECK(feedback IN ('liked', 'disliked') OR feedback IS NULL),
        tool_events_json TEXT
      );

      CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        due_at TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        completed INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high')),
        completed INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        completed_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS memory_kv (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS user_notes (
        id TEXT PRIMARY KEY,
        note_key TEXT NOT NULL UNIQUE,
        note_value TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
  }

  // --- Chat History ---
  listMessages(limit = 80): StoredChatRecord[] {
    const stmt = this.db.prepare(
      `SELECT id, sender, text, timestamp, provider, model, plan_json, feedback, tool_events_json
       FROM chat_messages
       ORDER BY timestamp ASC
       LIMIT ?`
    );
    const rows = stmt.all(limit) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      sender: r.sender === 'user' ? 'user' : 'momo',
      text: String(r.text),
      timestamp: Number(r.timestamp),
      provider: r.provider ? String(r.provider) : undefined,
      model: r.model ? String(r.model) : undefined,
      planJson: r.plan_json ? String(r.plan_json) : undefined,
      feedback: r.feedback === 'liked' || r.feedback === 'disliked' ? r.feedback : undefined,
      toolEventsJson: r.tool_events_json ? String(r.tool_events_json) : undefined,
    }));
  }

  addMessage(msg: StoredChatRecord): void {
    const stmt = this.db.prepare(
      `INSERT OR REPLACE INTO chat_messages
        (id, sender, text, timestamp, provider, model, plan_json, feedback, tool_events_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    stmt.run(
      msg.id,
      msg.sender,
      msg.text,
      msg.timestamp,
      msg.provider ?? null,
      msg.model ?? null,
      msg.planJson ?? null,
      msg.feedback ?? null,
      msg.toolEventsJson ?? null
    );
  }

  setMessageFeedback(messageId: string, feedback: 'liked' | 'disliked'): void {
    const stmt = this.db.prepare(`UPDATE chat_messages SET feedback = ? WHERE id = ?`);
    stmt.run(feedback, messageId);
  }

  clearMessages(): void {
    this.db.prepare(`DELETE FROM chat_messages`).run();
  }

  // --- Reminders ---
  listReminders(): ReminderRecord[] {
    const stmt = this.db.prepare(
      `SELECT id, title, due_at, notes, completed, created_at
       FROM reminders
       ORDER BY completed ASC, created_at DESC`
    );
    const rows = stmt.all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      dueAt: String(r.due_at),
      notes: String(r.notes ?? ''),
      completed: Boolean(r.completed),
      createdAt: Number(r.created_at),
    }));
  }

  createReminder(input: { title: string; dueAt: string; notes?: string }): ReminderRecord {
    const record: ReminderRecord = {
      id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: input.title.trim().slice(0, 180),
      dueAt: input.dueAt.trim().slice(0, 80),
      notes: (input.notes ?? '').trim().slice(0, 300),
      completed: false,
      createdAt: Date.now(),
    };
    const stmt = this.db.prepare(
      `INSERT INTO reminders (id, title, due_at, notes, completed, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    stmt.run(record.id, record.title, record.dueAt, record.notes, 0, record.createdAt);
    return record;
  }

  toggleReminder(id: string, completed: boolean): boolean {
    const res = this.db
      .prepare(`UPDATE reminders SET completed = ? WHERE id = ?`)
      .run(completed ? 1 : 0, id);
    return Number(res.changes) > 0;
  }

  deleteReminder(idOrTitle: string): { deleted: boolean; matchedTitle?: string } {
    const existing = this.db
      .prepare(`SELECT id, title FROM reminders WHERE id = ? OR LOWER(title) LIKE LOWER(?) LIMIT 1`)
      .get(idOrTitle, `%${idOrTitle}%`) as Record<string, unknown> | undefined;
    if (!existing) return { deleted: false };
    this.db.prepare(`DELETE FROM reminders WHERE id = ?`).run(String(existing.id));
    return { deleted: true, matchedTitle: String(existing.title) };
  }

  // --- Tasks ---
  listTasks(): TaskRecord[] {
    const stmt = this.db.prepare(
      `SELECT id, title, priority, completed, created_at, completed_at
       FROM tasks
       ORDER BY completed ASC, created_at DESC`
    );
    const rows = stmt.all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      priority:
        r.priority === 'high' || r.priority === 'low' ? r.priority : 'medium',
      completed: Boolean(r.completed),
      createdAt: Number(r.created_at),
      completedAt: r.completed_at ? Number(r.completed_at) : null,
    }));
  }

  createTask(input: { title: string; priority?: 'low' | 'medium' | 'high' }): TaskRecord {
    const priority =
      input.priority === 'high' || input.priority === 'low' ? input.priority : 'medium';
    const record: TaskRecord = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: input.title.trim().slice(0, 180),
      priority,
      completed: false,
      createdAt: Date.now(),
      completedAt: null,
    };
    this.db
      .prepare(
        `INSERT INTO tasks (id, title, priority, completed, created_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(record.id, record.title, record.priority, 0, record.createdAt, null);
    return record;
  }

  completeTask(idOrTitle: string, completed = true): { updated: boolean; matchedTitle?: string } {
    const existing = this.db
      .prepare(`SELECT id, title FROM tasks WHERE id = ? OR LOWER(title) LIKE LOWER(?) LIMIT 1`)
      .get(idOrTitle, `%${idOrTitle}%`) as Record<string, unknown> | undefined;
    if (!existing) return { updated: false };
    this.db
      .prepare(`UPDATE tasks SET completed = ?, completed_at = ? WHERE id = ?`)
      .run(completed ? 1 : 0, completed ? Date.now() : null, String(existing.id));
    return { updated: true, matchedTitle: String(existing.title) };
  }

  deleteTask(id: string): boolean {
    const res = this.db.prepare(`DELETE FROM tasks WHERE id = ?`).run(id);
    return Number(res.changes) > 0;
  }

  // --- Key-Value Preferences & Settings ---
  getKv<T>(key: string, fallback: T): T {
    const row = this.db
      .prepare(`SELECT value_json FROM memory_kv WHERE key = ?`)
      .get(key) as Record<string, unknown> | undefined;
    if (!row || typeof row.value_json !== 'string') return fallback;
    try {
      return JSON.parse(row.value_json) as T;
    } catch {
      return fallback;
    }
  }

  setKv(key: string, value: unknown): void {
    this.db
      .prepare(
        `INSERT INTO memory_kv (key, value_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
      )
      .run(key, JSON.stringify(value), Date.now());
  }

  getSettings(): AssistantSettingsRecord {
    const merged = {
      ...DEFAULT_ASSISTANT_SETTINGS,
      ...this.getKv<Partial<AssistantSettingsRecord>>('assistant_settings', {}),
    };
    const isLegacyEnvelope =
      merged.cadHeightMm > 155 ||
      merged.cadHeightMm < 105 ||
      merged.cadWidthMm > 115 ||
      merged.cadWidthMm < 75 ||
      merged.cadDepthMm > 105 ||
      merged.cadDepthMm < 65 ||
      merged.cadTargetWeightG > 400 ||
      merged.cadTargetWeightG < 250;
    if (isLegacyEnvelope) {
      merged.cadHeightMm = DEFAULT_ASSISTANT_SETTINGS.cadHeightMm;
      merged.cadWidthMm = DEFAULT_ASSISTANT_SETTINGS.cadWidthMm;
      merged.cadDepthMm = DEFAULT_ASSISTANT_SETTINGS.cadDepthMm;
      merged.cadTargetWeightG = DEFAULT_ASSISTANT_SETTINGS.cadTargetWeightG;
    }
    return merged;
  }

  saveSettings(patch: Partial<AssistantSettingsRecord>): AssistantSettingsRecord {
    const merged = { ...this.getSettings(), ...patch };
    this.setKv('assistant_settings', merged);
    return merged;
  }

  // --- Saved User Memory Notes ---
  listUserNotes(): UserMemoryNote[] {
    const rows = this.db
      .prepare(`SELECT id, note_key, note_value, updated_at FROM user_notes ORDER BY updated_at DESC`)
      .all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      key: String(r.note_key),
      value: String(r.note_value),
      updatedAt: Number(r.updated_at),
    }));
  }

  saveUserNote(key: string, value: string): UserMemoryNote {
    const cleanKey = key.trim().toLowerCase().slice(0, 64);
    const cleanVal = value.trim().slice(0, 260);
    const now = Date.now();
    const id = `note-${now}-${Math.random().toString(36).slice(2, 6)}`;
    this.db
      .prepare(
        `INSERT INTO user_notes (id, note_key, note_value, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(note_key) DO UPDATE SET note_value = excluded.note_value, updated_at = excluded.updated_at`
      )
      .run(id, cleanKey, cleanVal, now);
    const row = this.db
      .prepare(`SELECT id, note_key, note_value, updated_at FROM user_notes WHERE note_key = ?`)
      .get(cleanKey) as Record<string, unknown>;
    return {
      id: String(row.id),
      key: String(row.note_key),
      value: String(row.note_value),
      updatedAt: Number(row.updated_at),
    };
  }

  deleteUserNote(id: string): boolean {
    const res = this.db.prepare(`DELETE FROM user_notes WHERE id = ?`).run(id);
    return Number(res.changes) > 0;
  }

  clearAllMemory(): void {
    this.db.prepare(`DELETE FROM chat_messages`).run();
    this.db.prepare(`DELETE FROM reminders`).run();
    this.db.prepare(`DELETE FROM tasks`).run();
    this.db.prepare(`DELETE FROM user_notes`).run();
    this.db.prepare(`DELETE FROM memory_kv WHERE key = 'user_preferences'`).run();
  }

  close(): void {
    this.db.close();
  }
}

let sharedDb: MomoDatabase | null = null;

export function getMomoDb(): MomoDatabase {
  if (!sharedDb) {
    sharedDb = new MomoDatabase();
  }
  return sharedDb;
}

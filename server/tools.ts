import { Type, type FunctionDeclaration } from '@google/genai';
import type { MomoDatabase } from './db.ts';

export const ALLOWED_TOOL_NAMES = [
  'create_reminder',
  'list_reminders',
  'delete_reminder',
  'create_task',
  'list_tasks',
  'complete_task',
  'get_current_time',
  'get_current_date',
  'save_user_preference',
  'get_user_preferences',
  'search_knowledge_base',
  'summarize_text',
  'generate_study_plan',
] as const;

export type AllowedToolName = (typeof ALLOWED_TOOL_NAMES)[number];

/**
 * Consequential / mutating actions require explicit user confirmation before execution.
 */
export const CONFIRMATION_REQUIRED_TOOLS = new Set<AllowedToolName>([
  'create_reminder',
  'delete_reminder',
  'create_task',
  'complete_task',
  'save_user_preference',
]);

export interface PendingToolConfirmation {
  id: string;
  toolName: AllowedToolName;
  args: Record<string, unknown>;
  summary: string;
  riskLevel: 'low' | 'medium';
}

export interface ToolExecutionOutcome {
  toolName: AllowedToolName;
  status: 'executed' | 'confirmation_required' | 'rejected';
  result?: unknown;
  pendingConfirmation?: PendingToolConfirmation;
  error?: string;
}

const MOMO_KNOWLEDGE_BASE = [
  {
    topic: 'PocketBuddy AI Momo Robot Dimensions & Mass',
    content:
      'Conceptual compact mini AI companion robot: ~125 mm height (105–155 mm range), ~90 mm width (75–115 mm range), ~80 mm depth (65–105 mm range), target weight 250–400 g (360 g nominal conceptual mass, unvalidated).',
  },
  {
    topic: 'Compute & Embedded Architecture',
    content:
      'Conceptual dual-processor design pairing a Raspberry Pi Zero 2 W AI companion board with an ESP32-S3 real-time motion controller for head, arms, rounded mitten paws, articulated legs, and 60 fps OLED face display.',
  },
  {
    topic: 'Power & Dual Charging Architecture',
    content:
      'Conceptual 3.7V single-cell Li-Po battery pack (~1600 mAh / 5.92 Wh) protected by an inline BMS circuit, supporting rear 5V/2A USB-C wired charging and 5W Qi inductive wireless charging via the compact charging cradle. All displayed telemetry is simulated.',
  },
  {
    topic: 'Personalized Adaptive Gesture & Expression Learning',
    content:
      'Feedback-driven weighted preference scoring prototype that adapts Momo’s gesture intensity, animation speed, and preferred expressions/postures from user Like/Dislike ratings.',
  },
];

export function isAllowedToolName(name: string): name is AllowedToolName {
  return (ALLOWED_TOOL_NAMES as readonly string[]).includes(name);
}

export function buildToolConfirmationSummary(
  toolName: AllowedToolName,
  args: Record<string, unknown>
): string {
  switch (toolName) {
    case 'create_reminder':
      return `Create reminder "${String(args.title ?? 'Untitled')}" for ${String(args.due_at ?? 'soon')}`;
    case 'delete_reminder':
      return `Delete reminder matching "${String(args.reminder_id_or_title ?? '')}"`;
    case 'create_task':
      return `Add ${String(args.priority ?? 'medium')}-priority task "${String(args.title ?? 'Untitled')}"`;
    case 'complete_task':
      return `Mark task "${String(args.task_id_or_title ?? '')}" as completed`;
    case 'save_user_preference':
      return `Save memory note "${String(args.key ?? '')}": "${String(args.value ?? '')}"`;
    default:
      return `Run tool ${toolName}`;
  }
}

/**
 * Validates and executes a tool call. Mutating actions return `confirmation_required`
 * unless `confirmedByUser` is explicitly true.
 */
export function invokeAssistantTool(
  db: MomoDatabase,
  toolName: string,
  rawArgs: Record<string, unknown> | undefined,
  confirmedByUser = false
): ToolExecutionOutcome {
  if (!isAllowedToolName(toolName)) {
    return {
      toolName: 'list_tasks',
      status: 'rejected',
      error: `Tool "${toolName}" is not permitted.`,
    };
  }

  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  if (CONFIRMATION_REQUIRED_TOOLS.has(toolName) && !confirmedByUser) {
    const summary = buildToolConfirmationSummary(toolName, args);
    return {
      toolName,
      status: 'confirmation_required',
      pendingConfirmation: {
        id: `confirm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        toolName,
        args,
        summary,
        riskLevel: toolName === 'delete_reminder' ? 'medium' : 'low',
      },
      result: {
        status: 'awaiting_user_confirmation',
        message: `Waiting for user confirmation to: ${summary}`,
      },
    };
  }

  switch (toolName) {
    case 'create_reminder': {
      const title = String(args.title ?? '').trim();
      const dueAt = String(args.due_at ?? 'Today').trim();
      const notes = String(args.notes ?? '').trim();
      if (!title) {
        return { toolName, status: 'rejected', error: 'Reminder title is required.' };
      }
      const created = db.createReminder({ title, dueAt, notes });
      return { toolName, status: 'executed', result: { created } };
    }

    case 'list_reminders': {
      const reminders = db.listReminders();
      return { toolName, status: 'executed', result: { count: reminders.length, reminders } };
    }

    case 'delete_reminder': {
      const key = String(args.reminder_id_or_title ?? '').trim();
      if (!key) {
        return { toolName, status: 'rejected', error: 'Reminder ID or title is required.' };
      }
      const out = db.deleteReminder(key);
      return { toolName, status: 'executed', result: out };
    }

    case 'create_task': {
      const title = String(args.title ?? '').trim();
      const rawPrio = String(args.priority ?? 'medium').toLowerCase();
      const priority = rawPrio === 'high' || rawPrio === 'low' ? rawPrio : 'medium';
      if (!title) {
        return { toolName, status: 'rejected', error: 'Task title is required.' };
      }
      const created = db.createTask({ title, priority });
      return { toolName, status: 'executed', result: { created } };
    }

    case 'list_tasks': {
      const tasks = db.listTasks();
      return { toolName, status: 'executed', result: { count: tasks.length, tasks } };
    }

    case 'complete_task': {
      const key = String(args.task_id_or_title ?? '').trim();
      if (!key) {
        return { toolName, status: 'rejected', error: 'Task ID or title is required.' };
      }
      const out = db.completeTask(key, true);
      return { toolName, status: 'executed', result: out };
    }

    case 'get_current_time': {
      const now = new Date();
      return {
        toolName,
        status: 'executed',
        result: {
          localTime: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          iso: now.toISOString(),
        },
      };
    }

    case 'get_current_date': {
      const now = new Date();
      return {
        toolName,
        status: 'executed',
        result: {
          localDate: now.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          }),
          isoDate: now.toISOString().slice(0, 10),
        },
      };
    }

    case 'save_user_preference': {
      const key = String(args.key ?? '').trim();
      const value = String(args.value ?? '').trim();
      if (!key || !value) {
        return { toolName, status: 'rejected', error: 'Both preference key and value are required.' };
      }
      const saved = db.saveUserNote(key, value);
      return { toolName, status: 'executed', result: { saved } };
    }

    case 'get_user_preferences': {
      const notes = db.listUserNotes();
      const adaptivePrefs = db.getKv<Record<string, unknown>>('user_preferences', {});
      return { toolName, status: 'executed', result: { notes, adaptivePrefs } };
    }

    case 'search_knowledge_base': {
      const query = String(args.query ?? '').trim().toLowerCase();
      const matches = MOMO_KNOWLEDGE_BASE.filter(
        (item) =>
          !query ||
          item.topic.toLowerCase().includes(query) ||
          item.content.toLowerCase().includes(query)
      );
      const userNotes = db
        .listUserNotes()
        .filter(
          (n) =>
            !query || n.key.toLowerCase().includes(query) || n.value.toLowerCase().includes(query)
        );
      return { toolName, status: 'executed', result: { matches, userNotes } };
    }

    case 'summarize_text': {
      const text = String(args.text ?? '').trim();
      if (!text) {
        return { toolName, status: 'rejected', error: 'Text to summarize is required.' };
      }
      const sentences = text
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const keyPoints = sentences.slice(0, 3);
      return {
        toolName,
        status: 'executed',
        result: {
          originalWordCount: text.split(/\s+/).length,
          keyPoints,
        },
      };
    }

    case 'generate_study_plan': {
      const topic = String(args.topic ?? 'General Study').trim();
      const days = Math.max(1, Math.min(14, Number(args.days ?? 5) || 5));
      const dailyMinutes = Math.max(15, Math.min(240, Number(args.daily_minutes ?? 45) || 45));
      const phases = [
        'Core Concepts & Terminology',
        'Guided Examples & Active Recall',
        'Hands-On Practice Problems',
        'Error Review & Deep Dives',
        'Mock Quiz & Synthesis',
      ];
      const schedule = Array.from({ length: days }, (_, idx) => ({
        day: idx + 1,
        focus: phases[idx % phases.length],
        durationMinutes: dailyMinutes,
        goal: `Complete ${dailyMinutes} min focused sprint on ${topic} (${phases[idx % phases.length]})`,
      }));
      return { toolName, status: 'executed', result: { topic, days, dailyMinutes, schedule } };
    }
  }
}

/**
 * Gemini `@google/genai` FunctionDeclaration schemas for all 13 tools.
 */
export const GEMINI_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'create_reminder',
    description: 'Create a persistent local reminder for the user (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Short reminder title, e.g. Study ML notes' },
        due_at: { type: Type.STRING, description: 'When the reminder is due, e.g. Today at 7:00 PM' },
        notes: { type: Type.STRING, description: 'Optional extra notes' },
      },
      required: ['title', 'due_at'],
    },
  },
  {
    name: 'list_reminders',
    description: 'List all saved reminders from the persistent database.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        include_completed: { type: Type.BOOLEAN, description: 'Whether to include completed reminders' },
      },
    },
  },
  {
    name: 'delete_reminder',
    description: 'Delete a saved reminder by ID or title (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reminder_id_or_title: { type: Type.STRING, description: 'Reminder ID or partial title' },
      },
      required: ['reminder_id_or_title'],
    },
  },
  {
    name: 'create_task',
    description: 'Create a persistent to-do task for the user (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Task description' },
        priority: { type: Type.STRING, description: 'low, medium, or high' },
      },
      required: ['title'],
    },
  },
  {
    name: 'list_tasks',
    description: 'List all saved to-do tasks from the persistent database.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        include_completed: { type: Type.BOOLEAN, description: 'Include completed tasks' },
      },
    },
  },
  {
    name: 'complete_task',
    description: 'Mark a task as completed by ID or title (requires user confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        task_id_or_title: { type: Type.STRING, description: 'Task ID or partial title' },
      },
      required: ['task_id_or_title'],
    },
  },
  {
    name: 'get_current_time',
    description: 'Get the current server local time.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        format: { type: Type.STRING, description: 'Optional format preference' },
      },
    },
  },
  {
    name: 'get_current_date',
    description: 'Get today’s full date.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        format: { type: Type.STRING, description: 'Optional format preference' },
      },
    },
  },
  {
    name: 'save_user_preference',
    description: 'Save a persistent user preference or personal memory note (requires confirmation).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        key: { type: Type.STRING, description: 'Preference label, e.g. interaction_style' },
        value: { type: Type.STRING, description: 'Preference value to remember' },
      },
      required: ['key', 'value'],
    },
  },
  {
    name: 'get_user_preferences',
    description: 'Retrieve saved user preferences and memory notes from SQLite.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        scope: { type: Type.STRING, description: 'Optional scope filter' },
      },
    },
  },
  {
    name: 'search_knowledge_base',
    description: 'Search Momo’s hardware engineering specs and saved user notes.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Search keywords' },
      },
      required: ['query'],
    },
  },
  {
    name: 'summarize_text',
    description: 'Extract concise key points from a block of user notes or text.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: 'Source text to summarize' },
      },
      required: ['text'],
    },
  },
  {
    name: 'generate_study_plan',
    description: 'Build a structured multi-day study plan for a topic.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        topic: { type: Type.STRING, description: 'Subject or exam topic' },
        days: { type: Type.NUMBER, description: 'Number of study days (1-14)' },
        daily_minutes: { type: Type.NUMBER, description: 'Study minutes per day' },
      },
      required: ['topic'],
    },
  },
];

/**
 * OpenAI Responses API function tool definitions matching all 13 tools.
 */
export const OPENAI_RESPONSES_TOOLS = [
  {
    type: 'function' as const,
    name: 'create_reminder',
    description: 'Create a persistent local reminder for the user (requires user confirmation).',
    strict: false,
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short reminder title' },
        due_at: { type: 'string', description: 'When the reminder is due, e.g. Today at 7:00 PM' },
        notes: { type: 'string', description: 'Optional notes' },
      },
      required: ['title', 'due_at'],
    },
  },
  {
    type: 'function' as const,
    name: 'list_reminders',
    description: 'List all saved reminders from the persistent database.',
    strict: false,
    parameters: { type: 'object', properties: {} },
  },
  {
    type: 'function' as const,
    name: 'delete_reminder',
    description: 'Delete a saved reminder by ID or title (requires user confirmation).',
    strict: false,
    parameters: {
      type: 'object',
      properties: {
        reminder_id_or_title: { type: 'string', description: 'Reminder ID or partial title' },
      },
      required: ['reminder_id_or_title'],
    },
  },
  {
    type: 'function' as const,
    name: 'create_task',
    description: 'Create a persistent to-do task for the user (requires user confirmation).',
    strict: false,
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Task title' },
        priority: { type: 'string', enum: ['low', 'medium', 'high'] },
      },
      required: ['title'],
    },
  },
  {
    type: 'function' as const,
    name: 'list_tasks',
    description: 'List all saved to-do tasks from the persistent database.',
    strict: false,
    parameters: { type: 'object', properties: {} },
  },
  {
    type: 'function' as const,
    name: 'complete_task',
    description: 'Mark a task as completed (requires user confirmation).',
    strict: false,
    parameters: {
      type: 'object',
      properties: {
        task_id_or_title: { type: 'string', description: 'Task ID or partial title' },
      },
      required: ['task_id_or_title'],
    },
  },
  {
    type: 'function' as const,
    name: 'get_current_time',
    description: 'Get the current local time.',
    strict: false,
    parameters: { type: 'object', properties: {} },
  },
  {
    type: 'function' as const,
    name: 'get_current_date',
    description: 'Get today’s full date.',
    strict: false,
    parameters: { type: 'object', properties: {} },
  },
  {
    type: 'function' as const,
    name: 'save_user_preference',
    description: 'Save a persistent user preference or memory note (requires confirmation).',
    strict: false,
    parameters: {
      type: 'object',
      properties: {
        key: { type: 'string', description: 'Preference label' },
        value: { type: 'string', description: 'Preference value' },
      },
      required: ['key', 'value'],
    },
  },
  {
    type: 'function' as const,
    name: 'get_user_preferences',
    description: 'Retrieve saved user preferences and memory notes.',
    strict: false,
    parameters: { type: 'object', properties: {} },
  },
  {
    type: 'function' as const,
    name: 'search_knowledge_base',
    description: 'Search Momo’s hardware specs and saved user notes.',
    strict: false,
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
      },
      required: ['query'],
    },
  },
  {
    type: 'function' as const,
    name: 'summarize_text',
    description: 'Summarize a block of text into key points.',
    strict: false,
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text to summarize' },
      },
      required: ['text'],
    },
  },
  {
    type: 'function' as const,
    name: 'generate_study_plan',
    description: 'Generate a multi-day study schedule.',
    strict: false,
    parameters: {
      type: 'object',
      properties: {
        topic: { type: 'string', description: 'Study topic' },
        days: { type: 'number', description: 'Number of days (1-14)' },
        daily_minutes: { type: 'number', description: 'Minutes per day' },
      },
      required: ['topic'],
    },
  },
];

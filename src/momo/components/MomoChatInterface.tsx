import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  ListTodo,
  Loader2,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShieldAlert,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { MOMO_PERSONALITIES } from '../engines/UnifiedAIResponseEngine';
import type {
  AIProviderChoice,
  MomoChatMessage,
  MomoPendingConfirmation,
  MomoPersonality,
  MomoProviderStatus,
  MomoReminder,
  MomoTask,
} from '../types';

interface MomoChatInterfaceProps {
  messages: MomoChatMessage[];
  personality: MomoPersonality;
  provider: AIProviderChoice;
  providerStatus: MomoProviderStatus;
  isLoading: boolean;
  isSpeaking: boolean;
  isListening: boolean;
  voiceSupported: boolean;
  voiceError: string | null;
  muted: boolean;
  pendingConfirmations: MomoPendingConfirmation[];
  reminders: MomoReminder[];
  tasks: MomoTask[];
  onSelectPersonality: (p: MomoPersonality) => void;
  onSelectProvider: (p: AIProviderChoice) => void;
  onSendMessage: (text: string) => void;
  onStopResponse: () => void;
  onRegenerateLast: () => void;
  onClearChat: () => void;
  onToggleVoiceInput: () => void;
  onToggleMute: () => void;
  onRateMessage: (messageId: string, liked: boolean) => void;
  onConfirmTool: (confirmation: MomoPendingConfirmation) => void;
  onCancelTool: (confirmationId: string) => void;
  onCreateReminder: (title: string, dueAt: string) => void;
  onToggleReminder: (id: string, completed: boolean) => void;
  onDeleteReminder: (id: string) => void;
  onCreateTask: (title: string, priority: 'low' | 'medium' | 'high') => void;
  onToggleTask: (id: string, completed: boolean) => void;
  onDeleteTask: (id: string) => void;
  onOpenSettings: () => void;
}

const ASSISTANT_QUICK_PROMPTS = [
  'What is artificial intelligence?',
  'Explain machine learning',
  'Remind me to study at 7 PM',
  'What tasks do I have today?',
  'Create a 5-day robotics study plan',
  'Tell me a joke',
];

export const MomoChatInterface: React.FC<MomoChatInterfaceProps> = ({
  messages,
  personality,
  provider,
  providerStatus,
  isLoading,
  isSpeaking,
  isListening,
  voiceSupported,
  voiceError,
  muted,
  pendingConfirmations,
  reminders,
  tasks,
  onSelectPersonality,
  onSelectProvider,
  onSendMessage,
  onStopResponse,
  onRegenerateLast,
  onClearChat,
  onToggleVoiceInput,
  onToggleMute,
  onRateMessage,
  onConfirmTool,
  onCancelTool,
  onCreateReminder,
  onToggleReminder,
  onDeleteReminder,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onOpenSettings,
}) => {
  const [draft, setDraft] = useState('');
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showOrganizer, setShowOrganizer] = useState(false);
  const [newReminderTitle, setNewReminderTitle] = useState('');
  const [newReminderDue, setNewReminderDue] = useState('Today 7:00 PM');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isLoading, pendingConfirmations.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isLoading) return;
    onSendMessage(cleaned);
    setDraft('');
  };

  const handleCopy = (msg: MomoChatMessage) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(msg.text).catch(() => {});
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1500);
    }
  };

  // Determine honest live connection indicator
  const hasAnyConfigured = providerStatus.geminiConfigured || providerStatus.openaiConfigured;
  const activeSelectedConfigured =
    provider === 'gemini'
      ? providerStatus.geminiConfigured
      : provider === 'openai'
        ? providerStatus.openaiConfigured
        : hasAnyConfigured;

  const statusBadge = !providerStatus.statusLoaded
    ? {
        label: 'Checking Gemini...',
        tone: 'border-white/15 bg-white/5 text-slate-300',
      }
    : providerStatus.verifiedProvider
      ? {
          label: `Connected to ${providerStatus.verifiedProvider === 'openai' ? 'OpenAI' : 'Gemini'}`,
          tone: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
        }
      : activeSelectedConfigured
        ? {
            label:
              provider === 'openai'
                ? 'OpenAI Ready'
                : provider === 'gemini'
                  ? 'Default Key Ready'
                  : providerStatus.recommendedProvider === 'openai'
                    ? 'Auto → OpenAI'
                    : 'Default Key Ready',
            tone: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200 whitespace-nowrap',
          }
        : {
            label: 'API Key Not Configured',
            tone: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
          };

  const lastUserMessageIndex = [...messages].reverse().findIndex((m) => m.sender === 'user');
  const canRegenerate = lastUserMessageIndex !== -1 && !isLoading;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Top Bar: Real AI Provider Switcher + Honest Status + Voice/Organizer Controls */}
      <div className="border-b border-white/10 bg-[#121826] px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <select
              aria-label="AI Provider"
              value={provider}
              onChange={(e) => onSelectProvider(e.target.value as AIProviderChoice)}
              className="rounded-md border border-white/15 bg-[#0b101b] px-2 py-1 text-[11px] font-medium text-white outline-none focus:border-cyan-400"
            >
              <option value="gemini">Gemini (Default)</option>
              <option value="auto">Auto AI</option>
              <option value="openai">OpenAI</option>
            </select>

            <button
              type="button"
              onClick={onOpenSettings}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono-tech text-[10px] font-medium transition-colors hover:brightness-110 ${statusBadge.tone}`}
              title="Open AI Provider Settings & Connection Test"
            >
              {providerStatus.verifiedProvider ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : providerStatus.statusLoaded && !activeSelectedConfigured ? (
                <AlertCircle className="h-3 w-3" />
              ) : null}
              <span>{statusBadge.label}</span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowOrganizer((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition-colors ${
                showOrganizer
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                  : 'border-white/15 bg-[#0f1522] text-slate-300 hover:text-white'
              }`}
              title="Reminders & Tasks stored in SQLite"
            >
              <ListTodo className="h-3 w-3" />
              <span>{reminders.length + tasks.length}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute Voice' : 'Mute Voice'}
              className={`rounded-md border p-1 transition-colors ${
                muted
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                  : 'border-white/15 bg-[#0f1522] text-slate-300 hover:text-white'
              }`}
              title={muted ? 'Unmute TTS & Sound' : 'Mute TTS & Sound'}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onClearChat}
              aria-label="Clear Chat History"
              className="rounded-md border border-white/15 bg-[#0f1522] p-1 text-slate-400 transition-colors hover:border-rose-400/50 hover:text-rose-200"
              title="Clear Chat History"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Personality Mode Strip */}
        <div className="mt-2 flex flex-wrap gap-1">
          {MOMO_PERSONALITIES.map((p) => {
            const active = personality === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPersonality(p.id)}
                className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                    : 'border-white/10 bg-[#0d1320] text-slate-400 hover:border-white/25 hover:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {providerStatus.statusLoaded && !activeSelectedConfigured && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-amber-100">
            <span>
              Selected AI provider key is not set on server. Switch to{' '}
              <strong className="text-cyan-200">Gemini (Default)</strong> or configure{' '}
              <code className="font-mono-tech">OPENAI_API_KEY</code> in Settings &gt; Secrets.
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-300/40 bg-amber-500/20 px-2 py-0.5 font-medium text-amber-100 hover:bg-amber-500/30"
            >
              <Settings className="h-2.5 w-2.5" />
              Check
            </button>
          </div>
        )}
      </div>

      {/* Collapsible SQLite Reminders & Tasks Drawer */}
      {showOrganizer && (
        <div className="max-h-56 space-y-2.5 overflow-y-auto border-b border-white/10 bg-[#0d1320] px-3.5 py-2.5 text-[11px]">
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              <span className="inline-flex items-center gap-1">
                <Bell className="h-3 w-3" /> Reminders ({reminders.length})
              </span>
              <span className="font-mono-tech text-[9px] text-slate-500">SQLite</span>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newReminderTitle.trim()) return;
                onCreateReminder(newReminderTitle.trim(), newReminderDue.trim() || 'Today');
                setNewReminderTitle('');
              }}
              className="mb-1.5 flex gap-1"
            >
              <input
                type="text"
                value={newReminderTitle}
                onChange={(e) => setNewReminderTitle(e.target.value)}
                placeholder="New reminder..."
                className="min-w-0 flex-1 rounded border border-white/15 bg-[#121928] px-2 py-1 text-[11px] text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                value={newReminderDue}
                onChange={(e) => setNewReminderDue(e.target.value)}
                placeholder="Time"
                className="w-24 rounded border border-white/15 bg-[#121928] px-2 py-1 text-[11px] text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                aria-label="Add Reminder"
                className="rounded border border-cyan-400/40 bg-cyan-500/15 px-2 text-cyan-200 hover:bg-cyan-500/25"
              >
                <Plus className="h-3 w-3" />
              </button>
            </form>
            {reminders.length === 0 ? (
              <p className="text-[10px] text-slate-500">No reminders saved yet.</p>
            ) : (
              <div className="space-y-1">
                {reminders.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-2 rounded border border-white/10 bg-[#121826] px-2 py-1"
                  >
                    <label className="flex min-w-0 items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={r.completed}
                        onChange={(e) => onToggleReminder(r.id, e.target.checked)}
                        className="accent-cyan-400"
                      />
                      <span
                        className={`truncate ${r.completed ? 'text-slate-500 line-through' : 'text-slate-200'}`}
                      >
                        {r.title}
                      </span>
                      <span className="shrink-0 font-mono-tech text-[9px] text-cyan-300/80">
                        {r.dueAt}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(r.id)}
                      aria-label={`Delete reminder ${r.title}`}
                      className="text-slate-500 hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-white/10 pt-2">
            <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-amber-300">
              <span className="inline-flex items-center gap-1">
                <ListTodo className="h-3 w-3" /> Tasks ({tasks.length})
              </span>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTaskTitle.trim()) return;
                onCreateTask(newTaskTitle.trim(), 'medium');
                setNewTaskTitle('');
              }}
              className="mb-1.5 flex gap-1"
            >
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="New task..."
                className="min-w-0 flex-1 rounded border border-white/15 bg-[#121928] px-2 py-1 text-[11px] text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                aria-label="Add Task"
                className="rounded border border-amber-400/40 bg-amber-500/15 px-2 text-amber-200 hover:bg-amber-500/25"
              >
                <Plus className="h-3 w-3" />
              </button>
            </form>
            {tasks.length === 0 ? (
              <p className="text-[10px] text-slate-500">No tasks saved yet.</p>
            ) : (
              <div className="space-y-1">
                {tasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded border border-white/10 bg-[#121826] px-2 py-1"
                  >
                    <label className="flex min-w-0 items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={t.completed}
                        onChange={(e) => onToggleTask(t.id, e.target.checked)}
                        className="accent-amber-400"
                      />
                      <span
                        className={`truncate ${t.completed ? 'text-slate-500 line-through' : 'text-slate-200'}`}
                      >
                        {t.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(t.id)}
                      aria-label={`Delete task ${t.title}`}
                      className="text-slate-500 hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Messages Feed */}
      <div className="cad-scroll flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
        {messages.map((msg, idx) => {
          const isUser = msg.sender === 'user';
          const showPlan = expandedPlanId === msg.id;
          const isLastMomo = !isUser && idx === messages.length - 1;

          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[94%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                  isUser
                    ? 'rounded-br-sm bg-cyan-500/20 text-cyan-50 ring-1 ring-cyan-400/35'
                    : msg.isError
                      ? 'rounded-bl-sm border border-amber-400/40 bg-amber-500/10 text-amber-100'
                      : 'rounded-bl-sm border border-white/10 bg-[#171f30] text-slate-100'
                }`}
              >
                {!isUser && (
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10px]">
                    <span className="font-mono-tech font-semibold uppercase tracking-wide text-cyan-300">
                      {msg.provider
                        ? `${msg.provider.toUpperCase()} · ${msg.model ?? ''}`
                        : msg.isError
                          ? 'PROVIDER STATUS'
                          : 'MOMO'}
                    </span>
                    {msg.plan && (
                      <span className="font-mono-tech text-[9px] text-slate-400">
                        {msg.plan.emotion} · {msg.plan.gesture}
                      </span>
                    )}
                  </div>
                )}

                <div className="whitespace-pre-wrap break-words">{msg.text}</div>

                {msg.setupInstructions && (
                  <p className="mt-2 rounded-lg border border-amber-400/30 bg-black/25 px-2.5 py-1.5 text-[11px] text-amber-200/90">
                    {msg.setupInstructions}
                  </p>
                )}

                {msg.toolEvents && msg.toolEvents.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {msg.toolEvents.map((ev, eIdx) => (
                      <div
                        key={`${msg.id}-ev-${eIdx}`}
                        className="flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0d1320] px-2 py-1 text-[10px] text-slate-300"
                      >
                        <Wrench className="h-3 w-3 shrink-0 text-cyan-300" />
                        <span className="font-mono-tech text-cyan-200">{ev.toolName}</span>
                        <span className="truncate text-slate-400">— {ev.summary}</span>
                      </div>
                    ))}
                  </div>
                )}

                {!isUser && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg)}
                        className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-white/10 hover:text-white"
                        title="Copy response"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-2.5 w-2.5 text-emerald-300" />
                        ) : (
                          <Copy className="h-2.5 w-2.5" />
                        )}
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>

                      {isLastMomo && canRegenerate && (
                        <button
                          type="button"
                          onClick={onRegenerateLast}
                          className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-white/10 hover:text-white"
                          title="Regenerate last answer"
                        >
                          <RefreshCw className="h-2.5 w-2.5" />
                          <span>Retry</span>
                        </button>
                      )}

                      {msg.plan && (
                        <button
                          type="button"
                          onClick={() => setExpandedPlanId(showPlan ? null : msg.id)}
                          className="inline-flex items-center gap-0.5 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono-tech text-[9px] text-slate-400 hover:text-cyan-200"
                        >
                          <Code2 className="h-2.5 w-2.5" />
                          <span>Plan</span>
                          {showPlan ? (
                            <ChevronUp className="h-2.5 w-2.5" />
                          ) : (
                            <ChevronDown className="h-2.5 w-2.5" />
                          )}
                        </button>
                      )}
                    </div>

                    {msg.plan && !msg.isError && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onRateMessage(msg.id, true)}
                          aria-label="Like Momo response"
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                            msg.feedback === 'liked'
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:border-emerald-400/50 hover:text-emerald-200'
                          }`}
                        >
                          <ThumbsUp className="h-2.5 w-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRateMessage(msg.id, false)}
                          aria-label="Dislike Momo response"
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                            msg.feedback === 'disliked'
                              ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:border-rose-400/50 hover:text-rose-200'
                          }`}
                        >
                          <ThumbsDown className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {showPlan && msg.plan && (
                  <pre className="mt-2 overflow-x-auto rounded-lg border border-white/10 bg-[#0b101b] p-2 font-mono-tech text-[9.5px] leading-snug text-cyan-200">
                    {JSON.stringify(
                      {
                        emotion: msg.plan.emotion,
                        face_expression: msg.plan.face_expression,
                        sound_effect: msg.plan.sound_effect,
                        gesture: msg.plan.gesture,
                        head_action: msg.plan.head_action,
                        tail_action: msg.plan.tail_action,
                        provider: msg.provider,
                        model: msg.model,
                      },
                      null,
                      2
                    )}
                  </pre>
                )}
              </div>
            </div>
          );
        })}

        {/* Pending Tool Confirmation Dialog Cards */}
        {pendingConfirmations.map((conf) => (
          <div
            key={conf.id}
            className="rounded-xl border border-amber-400/50 bg-amber-500/15 p-3 text-xs text-amber-100"
          >
            <div className="flex items-center gap-1.5 font-semibold text-amber-200">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Confirm Assistant Action</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-amber-50/90">{conf.summary}</p>
            <div className="mt-1 font-mono-tech text-[10px] text-amber-300/90">
              Tool: {conf.toolName}
            </div>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => onConfirmTool(conf)}
                className="flex-1 rounded-lg bg-emerald-500 py-1.5 text-[11px] font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Confirm &amp; Execute
              </button>
              <button
                type="button"
                onClick={() => onCancelTool(conf.id)}
                className="flex-1 rounded-lg border border-white/20 bg-[#0f1522] py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
            </div>
          </div>
        ))}

        {/* Live AI Thinking / Typing Indicator */}
        {isLoading && (
          <div className="flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-100">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" />
            <span>Momo is thinking with real AI...</span>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Quick Assistant Prompts */}
      <div className="border-t border-white/10 bg-[#101624] px-3 py-2">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {ASSISTANT_QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isLoading}
              onClick={() => onSendMessage(prompt)}
              className="shrink-0 rounded-md border border-white/10 bg-[#182134] px-2 py-1 text-[10px] text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-100 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form + Voice Input + Stop Button */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-white/10 bg-[#0d121d] p-3"
      >
        {voiceError && (
          <div className="mb-1.5 text-[10px] text-amber-300">{voiceError}</div>
        )}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleVoiceInput}
            aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
            title={
              voiceSupported
                ? isListening
                  ? 'Stop Listening'
                  : 'Speak to Momo (Web Speech API)'
                : 'Browser SpeechRecognition not supported — type instead'
            }
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              isListening
                ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                : voiceSupported
                  ? 'border-white/15 bg-[#151c2c] text-slate-200 hover:border-cyan-400/60 hover:text-cyan-200'
                  : 'border-white/10 bg-[#121824] text-slate-500'
            }`}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={isListening ? 'Listening... speak now' : 'Ask Momo anything...'}
            aria-label="Message PocketBuddy AI Momo"
            className="h-9 min-w-0 flex-1 rounded-xl border border-white/15 bg-[#151c2c] px-3 text-xs text-white placeholder-slate-400 outline-none focus:border-cyan-400"
          />

          {isLoading || isSpeaking ? (
            <button
              type="button"
              onClick={onStopResponse}
              aria-label="Stop AI response or speech"
              title="Stop response / interrupt speech"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-rose-500 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-400"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message to Momo"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-cyan-400 px-3 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

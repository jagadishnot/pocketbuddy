import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  AIProviderChoice,
  MomoAssistantSettings,
  MomoMemoryNote,
  MomoProviderStatus,
} from '../types';

interface SettingsMemoryPanelProps {
  settings: MomoAssistantSettings;
  providerStatus: MomoProviderStatus;
  memoryNotes: MomoMemoryNote[];
  remindersCount: number;
  tasksCount: number;
  messagesCount: number;
  testingConnection: boolean;
  onUpdateSettings: (patch: Partial<MomoAssistantSettings>) => void;
  onTestConnection: (provider?: AIProviderChoice) => void;
  onAddMemoryNote: (key: string, value: string) => void;
  onDeleteMemoryNote: (id: string) => void;
  onClearChatHistory: () => void;
  onClearAllMemory: () => void;
}

export const SettingsMemoryPanel: React.FC<SettingsMemoryPanelProps> = ({
  settings,
  providerStatus,
  memoryNotes,
  remindersCount,
  tasksCount,
  messagesCount,
  testingConnection,
  onUpdateSettings,
  onTestConnection,
  onAddMemoryNote,
  onDeleteMemoryNote,
  onClearChatHistory,
  onClearAllMemory,
}) => {
  const [noteKey, setNoteKey] = useState('');
  const [noteValue, setNoteValue] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteKey.trim() || !noteValue.trim()) return;
    onAddMemoryNote(noteKey.trim(), noteValue.trim());
    setNoteKey('');
    setNoteValue('');
  };

  return (
    <div className="cad-scroll flex-1 space-y-4 overflow-y-auto p-4">
      {/* Real AI Provider Selector & Server Status */}
      <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
            AI Provider Configuration
          </h2>
          <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            Server-Side Keys Only
          </span>
        </div>

        {/* Provider Switcher */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'gemini', label: 'Gemini (Default)' },
              { id: 'auto', label: 'Auto Select' },
              { id: 'openai', label: 'OpenAI' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdateSettings({ provider: opt.id })}
              className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                settings.provider === opt.id
                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                  : 'border-white/10 bg-[#0f1522] text-slate-300 hover:border-white/25'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Honest Server Environment Key Detection */}
        <div className="mt-3 space-y-1.5 rounded-lg border border-white/10 bg-[#0c121e] p-2.5 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Google Gemini (Default Key)</span>
            <span
              className={`inline-flex items-center gap-1 font-mono-tech text-[10px] font-semibold ${
                providerStatus.geminiConfigured ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {providerStatus.geminiConfigured ? (
                <>
                  <CheckCircle2 className="h-3 w-3" /> Default Key Active
                </>
              ) : (
                <>
                  <XCircle className="h-3 w-3" /> Not Configured
                </>
              )}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-300">OpenAI (`OPENAI_API_KEY`)</span>
            <span
              className={`inline-flex items-center gap-1 font-mono-tech text-[10px] font-semibold ${
                providerStatus.openaiConfigured ? 'text-emerald-300' : 'text-slate-400'
              }`}
            >
              {providerStatus.openaiConfigured ? (
                <>
                  <CheckCircle2 className="h-3 w-3" /> Configured
                </>
              ) : (
                <>Optional (Not Set)</>
              )}
            </span>
          </div>
          {!providerStatus.geminiConfigured && (
            <p className="border-t border-white/10 pt-1.5 text-[10px] leading-relaxed text-slate-400">
              API secrets are managed securely on the server via <strong>Settings &gt; Secrets</strong>{' '}
              or server environment variables and are never entered or stored in the browser.
            </p>
          )}
        </div>

        {/* Model Selection */}
        <div className="mt-3 space-y-2.5">
          <label className="block">
            <span className="mb-1 block text-[11px] text-slate-300">Google Gemini Model</span>
            <select
              value={settings.geminiModel}
              onChange={(e) => onUpdateSettings({ geminiModel: e.target.value })}
              className="w-full rounded-lg border border-white/15 bg-[#0b101b] px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
            >
              {providerStatus.availableGeminiModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] text-slate-300">
              OpenAI Responses API Model
            </span>
            <select
              value={settings.openaiModel}
              onChange={(e) => onUpdateSettings({ openaiModel: e.target.value })}
              className="w-full rounded-lg border border-white/15 bg-[#0b101b] px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
            >
              {providerStatus.availableOpenAIModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] text-slate-300">Assistant Response Style</span>
            <select
              value={settings.responseStyle}
              onChange={(e) =>
                onUpdateSettings({
                  responseStyle: e.target.value as MomoAssistantSettings['responseStyle'],
                })
              }
              className="w-full rounded-lg border border-white/15 bg-[#0b101b] px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
            >
              <option value="cute_companion">Cute Monkey Companion (Friendly &amp; Accurate)</option>
              <option value="concise_engineer">Concise Robotics Engineer</option>
              <option value="study_coach">Structured Study Coach</option>
            </select>
          </label>

          <label className="block">
            <div className="mb-1 flex justify-between text-[11px] text-slate-300">
              <span>OpenAI Temperature</span>
              <span className="font-mono-tech text-cyan-300">
                {settings.temperature.toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.3}
              step={0.1}
              value={settings.temperature}
              onChange={(e) => onUpdateSettings({ temperature: Number(e.target.value) })}
              className="cad-range w-full"
            />
          </label>
        </div>

        {/* Live Test Connection Button */}
        <div className="mt-3">
          <button
            type="button"
            disabled={testingConnection}
            onClick={() => onTestConnection(settings.provider)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-60"
          >
            {testingConnection ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>
              {testingConnection
                ? 'Testing Live API Connection...'
                : `Test ${settings.provider === 'auto' ? 'Active' : settings.provider.toUpperCase()} Connection`}
            </span>
          </button>

          {providerStatus.verifiedProvider && (
            <div className="mt-2 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-2 text-[11px] text-emerald-200">
              <strong>
                Connected to {providerStatus.verifiedProvider === 'openai' ? 'OpenAI' : 'Gemini'}
              </strong>{' '}
              ({providerStatus.verifiedModel})
              {typeof providerStatus.lastTestLatencyMs === 'number' &&
                ` · ${providerStatus.lastTestLatencyMs} ms`}
            </div>
          )}

          {providerStatus.lastTestError && (
            <div className="mt-2 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-2 text-[11px] text-rose-200">
              {providerStatus.lastTestError}
            </div>
          )}
        </div>
      </section>

      {/* Persistent SQLite Memory Settings */}
      <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5 text-cyan-300" />
            <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
              Memory Settings (SQLite)
            </h2>
          </div>
          <span className="font-mono-tech text-[10px] text-slate-400">Persistent DB</span>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg border border-white/10 bg-[#0d1320] p-2">
            <div className="font-mono-tech text-sm font-semibold text-white">{messagesCount}</div>
            <div className="text-[10px] text-slate-400">Messages</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0d1320] p-2">
            <div className="font-mono-tech text-sm font-semibold text-cyan-300">
              {remindersCount}
            </div>
            <div className="text-[10px] text-slate-400">Reminders</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0d1320] p-2">
            <div className="font-mono-tech text-sm font-semibold text-amber-300">{tasksCount}</div>
            <div className="text-[10px] text-slate-400">Tasks</div>
          </div>
        </div>

        {/* Saved Personal Memory Notes */}
        <form onSubmit={handleSaveNote} className="mt-3 space-y-1.5">
          <div className="text-[11px] font-medium text-slate-300">Saved Personal Memory Notes</div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={noteKey}
              onChange={(e) => setNoteKey(e.target.value)}
              placeholder="Key (e.g. major)"
              className="w-28 rounded-lg border border-white/15 bg-[#0b101b] px-2 py-1.5 text-[11px] text-white placeholder-slate-500 outline-none focus:border-cyan-400"
            />
            <input
              type="text"
              value={noteValue}
              onChange={(e) => setNoteValue(e.target.value)}
              placeholder="Value (e.g. Robotics)"
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#0b101b] px-2 py-1.5 text-[11px] text-white placeholder-slate-500 outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              aria-label="Save Memory Note"
              className="inline-flex items-center justify-center rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-2 text-cyan-200 hover:bg-cyan-500/25"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>

        <div className="mt-2 space-y-1.5">
          {memoryNotes.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              No personal memory notes saved yet. Momo only remembers items explicitly stored here.
            </p>
          ) : (
            memoryNotes.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0d1320] px-2.5 py-1.5 text-[11px]"
              >
                <div className="min-w-0">
                  <span className="font-mono-tech text-cyan-300">{n.key}: </span>
                  <span className="text-slate-200">{n.value}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteMemoryNote(n.id)}
                  aria-label={`Delete memory ${n.key}`}
                  className="text-slate-400 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Data Deletion Controls */}
        <div className="mt-3 space-y-1.5 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={onClearChatHistory}
            className="w-full rounded-lg border border-white/15 bg-[#0f1522] py-1.5 text-xs font-medium text-slate-300 hover:border-amber-400/50 hover:text-amber-200"
          >
            Clear Conversation History
          </button>

          {!confirmClearAll ? (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="w-full rounded-lg border border-rose-400/30 bg-rose-500/10 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
            >
              Clear All Saved Memory &amp; Data
            </button>
          ) : (
            <div className="rounded-lg border border-rose-400/50 bg-rose-500/15 p-2.5">
              <p className="text-[11px] text-rose-100">
                Delete all chat messages, reminders, tasks, and memory notes from SQLite?
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllMemory();
                    setConfirmClearAll(false);
                  }}
                  className="flex-1 rounded-md bg-rose-500 py-1 text-[11px] font-semibold text-white hover:bg-rose-400"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="flex-1 rounded-md border border-white/15 bg-[#0f1522] py-1 text-[11px] text-slate-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Code2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { QUICK_CONVERSATION_PROMPTS } from '../engine/AIActionMapper';
import { serializeActionPayload } from '../engine/EmotionEngine';
import { IDLE_MODE_SPECS } from '../engine/IdleBehaviorController';
import { SOUND_EFFECT_CATALOG } from '../engine/SoundManager';
import type {
  AIActionCommand,
  IdleMode,
  ReminderItem,
  SoundEffectId,
  VoiceStyle,
} from '../types/robot';

interface CompanionPanelProps {
  activeCommand: AIActionCommand | null;
  isSpeaking: boolean;
  isListeningMic: boolean;
  micMessage: string | null;
  voiceStyle: VoiceStyle;
  voiceVolume: number;
  soundVolume: number;
  soundMuted: boolean;
  sfxEnabled: boolean;
  soundProfile: VoiceStyle;
  idleMode: IdleMode;
  autonomousMovements: boolean;
  autonomousSounds: boolean;
  reminders: ReminderItem[];
  onSendMessage: (text: string) => void;
  onToggleMic: () => void;
  onSetVoiceStyle: (style: VoiceStyle) => void;
  onSetVoiceVolume: (vol: number) => void;
  onSetSoundVolume: (vol: number) => void;
  onToggleMute: () => void;
  onToggleSfx: () => void;
  onSetSoundProfile: (profile: VoiceStyle) => void;
  onPlaySoundEffect: (sfx: SoundEffectId) => void;
  onSetIdleMode: (mode: IdleMode) => void;
  onToggleAutonomousMovements: () => void;
  onToggleAutonomousSounds: () => void;
  onTriggerReminder: (reminder: ReminderItem) => void;
  onCompleteReminder: (reminderId: string) => void;
  onAddReminder: (title: string, urgent: boolean) => void;
}

type CompanionSubTab = 'ai' | 'sound' | 'reminders';

const VOICE_STYLES: { id: VoiceStyle; label: string }[] = [
  { id: 'cute', label: 'Cute' },
  { id: 'funny', label: 'Funny' },
  { id: 'calm', label: 'Calm' },
  { id: 'professional', label: 'Pro' },
  { id: 'robotic', label: 'Robotic' },
];

export const CompanionPanel: React.FC<CompanionPanelProps> = (props) => {
  const {
    activeCommand,
    isSpeaking,
    isListeningMic,
    micMessage,
    voiceStyle,
    voiceVolume,
    soundVolume,
    soundMuted,
    sfxEnabled,
    soundProfile,
    idleMode,
    autonomousMovements,
    autonomousSounds,
    reminders,
    onSendMessage,
    onToggleMic,
    onSetVoiceStyle,
    onSetVoiceVolume,
    onSetSoundVolume,
    onToggleMute,
    onToggleSfx,
    onSetSoundProfile,
    onPlaySoundEffect,
    onSetIdleMode,
    onToggleAutonomousMovements,
    onToggleAutonomousSounds,
    onTriggerReminder,
    onCompleteReminder,
    onAddReminder,
  } = props;

  const [subTab, setSubTab] = useState<CompanionSubTab>('ai');
  const [promptInput, setPromptInput] = useState('');
  const [showJson, setShowJson] = useState(true);
  const [newReminderText, setNewReminderText] = useState('');
  const [newReminderUrgent, setNewReminderUrgent] = useState(false);

  const serializedJson = useMemo(() => {
    if (!activeCommand) return null;
    return JSON.stringify(serializeActionPayload(activeCommand), null, 2);
  }, [activeCommand]);

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promptInput.trim();
    if (!cleaned) return;
    onSendMessage(cleaned);
    setPromptInput('');
  };

  const handleReminderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newReminderText.trim();
    if (!cleaned) return;
    onAddReminder(cleaned, newReminderUrgent);
    setNewReminderText('');
    setNewReminderUrgent(false);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Sub-tab Switcher */}
      <div className="px-3 pt-2.5 pb-2 border-b border-slate-800/80 grid grid-cols-3 gap-1">
        {(
          [
            { id: 'ai', label: 'AI & Voice' },
            { id: 'sound', label: 'Sound & Idle' },
            { id: 'reminders', label: 'Reminders' },
          ] as { id: CompanionSubTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`px-2 py-1.5 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              subTab === tab.id
                ? 'bg-sky-500/20 text-sky-200 border border-sky-400/60'
                : 'bg-[#151c2c] text-slate-400 border border-slate-800 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto cad-scroll p-3.5 space-y-4">
        {/* SUB-TAB 1: AI CONVERSATION, VOICE & STRUCTURED JSON */}
        {subTab === 'ai' && (
          <>
            {/* Interactive Text & Mic Input */}
            <form onSubmit={handlePromptSubmit} className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="ai-prompt-input" className="text-[11px] font-medium text-slate-300">
                  Talk to PocketBuddy AI
                </label>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={soundMuted ? 'Unmute Audio' : 'Mute Audio'}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                >
                  {soundMuted ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                      <span>Muted</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                      <span>Audio On</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  id="ai-prompt-input"
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Say Hello, ask 2 + 2, tell a joke..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-[#0b0f17] border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={onToggleMic}
                  aria-label={isListeningMic ? 'Stop Voice Input' : 'Start Voice Input'}
                  title="Voice Input (Speech-to-Text)"
                  className={`p-1.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
                    isListeningMic
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                      : 'bg-[#151c2c] border-slate-700 text-slate-300 hover:text-white hover:border-sky-400'
                  }`}
                >
                  {isListeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <button
                  type="submit"
                  aria-label="Send Message"
                  className="p-1.5 rounded-md bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              {micMessage && (
                <p className="text-[11px] text-amber-300/90 leading-snug">{micMessage}</p>
              )}
            </form>

            {/* Quick Conversational Triggers */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-400">
                Quick Emotional Reactions
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CONVERSATION_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onSendMessage(q)}
                    className="px-2 py-1 rounded bg-[#151c2c] border border-slate-800 hover:border-sky-500/60 text-[11px] text-slate-200 hover:text-white transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Voice Style & Volume */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-300">Voice Personality</span>
                <span className="text-[10px] font-mono-tech text-sky-400">
                  {isSpeaking ? 'Speaking' : voiceStyle}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {VOICE_STYLES.map((vs) => (
                  <button
                    key={vs.id}
                    type="button"
                    onClick={() => onSetVoiceStyle(vs.id)}
                    className={`py-1 px-1 rounded text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      voiceStyle === vs.id
                        ? 'bg-sky-500/25 text-sky-200 border border-sky-400/70'
                        : 'bg-[#151c2c] text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {vs.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="voice-vol-slider" className="text-[11px] text-slate-400 w-16 shrink-0">
                  Voice Vol
                </label>
                <input
                  id="voice-vol-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(voiceVolume * 100)}
                  onChange={(e) => onSetVoiceVolume(Number(e.target.value) / 100)}
                  className="cad-range flex-1"
                />
                <span className="font-mono-tech text-[11px] text-slate-300 w-8 text-right">
                  {Math.round(voiceVolume * 100)}%
                </span>
              </div>
            </div>

            {/* Structured AI Action JSON Inspector */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <button
                type="button"
                onClick={() => setShowJson((prev) => !prev)}
                className="w-full flex items-center justify-between text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-sky-400" />
                  <span>Structured Action JSON</span>
                </span>
                <span className="text-slate-500">{showJson ? 'Hide' : 'Show'}</span>
              </button>

              {showJson && (
                <pre
                  data-testid="ai-action-json"
                  className="p-2.5 rounded-md bg-[#0b0f17] border border-slate-800 font-mono-tech text-[10px] text-sky-200/90 whitespace-pre-wrap break-words leading-relaxed select-text"
                >
                  {serializedJson ??
                    JSON.stringify(
                      {
                        emotion: 'happy',
                        face_expression: 'happy',
                        gesture: 'idle',
                        head_action: 'idle',
                        mouth_animation: 'smile',
                      },
                      null,
                      2
                    )}
                </pre>
              )}
            </div>
          </>
        )}

        {/* SUB-TAB 2: SOUND ENGINE & AUTONOMOUS IDLE BEHAVIOR */}
        {subTab === 'sound' && (
          <>
            {/* Audio Controls */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-200">Sound Engine</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleSfx}
                    className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                      sfxEnabled
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
                        : 'bg-[#151c2c] text-slate-400 border-slate-700'
                    }`}
                  >
                    SFX: {sfxEnabled ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                      soundMuted
                        ? 'bg-rose-500/20 text-rose-200 border-rose-400/60'
                        : 'bg-[#151c2c] text-slate-300 border-slate-700'
                    }`}
                  >
                    {soundMuted ? 'Muted' : 'Mute'}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="sfx-vol-slider" className="text-[11px] text-slate-400 w-16 shrink-0">
                  SFX Vol
                </label>
                <input
                  id="sfx-vol-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(soundVolume * 100)}
                  onChange={(e) => onSetSoundVolume(Number(e.target.value) / 100)}
                  className="cad-range flex-1"
                />
                <span className="font-mono-tech text-[11px] text-slate-300 w-8 text-right">
                  {Math.round(soundVolume * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="sound-profile-select" className="text-[11px] text-slate-400 w-16 shrink-0">
                  Profile
                </label>
                <select
                  id="sound-profile-select"
                  value={soundProfile}
                  onChange={(e) => onSetSoundProfile(e.target.value as VoiceStyle)}
                  className="flex-1 bg-[#151c2c] border border-slate-700 rounded px-2 py-1 text-xs text-slate-100 cursor-pointer"
                >
                  {VOICE_STYLES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} Tone
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Sound Effect Audition Pad */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="text-[11px] font-medium text-slate-300">
                Cute Sound Effects Tester ({SOUND_EFFECT_CATALOG.length})
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SOUND_EFFECT_CATALOG.map((sfx) => (
                  <button
                    key={sfx.id}
                    type="button"
                    onClick={() => onPlaySoundEffect(sfx.id)}
                    className="px-2 py-1.5 rounded bg-[#151c2c] border border-slate-800 hover:border-sky-500/60 text-left transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-medium text-slate-200 truncate">
                      {sfx.label}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{sfx.styleHint}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Autonomous Idle Personality */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
              <div className="text-[11px] font-medium text-slate-200">
                Autonomous Idle Personality
              </div>
              <div className="space-y-1">
                {IDLE_MODE_SPECS.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onSetIdleMode(mode.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded border transition-colors cursor-pointer ${
                      idleMode === mode.id
                        ? 'bg-sky-500/20 border-sky-400/70 text-white'
                        : 'bg-[#151c2c] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-[11px] font-medium">{mode.label}</div>
                    <div className="text-[10px] text-slate-400 leading-snug">
                      {mode.description}
                    </div>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                  <span>Autonomous Movements</span>
                  <input
                    type="checkbox"
                    checked={autonomousMovements}
                    onChange={onToggleAutonomousMovements}
                    className="accent-sky-400 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                  <span>Autonomous Quiet Sounds</span>
                  <input
                    type="checkbox"
                    checked={autonomousSounds}
                    onChange={onToggleAutonomousSounds}
                    className="accent-sky-400 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </>
        )}

        {/* SUB-TAB 3: REMINDER-BASED ACTIONS & TASK CELEBRATION */}
        {subTab === 'reminders' && (
          <>
            <div className="space-y-2">
              <div className="text-[11px] font-medium text-slate-300">
                Smart Reminders & Task Celebrations
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Trigger any reminder to watch PocketBuddy alert you with a bell icon, chime, and gesture. Urgent reminders use clear, focused alerts.
              </p>

              <div className="space-y-2 pt-1">
                {reminders.map((rem) => (
                  <div
                    key={rem.id}
                    className={`p-2.5 rounded-md border space-y-2 ${
                      rem.urgent
                        ? 'bg-amber-950/25 border-amber-500/45'
                        : 'bg-[#151c2c] border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-medium leading-snug ${
                            rem.completed ? 'line-through text-slate-500' : 'text-slate-100'
                          }`}
                        >
                          {rem.title}
                        </div>
                        <div className="text-[10px] font-mono-tech text-slate-400 mt-0.5">
                          {rem.dueLabel}
                        </div>
                      </div>
                      {rem.urgent && !rem.completed && (
                        <span className="text-[10px] font-mono-tech text-amber-300 shrink-0">
                          URGENT
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTriggerReminder(rem)}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-sky-500/20 border border-sky-400/50 text-[11px] font-medium text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                      >
                        <Bell className="w-3 h-3" />
                        <span>Trigger Alert</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCompleteReminder(rem.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400/50 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{rem.completed ? 'Celebrate' : 'Complete'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Add Custom Reminder */}
            <form
              onSubmit={handleReminderSubmit}
              className="pt-3 border-t border-slate-800/80 space-y-2"
            >
              <div className="text-[11px] font-medium text-slate-300">Add Reminder</div>
              <input
                type="text"
                value={newReminderText}
                onChange={(e) => setNewReminderText(e.target.value)}
                placeholder="e.g., Charge Li-Po battery pack..."
                className="w-full px-2.5 py-1.5 rounded-md bg-[#0b0f17] border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newReminderUrgent}
                    onChange={(e) => setNewReminderUrgent(e.target.checked)}
                    className="accent-amber-400 cursor-pointer"
                  />
                  <span>Urgent Priority</span>
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Add</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

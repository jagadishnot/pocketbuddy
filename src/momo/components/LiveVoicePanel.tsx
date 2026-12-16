import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Gauge,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type {
  LiveVoiceConfig,
  LiveVoiceConnectionState,
  LiveVoiceHumorLevel,
  LiveVoiceLanguage,
  LiveVoicePersonality,
  LiveVoiceProvider,
  LiveVoiceResponseLength,
  LiveVoiceTranscriptEntry,
  VoiceLatencyMetrics,
} from '../engines/realtimeVoiceClient';
import type { MomoPendingConfirmation } from '../types';

export interface VoiceServerStatus {
  loaded: boolean;
  geminiLiveConfigured: boolean;
  openaiRealtimeConfigured: boolean;
  openaiKeyIssue?: string | null;
  geminiLiveModel: string;
  openaiRealtimeModel: string;
  geminiVoices: ReadonlyArray<{ id: string; label: string }>;
  openaiVoices: ReadonlyArray<{ id: string; label: string }>;
  languages: ReadonlyArray<{ id: LiveVoiceLanguage; label: string }>;
}

interface LiveVoicePanelProps {
  voiceStatus: VoiceServerStatus;
  connectionState: LiveVoiceConnectionState;
  config: LiveVoiceConfig;
  inputLevel: number;
  outputLevel: number;
  latencyMetrics: VoiceLatencyMetrics;
  wakeWordMode: boolean;
  wakeWordSupported: boolean;
  wakeWordNotice: string | null;
  error: { message: string; code?: string; setupInstructions?: string } | null;
  transcripts: LiveVoiceTranscriptEntry[];
  liveUserDraft: string;
  liveMomoDraft: string;
  lastBehaviorLabel: string | null;
  saveHistoryEnabled: boolean;
  travelMode: boolean;
  pendingConfirmations: MomoPendingConfirmation[];
  onSwitchToTextChat: () => void;
  onSelectVoiceProvider: (provider: LiveVoiceProvider) => void;
  onUpdateConfig: (patch: Partial<LiveVoiceConfig>) => void;
  onSelectResponseLength: (mode: LiveVoiceResponseLength) => void;
  onToggleWakeWordMode: () => void;
  onStartConversation: () => void;
  onEndConversation: () => void;
  onReconnect: () => void;
  onToggleMuteMic: () => void;
  onStopSpeaking: () => void;
  onSendVoiceTextPrompt: (text: string) => void;
  onToggleSaveHistory: () => void;
  onToggleTravelMode: () => void;
  onClearTranscripts: () => void;
  onDeleteSavedHistory: () => void;
  onConfirmTool: (conf: MomoPendingConfirmation) => void;
  onCancelTool: (id: string) => void;
}

const STATUS_META: Record<
  LiveVoiceConnectionState,
  { label: string; badgeClass: string; helper: string }
> = {
  disconnected: {
    label: 'Idle',
    badgeClass: 'border-white/15 bg-white/5 text-slate-300',
    helper: 'Tap Talk for continuous hands-free voice, or arm "Hey Momo" wake word.',
  },
  wake_armed: {
    label: 'Listening for "Hey Momo"',
    badgeClass: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200',
    helper: 'Say "Hey Momo" anytime — or "Hey Momo, what is the time?" for an instant reply.',
  },
  connecting: {
    label: 'Connecting...',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    helper: 'Opening WSS WebSocket and initializing Gemini Live session.',
  },
  reconnecting: {
    label: 'Reconnecting...',
    badgeClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    helper: 'Connection dropped — automatically reconnecting with exponential backoff.',
  },
  listening: {
    label: 'Connected · Listening',
    badgeClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
    helper: 'Connected to Gemini Live — speak naturally and ask instant follow-ups.',
  },
  thinking: {
    label: 'Connected · Thinking',
    badgeClass: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200',
    helper: 'Processing your question for a fast spoken answer.',
  },
  speaking: {
    label: 'Connected · Speaking',
    badgeClass: 'border-amber-300/50 bg-amber-400/15 text-amber-100',
    helper: 'Speak anytime to interrupt Momo immediately (real barge-in active).',
  },
  interrupted: {
    label: 'Connected · Interrupted',
    badgeClass: 'border-violet-400/45 bg-violet-500/15 text-violet-200',
    helper: 'Audio canceled immediately — listening to your new question.',
  },
  permission_denied: {
    label: 'Permission denied',
    badgeClass: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
    helper: 'Browser microphone access is blocked. Allow mic access and tap Reconnect.',
  },
  error: {
    label: 'Error',
    badgeClass: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
    helper: 'Live voice session encountered a connection or configuration error.',
  },
};

const LENGTH_OPTIONS: ReadonlyArray<{
  id: LiveVoiceResponseLength;
  label: string;
  hint: string;
}> = [
  { id: 'ultra_short', label: 'Ultra Short', hint: '1 sentence' },
  { id: 'short', label: 'Short', hint: '2–3 sent.' },
  { id: 'normal', label: 'Normal', hint: 'Detailed' },
  { id: 'explain_more', label: 'Explain More', hint: 'Expand now' },
];

export const LiveVoicePanel: React.FC<LiveVoicePanelProps> = ({
  voiceStatus,
  connectionState,
  config,
  inputLevel,
  outputLevel,
  latencyMetrics,
  wakeWordMode,
  wakeWordSupported,
  wakeWordNotice,
  error,
  transcripts,
  liveUserDraft,
  liveMomoDraft,
  lastBehaviorLabel,
  saveHistoryEnabled,
  travelMode,
  pendingConfirmations,
  onSwitchToTextChat,
  onSelectVoiceProvider,
  onUpdateConfig,
  onSelectResponseLength,
  onToggleWakeWordMode,
  onStartConversation,
  onEndConversation,
  onReconnect,
  onToggleMuteMic,
  onStopSpeaking,
  onSendVoiceTextPrompt,
  onToggleSaveHistory,
  onToggleTravelMode,
  onClearTranscripts,
  onDeleteSavedHistory,
  onConfirmTool,
  onCancelTool,
}) => {
  const [showControls, setShowControls] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState('');

  const isLive =
    connectionState === 'listening' ||
    connectionState === 'thinking' ||
    connectionState === 'speaking' ||
    connectionState === 'interrupted';
  const isConnecting = connectionState === 'connecting' || connectionState === 'reconnecting';

  const statusMeta = STATUS_META[connectionState];
  const voices =
    config.provider === 'gemini_live' ? voiceStatus.geminiVoices : voiceStatus.openaiVoices;
  const activeProviderConfigured =
    config.provider === 'gemini_live'
      ? voiceStatus.geminiLiveConfigured
      : voiceStatus.openaiRealtimeConfigured;

  const activeLevel = connectionState === 'speaking' ? outputLevel : inputLevel;
  const ringScale = isLive ? 1 + Math.min(0.28, activeLevel * 0.34) : 1;

  const handleQuickSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim() || !isLive) return;
    onSendVoiceTextPrompt(quickPrompt.trim());
    setQuickPrompt('');
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#0e1420]">
      {/* Mode Switcher: Gemini Live | Text Chat */}
      <div className="shrink-0 border-b border-white/10 bg-[#121927] px-3 py-2">
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#0b101b] p-0.5">
          <button
            type="button"
            onClick={() => onSelectVoiceProvider('gemini_live')}
            className="rounded-md bg-cyan-400 px-2 py-1.5 text-[11px] font-semibold text-slate-950 shadow-sm transition-colors"
          >
            Gemini Live
          </button>
          <button
            type="button"
            onClick={onSwitchToTextChat}
            className="inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
          >
            <MessageSquare className="h-3 w-3" />
            <span>Text Chat</span>
          </button>
        </div>

        {/* Honest Live State + Measured Latency + Travel Mode */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-md border px-2 py-0.5 font-mono-tech text-[10.5px] font-semibold ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
            <span
              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0d1320] px-1.5 py-0.5 font-mono-tech text-[10px] text-slate-300"
              title="Actual measured time from end-of-speech to first spoken audio (target 0.5–1.5s)"
            >
              <Gauge className="h-3 w-3 text-cyan-300" />
              {latencyMetrics.lastLatencyMs !== null
                ? `${latencyMetrics.lastLatencyMs} ms`
                : 'Target 0.5–1.5s'}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTravelMode}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
              travelMode
                ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                : 'border-white/10 bg-[#0d1320] text-slate-300 hover:border-white/25'
            }`}
            title="Compact portable layout optimized for phones & travel"
          >
            <Smartphone className="h-3 w-3" />
            <span>{travelMode ? 'Travel On' : 'Travel Mode'}</span>
          </button>
        </div>
      </div>

      {/* Main Scrollable Voice Stage */}
      <div className="cad-scroll flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3">
        {/* Provider Key Honesty Banner when selected provider lacks server key */}
        {voiceStatus.loaded && !activeProviderConfigured && (
          <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-100">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div className="space-y-1">
                <p className="font-semibold text-amber-200">
                  {config.provider === 'openai_realtime'
                    ? voiceStatus.openaiKeyIssue || 'OPENAI_API_KEY not configured on server'
                    : 'GEMINI_API_KEY not configured on server'}
                </p>
                <p className="text-amber-100/85">
                  {config.provider === 'openai_realtime'
                    ? 'Set OPENAI_API_KEY in Settings > Secrets to a valid OpenAI key (sk-...) for OpenAI Realtime voice, or switch to Gemini Live.'
                    : 'Add GEMINI_API_KEY in server secrets and restart the server to start Gemini Live.'}
                </p>
                {config.provider === 'openai_realtime' && voiceStatus.geminiLiveConfigured && (
                  <button
                    type="button"
                    onClick={() => onSelectVoiceProvider('gemini_live')}
                    className="mt-1 rounded-md bg-cyan-400 px-2.5 py-1 text-[10.5px] font-semibold text-slate-950 hover:bg-cyan-300"
                  >
                    Switch to Gemini Live
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Active Error / Mic Permission Alert */}
        {error && (
          <div className="rounded-xl border border-rose-400/45 bg-rose-500/10 p-2.5 text-[11px] text-rose-100">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <div>
                  <p className="font-semibold text-rose-200">{error.message}</p>
                  {error.setupInstructions && (
                    <p className="mt-0.5 text-rose-100/80">{error.setupInstructions}</p>
                  )}
                  {config.provider === 'openai_realtime' && voiceStatus.geminiLiveConfigured && (
                    <button
                      type="button"
                      onClick={() => onSelectVoiceProvider('gemini_live')}
                      className="mt-2 rounded-md bg-cyan-400 px-2.5 py-1 text-[10.5px] font-semibold text-slate-950 hover:bg-cyan-300"
                    >
                      Switch to Gemini Live
                    </button>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onReconnect}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-rose-300/40 bg-rose-500/20 px-2 py-1 text-[10.5px] font-semibold text-rose-100 hover:bg-rose-500/30"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Reconnect</span>
              </button>
            </div>
          </div>
        )}

        {/* Alexa-Style Answer Length Selector (Always 1-Tap Accessible, Default: Ultra Short) */}
        <section className="rounded-xl border border-white/10 bg-[#131b2b] p-2">
          <div className="mb-1.5 flex items-center justify-between px-0.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Answer Length
            </span>
            <span className="font-mono-tech text-[10px] text-cyan-300">
              {config.responseLength === 'ultra_short'
                ? 'Alexa Fast (1 sentence)'
                : config.responseLength === 'short'
                  ? '2–3 sentences'
                  : config.responseLength === 'normal'
                    ? 'Full answer'
                    : 'Expanded detail'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {LENGTH_OPTIONS.map((opt) => {
              const active = config.responseLength === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectResponseLength(opt.id)}
                  className={`flex flex-col items-center rounded-lg border px-1 py-1.5 text-center transition-colors ${
                    active
                      ? 'border-cyan-400 bg-cyan-400/20 text-cyan-100'
                      : 'border-white/10 bg-[#0d1320] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span className="text-[10.5px] font-semibold leading-tight">{opt.label}</span>
                  <span className="mt-0.5 text-[9px] text-slate-400">{opt.hint}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Central Touch-Friendly Microphone, Wake Word & Real-Time Audio Controls */}
        <section className="rounded-2xl border border-white/10 bg-[#131b2b] p-3 text-center">
          {/* Conversation Flow Toggle: Continuous vs "Hey Momo" Wake Word */}
          <div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0d1320] px-2.5 py-1.5 text-left">
            <div className="flex items-center gap-1.5">
              <Radio
                className={`h-3.5 w-3.5 ${
                  wakeWordMode ? 'text-cyan-300' : 'text-slate-400'
                }`}
              />
              <div>
                <div className="text-[11px] font-semibold text-slate-100">
                  “Hey Momo” Wake Word
                </div>
                <div className="text-[9.5px] text-slate-400">
                  {wakeWordSupported
                    ? wakeWordMode
                      ? 'Say "Hey Momo" to start hands-free'
                      : 'Or tap Talk for continuous mode'
                    : 'Unavailable in this browser — use Talk button'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleWakeWordMode}
              disabled={!wakeWordSupported}
              className={`shrink-0 rounded-md px-2.5 py-1 text-[10.5px] font-semibold transition-colors disabled:opacity-45 ${
                wakeWordMode
                  ? 'bg-cyan-400 text-slate-950'
                  : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              {wakeWordMode ? 'Armed' : 'Arm'}
            </button>
          </div>

          {wakeWordNotice && (
            <p className="mb-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[10.5px] text-amber-200">
              {wakeWordNotice}
            </p>
          )}

          <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
            <div
              className="pointer-events-none absolute inset-0 rounded-full border-2 transition-transform duration-75"
              style={{
                transform: `scale(${ringScale})`,
                borderColor:
                  connectionState === 'speaking'
                    ? 'rgba(251, 191, 36, 0.65)'
                    : isLive
                      ? 'rgba(34, 211, 238, 0.55)'
                      : 'rgba(148, 163, 184, 0.2)',
                backgroundColor:
                  connectionState === 'speaking'
                    ? 'rgba(251, 191, 36, 0.08)'
                    : isLive
                      ? 'rgba(34, 211, 238, 0.08)'
                      : 'transparent',
              }}
            />
            <button
              type="button"
              onClick={isLive || isConnecting ? onEndConversation : onStartConversation}
              disabled={isConnecting}
              aria-label={isLive ? 'End live voice conversation' : 'Start live voice conversation'}
              className={`relative z-10 flex h-16 w-16 flex-col items-center justify-center rounded-full shadow-lg transition-transform active:scale-95 ${
                isLive
                  ? 'bg-gradient-to-br from-rose-500 to-amber-500 text-slate-950 shadow-rose-500/25'
                  : isConnecting
                    ? 'bg-amber-400/80 text-slate-950'
                    : 'bg-gradient-to-br from-cyan-400 to-amber-300 text-slate-950 shadow-cyan-500/25 hover:brightness-105'
              }`}
            >
              {isLive ? <PhoneOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
              <span className="mt-0.5 text-[9.5px] font-bold uppercase tracking-wide">
                {isLive ? 'End' : isConnecting ? 'Wait' : 'Talk'}
              </span>
            </button>
          </div>

          <p className="mt-2 text-[11px] leading-snug text-slate-300">{statusMeta.helper}</p>

          {/* Live Telemetry Row: 3D Sync + Measured Avg Latency + Barge-in Count */}
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 font-mono-tech text-[10px] text-slate-400">
            {lastBehaviorLabel && isLive && (
              <span className="text-cyan-300">3D: {lastBehaviorLabel}</span>
            )}
            {latencyMetrics.avgLatencyMs !== null && (
              <span>Avg: {latencyMetrics.avgLatencyMs} ms</span>
            )}
            {latencyMetrics.interruptionCount > 0 && (
              <span className="text-violet-300">
                Barge-ins: {latencyMetrics.interruptionCount}
              </span>
            )}
          </div>

          {/* Audio Input & Output Live Level Bars */}
          <div className="mt-2.5 grid grid-cols-2 gap-2 text-left">
            <div className="rounded-lg border border-white/10 bg-[#0d1320] px-2.5 py-1.5">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>Your Mic</span>
                <span className="font-mono-tech text-cyan-300">
                  {config.muted ? 'MUTED' : `${Math.round(inputLevel * 100)}%`}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all duration-75"
                  style={{ width: `${config.muted ? 0 : Math.round(inputLevel * 100)}%` }}
                />
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-[#0d1320] px-2.5 py-1.5">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>Momo Voice</span>
                <span className="font-mono-tech text-amber-300">
                  {Math.round(outputLevel * 100)}%
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all duration-75"
                  style={{ width: `${Math.round(outputLevel * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Primary Voice Control Buttons */}
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={isLive ? onEndConversation : onStartConversation}
              disabled={isConnecting}
              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-semibold transition-colors ${
                isLive
                  ? 'border-rose-400/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                  : 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25'
              }`}
            >
              {isLive ? <PhoneOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              <span>{isLive ? 'End Call' : 'Start Call'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMuteMic}
              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-semibold transition-colors ${
                config.muted
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                  : 'border-white/15 bg-[#0d1320] text-slate-200 hover:border-white/30'
              }`}
            >
              {config.muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              <span>{config.muted ? 'Unmute' : 'Mute Mic'}</span>
            </button>

            <button
              type="button"
              onClick={onStopSpeaking}
              disabled={!isLive}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#0d1320] px-2 py-2 text-[11px] font-semibold text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-200 disabled:opacity-45"
            >
              <Square className="h-3 w-3" />
              <span>Interrupt</span>
            </button>
          </div>
        </section>

        {/* Pending Destructive Tool Confirmations (e.g. Delete Reminder) */}
        {pendingConfirmations.length > 0 && (
          <div className="space-y-2">
            {pendingConfirmations.map((conf) => (
              <div
                key={conf.id}
                className="rounded-xl border border-amber-400/45 bg-amber-500/10 p-2.5 text-xs"
              >
                <p className="font-semibold text-amber-200">Confirm Voice Action</p>
                <p className="mt-0.5 text-[11px] text-amber-100/90">{conf.summary}</p>
                <div className="mt-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onConfirmTool(conf)}
                    className="inline-flex items-center gap-1 rounded-md bg-amber-300 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-200"
                  >
                    <Check className="h-3 w-3" />
                    <span>Confirm</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCancelTool(conf.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#0d1320] px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Voice Configuration Drawer */}
        <section className="rounded-xl border border-white/10 bg-[#131b2b]">
          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold text-slate-200 hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-300" />
              <span>Voice, Language, Speed &amp; Privacy</span>
            </span>
            {showControls ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {showControls && (
            <div className="space-y-3 border-t border-white/10 p-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[10.5px] text-slate-400">AI Voice</span>
                  <select
                    value={config.voiceName}
                    onChange={(e) => onUpdateConfig({ voiceName: e.target.value })}
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-2 py-1.5 text-[11px] text-slate-100 outline-none focus:border-cyan-400"
                  >
                    {voices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[10.5px] text-slate-400">Language</span>
                  <select
                    value={config.language}
                    onChange={(e) =>
                      onUpdateConfig({ language: e.target.value as LiveVoiceLanguage })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-2 py-1.5 text-[11px] text-slate-100 outline-none focus:border-cyan-400"
                  >
                    {voiceStatus.languages.map((lang) => (
                      <option key={lang.id} value={lang.id}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[10.5px] text-slate-400">Personality</span>
                  <select
                    value={config.personality}
                    onChange={(e) =>
                      onUpdateConfig({ personality: e.target.value as LiveVoicePersonality })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-2 py-1.5 text-[11px] text-slate-100 outline-none focus:border-cyan-400"
                  >
                    <option value="cheerful">Cheerful</option>
                    <option value="calm">Calm</option>
                    <option value="funny">Funny</option>
                    <option value="study_buddy">Study &amp; Coding Tutor</option>
                    <option value="personalized">Personalized</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[10.5px] text-slate-400">Humor Level</span>
                  <select
                    value={config.humorLevel}
                    onChange={(e) =>
                      onUpdateConfig({ humorLevel: e.target.value as LiveVoiceHumorLevel })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-2 py-1.5 text-[11px] text-slate-100 outline-none focus:border-cyan-400"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[10.5px] text-slate-400">
                    <span>Speaking Speed</span>
                    <span className="font-mono-tech text-cyan-300">
                      {config.speakingSpeed.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.05}
                    value={config.speakingSpeed}
                    onChange={(e) => onUpdateConfig({ speakingSpeed: Number(e.target.value) })}
                    className="w-full accent-cyan-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[10.5px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Volume2 className="h-3 w-3" />
                      Volume
                    </span>
                    <span className="font-mono-tech text-amber-300">
                      {Math.round(config.volume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.volume}
                    onChange={(e) => onUpdateConfig({ volume: Number(e.target.value) })}
                    className="w-full accent-amber-300"
                  />
                </label>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#0d1320] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-200">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                    <span>Save voice transcripts to SQLite</span>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleSaveHistory}
                    className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold transition-colors ${
                      saveHistoryEnabled
                        ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/50'
                        : 'bg-white/5 text-slate-400 ring-1 ring-white/10'
                    }`}
                  >
                    {saveHistoryEnabled ? 'Saving On' : 'Private (Off)'}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClearTranscripts}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-white/10 bg-white/5 py-1 text-[10.5px] text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Clear Live Feed</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDeleteSavedHistory}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-rose-400/30 bg-rose-500/10 py-1 text-[10.5px] text-rose-200 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete Saved History</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Live Transcript Feed (User + Momo + Verified Assistant Actions) */}
        <section className="flex min-h-[135px] flex-1 flex-col rounded-xl border border-white/10 bg-[#0d1320] p-3">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              Live Conversation
            </h3>
            {transcripts.length > 0 && (
              <button
                type="button"
                onClick={onClearTranscripts}
                className="text-[10.5px] text-slate-400 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>

          <div className="cad-scroll flex-1 space-y-2 overflow-y-auto pr-0.5">
            {transcripts.length === 0 && !liveUserDraft && !liveMomoDraft && (
              <div className="space-y-1.5 py-2.5 text-center text-[11px] text-slate-400">
                <p>Ask anything — Momo answers in one fast sentence by default.</p>
                <p className="text-[10.5px] text-slate-500">
                  Try: “What is AI?” · “Remind me at 6 PM to study.” · “Explain more.”
                </p>
              </div>
            )}

            {transcripts.map((entry) => {
              if (entry.sender === 'action') {
                return (
                  <div
                    key={entry.id}
                    className="flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    <span>{entry.text}</span>
                  </div>
                );
              }
              return (
                <div
                  key={entry.id}
                  className={`flex flex-col ${
                    entry.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3 py-1.5 text-xs leading-relaxed ${
                      entry.sender === 'user'
                        ? 'bg-cyan-500/20 text-cyan-50 ring-1 ring-cyan-400/30'
                        : 'bg-[#172033] text-slate-100 ring-1 ring-white/10'
                    }`}
                  >
                    <div className="mb-0.5 flex items-center gap-1.5 text-[9.5px] font-semibold text-slate-400">
                      <span>{entry.sender === 'user' ? 'You' : 'Momo'}</span>
                      <span>·</span>
                      <span className="font-mono-tech">{entry.model}</span>
                    </div>
                    <p>{entry.text}</p>
                  </div>
                </div>
              );
            })}

            {liveUserDraft && (
              <div className="flex flex-col items-end">
                <div className="max-w-[90%] rounded-xl bg-cyan-500/15 px-3 py-1.5 text-xs italic text-cyan-100 ring-1 ring-cyan-400/25">
                  <span className="mr-1.5 text-[10px] font-semibold not-italic text-cyan-300">
                    You:
                  </span>
                  {liveUserDraft}
                </div>
              </div>
            )}

            {liveMomoDraft && (
              <div className="flex flex-col items-start">
                <div className="max-w-[90%] rounded-xl bg-amber-500/10 px-3 py-1.5 text-xs text-amber-50 ring-1 ring-amber-400/30">
                  <span className="mr-1.5 text-[10px] font-semibold text-amber-300">
                    Momo:
                  </span>
                  {liveMomoDraft}
                </div>
              </div>
            )}
          </div>

          {/* Mid-call quick text input (useful when muted or testing follow-ups) */}
          {isLive && (
            <form onSubmit={handleQuickSend} className="mt-2.5 flex items-center gap-1.5">
              <input
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="Ask or say “Explain more”..."
                className="flex-1 rounded-lg border border-white/15 bg-[#121927] px-2.5 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={!quickPrompt.trim()}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-40"
                aria-label="Send message to live voice session"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          )}
        </section>

        <p className="px-1 text-[10px] leading-relaxed text-slate-500">
          Real-time streaming voice runs over browser mic &amp; speaker (simulating Momo’s onboard
          I2S mic and 3W speaker). Latency depends on network and model response time.
        </p>
      </div>
    </div>
  );
};

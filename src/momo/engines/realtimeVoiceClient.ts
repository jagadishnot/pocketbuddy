import type { MomoPendingConfirmation } from '../types';
import { computeRmsLevel, LivePcmAudioController } from './pcmAudioEngine';
import { mapVoiceTranscriptToMomoBehavior, type VoiceBehaviorCue } from './voiceEmotionSync';

export type LiveVoiceProvider = 'gemini_live' | 'openai_realtime';
export type LiveVoiceConnectionState =
  | 'disconnected'
  | 'wake_armed'
  | 'connecting'
  | 'reconnecting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'interrupted'
  | 'permission_denied'
  | 'error';

export type LiveVoiceResponseLength = 'ultra_short' | 'short' | 'normal' | 'explain_more';
export type LiveVoiceLanguage = 'auto' | 'english' | 'tamil' | 'tanglish' | 'hindi';
export type LiveVoicePersonality = 'cheerful' | 'calm' | 'funny' | 'study_buddy' | 'personalized';
export type LiveVoiceHumorLevel = 'low' | 'medium' | 'high';

export interface LiveVoiceConfig {
  provider: LiveVoiceProvider;
  voiceName: string;
  language: LiveVoiceLanguage;
  personality: LiveVoicePersonality;
  responseLength: LiveVoiceResponseLength;
  humorLevel: LiveVoiceHumorLevel;
  speakingSpeed: number;
  volume: number;
  muted: boolean;
}

export interface LiveVoiceTranscriptEntry {
  id: string;
  sender: 'user' | 'momo' | 'action';
  text: string;
  timestamp: number;
  provider: LiveVoiceProvider;
  model: string;
  isFinal: boolean;
}

export interface VoiceLatencyMetrics {
  lastLatencyMs: number | null;
  avgLatencyMs: number | null;
  sampleCount: number;
  interruptionCount: number;
}

export interface LiveVoiceCallbacks {
  onStateChange: (state: LiveVoiceConnectionState) => void;
  onError: (error: { message: string; code?: string; setupInstructions?: string } | null) => void;
  onInputLevel: (level: number) => void;
  onOutputLevel: (level: number) => void;
  onUserTranscript: (text: string, isFinal: boolean) => void;
  onMomoTranscript: (text: string, isFinal: boolean, model: string) => void;
  onBehaviorCue: (cue: VoiceBehaviorCue) => void;
  onPendingConfirmation: (confirmation: MomoPendingConfirmation) => void;
  onToolEvent: (summary: string, mutatedDb: boolean) => void;
  onLatencyUpdate: (metrics: VoiceLatencyMetrics) => void;
}

export const GEMINI_LIVE_WS_PATH = '/api/voice/gemini-live';
export const MAX_RECONNECT_ATTEMPTS = 4;
const SETUP_TIMEOUT_MS = 15_000;

const FATAL_VOICE_ERROR_CODES = new Set([
  'API_KEY_NOT_CONFIGURED',
  'GEMINI_API_KEY_INVALID',
  'GEMINI_PERMISSION_DENIED',
  'GEMINI_MODEL_UNAVAILABLE',
  'MICROPHONE_PERMISSION_DENIED',
  'WEBSOCKET_ROUTE_NOT_FOUND',
  'WEBSOCKET_UPGRADE_UNSUPPORTED',
]);

export function isFatalVoiceErrorCode(code: string | undefined): boolean {
  return Boolean(code && FATAL_VOICE_ERROR_CODES.has(code));
}

/**
 * Builds the Gemini Live WebSocket URL:
 * - Always uses `wss:` on HTTPS origins (production Vercel / Cloud Run) and `ws:` on HTTP.
 * - Supports an optional explicit override (e.g. `VITE_VOICE_WS_URL`), upgrading `https://` -> `wss://`
 *   and `http://` -> `ws://`, and appending `/api/voice/gemini-live` if only an origin was given.
 */
export function buildGeminiLiveWsUrl(
  locationLike: { protocol: string; host: string },
  explicitUrl?: string
): string {
  const override = typeof explicitUrl === 'string' ? explicitUrl.trim() : '';
  if (override) {
    let normalized = override;
    if (normalized.startsWith('https://')) {
      normalized = `wss://${normalized.slice('https://'.length)}`;
    } else if (normalized.startsWith('http://')) {
      normalized = `ws://${normalized.slice('http://'.length)}`;
    } else if (normalized.startsWith('/')) {
      const proto = locationLike.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${proto}//${locationLike.host}${normalized}`;
    }
    try {
      const parsed = new URL(normalized);
      if (locationLike.protocol === 'https:' && parsed.protocol === 'ws:') {
        parsed.protocol = 'wss:';
      }
      if (!parsed.pathname || parsed.pathname === '/') {
        parsed.pathname = GEMINI_LIVE_WS_PATH;
      }
      return parsed.toString();
    } catch {
      // Fall through to same-origin default if invalid override
    }
  }

  const proto = locationLike.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${locationLike.host}${GEMINI_LIVE_WS_PATH}`;
}

/**
 * Computes exponential backoff delay (ms) for automatic WebSocket reconnection:
 * attempt 1 -> 1000ms, attempt 2 -> 2000ms, attempt 3 -> 4000ms, attempt 4 -> 8000ms (capped at 15000ms).
 */
export function computeReconnectDelayMs(attempt: number, baseMs = 1000, maxMs = 15_000): number {
  const safeAttempt = Math.max(1, Math.floor(attempt));
  return Math.min(maxMs, baseMs * Math.pow(2, safeAttempt - 1));
}

/**
 * Produces a clear, human-readable diagnostic summary for WebSocket close codes.
 */
export function describeWebSocketClose(
  code: number,
  reason: string,
  wasClean: boolean,
  stage: 'handshake' | 'setup' | 'active'
): string {
  const trimmedReason = reason.trim();
  const suffix = trimmedReason ? ` (${trimmedReason})` : '';
  if (code === 1000 && wasClean) {
    return `WebSocket closed cleanly (code 1000)${suffix}.`;
  }
  if (code === 1001) {
    return `Server is restarting or navigating away (code 1001)${suffix}.`;
  }
  if (code === 1006) {
    if (stage === 'handshake') {
      return `WebSocket handshake failed before connecting (code 1006). The backend WebSocket route may be unreachable or rejected the upgrade.`;
    }
    return `Connection dropped unexpectedly (code 1006 — network interruption or serverless duration limit)${suffix}.`;
  }
  if (code === 1008) {
    return `Connection rejected by server policy or authentication (code 1008)${suffix}.`;
  }
  if (code === 1011) {
    return `Server encountered an error while handling the Gemini Live session (code 1011)${suffix}.`;
  }
  if (code === 1012 || code === 1013) {
    return `Server is temporarily restarting or overloaded (code ${code})${suffix}.`;
  }
  return `WebSocket closed during ${stage} (code ${code}${wasClean ? ', clean' : ', unclean'})${suffix}.`;
}

function isMicPermissionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name) : '';
  const msg = 'message' in err ? String((err as { message?: unknown }).message).toLowerCase() : '';
  return (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    msg.includes('permission denied') ||
    msg.includes('not allowed')
  );
}

export function safeParseJsonText<T = Record<string, unknown>>(rawText: string): T | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object') {
      return parsed as T;
    }
    return null;
  } catch {
    return null;
  }
}

export function extractFriendlyErrorMessage(rawText: string, fallback: string): string {
  const parsed = safeParseJsonText<{
    error?: { message?: unknown } | string;
    message?: unknown;
  }>(rawText);
  if (parsed) {
    if (parsed.error && typeof parsed.error === 'object' && typeof parsed.error.message === 'string') {
      return parsed.error.message.trim() || fallback;
    }
    if (typeof parsed.error === 'string' && parsed.error.trim()) {
      return parsed.error.trim();
    }
    if (typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message.trim();
    }
  }
  const trimmed = rawText.trim();
  if (!trimmed || /^\s*</.test(trimmed)) {
    return fallback;
  }
  return trimmed.slice(0, 220);
}

/**
 * Unified Alexa-like real-time two-way AI voice client supporting:
 * 1) Google Gemini Live API (/api/voice/gemini-live) with WSS, strict setupComplete-gated
 *    64ms PCM streaming, exponential backoff reconnection, close-code diagnostics & barge-in
 * 2) OpenAI Realtime API (/api/voice/openai-session) WebRTC fallback
 */
export class RealtimeVoiceSessionClient {
  private callbacks: LiveVoiceCallbacks;
  private state: LiveVoiceConnectionState = 'disconnected';
  private activeProvider: LiveVoiceProvider = 'gemini_live';
  private activeModel = 'gemini-4-live';
  private lastConfig: LiveVoiceConfig | null = null;

  // Gemini Live resources
  private ws: WebSocket | null = null;
  private pcmAudio: LivePcmAudioController | null = null;
  private geminiSessionReady = false;
  private intentionalDisconnect = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private setupTimeoutTimer: number | null = null;
  private lastServerError: { message: string; code?: string; setupInstructions?: string } | null =
    null;

  // OpenAI Realtime WebRTC resources
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private oaiMicStream: MediaStream | null = null;
  private oaiRemoteAudioEl: HTMLAudioElement | null = null;
  private oaiMeterCtx: AudioContext | null = null;
  private oaiMeterRafId = 0;
  private oaiCurrentMomoText = '';
  private oaiIsSpeaking = false;

  // Measured real-time latency & interruption telemetry
  private pendingTurnEndAt: number | null = null;
  private latencySamples: number[] = [];
  private interruptionCount = 0;
  private initialQueuedCommand = '';

  private lastCueText = '';
  private muted = false;
  private volume = 0.85;
  private connectSeq = 0;

  constructor(callbacks: LiveVoiceCallbacks) {
    this.callbacks = callbacks;
  }

  private setState(next: LiveVoiceConnectionState): void {
    if (this.state === next) return;
    this.state = next;
    this.callbacks.onStateChange(next);
  }

  private clearTimers(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.setupTimeoutTimer !== null) {
      window.clearTimeout(this.setupTimeoutTimer);
      this.setupTimeoutTimer = null;
    }
  }

  private recordMeasuredLatency(ms: number): void {
    if (!Number.isFinite(ms) || ms < 20 || ms > 15000) return;
    const rounded = Math.round(ms);
    this.latencySamples.push(rounded);
    if (this.latencySamples.length > 20) this.latencySamples.shift();
    const avg = Math.round(
      this.latencySamples.reduce((acc, v) => acc + v, 0) / this.latencySamples.length
    );
    this.callbacks.onLatencyUpdate({
      lastLatencyMs: rounded,
      avgLatencyMs: avg,
      sampleCount: this.latencySamples.length,
      interruptionCount: this.interruptionCount,
    });
  }

  private recordInterruption(): void {
    this.interruptionCount += 1;
    const last =
      this.latencySamples.length > 0
        ? this.latencySamples[this.latencySamples.length - 1]
        : null;
    const avg =
      this.latencySamples.length > 0
        ? Math.round(
            this.latencySamples.reduce((acc, v) => acc + v, 0) / this.latencySamples.length
          )
        : null;
    this.callbacks.onLatencyUpdate({
      lastLatencyMs: last,
      avgLatencyMs: avg,
      sampleCount: this.latencySamples.length,
      interruptionCount: this.interruptionCount,
    });
  }

  public getState(): LiveVoiceConnectionState {
    return this.state;
  }

  public async connect(config: LiveVoiceConfig, initialCommand = ''): Promise<void> {
    this.disconnect();
    const seq = ++this.connectSeq;
    this.intentionalDisconnect = false;
    this.reconnectAttempts = 0;
    this.lastServerError = null;
    this.lastConfig = { ...config };
    this.activeProvider = config.provider;
    this.muted = config.muted;
    this.volume = config.volume;
    this.lastCueText = '';
    this.pendingTurnEndAt = null;
    this.initialQueuedCommand = initialCommand.trim();
    this.callbacks.onError(null);
    this.setState('connecting');

    if (config.provider === 'gemini_live') {
      await this.connectGeminiLive(config, seq, false);
    } else {
      await this.connectOpenAIRealtime(config, seq);
    }
  }

  /**
   * Probes the HTTP endpoints on handshake failure so the UI displays the actual root cause
   * (e.g. missing Vercel WebSocket route, missing GEMINI_API_KEY, or proxy upgrade rejection).
   */
  private async diagnoseGeminiLiveFailure(
    wsUrl: string,
    closeCode: number,
    closeReason: string
  ): Promise<{ code: string; message: string; setupInstructions?: string }> {
    try {
      const statusRes = await fetch('/api/voice/status', {
        headers: { Accept: 'application/json' },
      });
      const statusText = await statusRes.text();
      const statusJson = safeParseJsonText<{
        geminiLiveConfigured?: boolean;
        geminiLiveModel?: string;
        runtime?: string;
      }>(statusText);

      if (!statusRes.ok || !statusJson) {
        return {
          code: 'WEBSOCKET_ROUTE_NOT_FOUND',
          message: `Backend voice API is unavailable at /api/voice/status (HTTP ${statusRes.status}).`,
          setupInstructions:
            'Ensure Vercel Functions (api/ + vercel.json with Fluid Compute enabled) are deployed and not served as a static-only site.',
        };
      }

      if (statusJson.geminiLiveConfigured === false) {
        return {
          code: 'API_KEY_NOT_CONFIGURED',
          message: 'GEMINI_API_KEY is not configured on the backend server.',
          setupInstructions:
            'Add GEMINI_API_KEY in your Vercel Project Environment Variables (or Settings > Secrets) and redeploy.',
        };
      }

      const probeRes = await fetch(GEMINI_LIVE_WS_PATH, {
        headers: { Accept: 'application/json' },
      });
      const probeText = await probeRes.text();
      const probeJson = safeParseJsonText<{ upgradeRequired?: boolean; runtime?: string }>(
        probeText
      );

      if (probeRes.status === 404 || (!probeJson && /^\s*</.test(probeText))) {
        return {
          code: 'WEBSOCKET_ROUTE_NOT_FOUND',
          message: `WebSocket endpoint ${GEMINI_LIVE_WS_PATH} is not deployed (HTTP ${probeRes.status}).`,
          setupInstructions:
            'Deploy api/voice/gemini-live.ts and vercel.json with "fluid": true enabled on Vercel.',
        };
      }

      if (probeRes.status === 426 && probeJson?.upgradeRequired) {
        return {
          code: 'WEBSOCKET_UPGRADE_FAILED',
          message: `WebSocket upgrade to ${wsUrl} failed (code ${closeCode}${closeReason ? `: ${closeReason}` : ''}), although the backend endpoint is reachable.`,
          setupInstructions:
            'Verify Fluid Compute is enabled on your Vercel project and that no proxy/firewall is stripping WebSocket Upgrade headers.',
        };
      }
    } catch (probeErr) {
      console.warn('[Momo Voice Client] Diagnostic probe failed:', probeErr);
    }

    return {
      code: 'WEBSOCKET_ERROR',
      message: describeWebSocketClose(closeCode, closeReason, false, 'handshake'),
      setupInstructions:
        'Check server logs and network connectivity, then tap Reconnect.',
    };
  }

  private scheduleGeminiReconnect(seq: number, reasonSummary: string): void {
    if (this.intentionalDisconnect || seq !== this.connectSeq || !this.lastConfig) return;

    const nextAttempt = this.reconnectAttempts + 1;
    if (nextAttempt > MAX_RECONNECT_ATTEMPTS) {
      console.error(
        `[Momo Voice Client] Exhausted ${MAX_RECONNECT_ATTEMPTS} reconnect attempts. Last reason: ${reasonSummary}`
      );
      this.pcmAudio?.dispose();
      this.pcmAudio = null;
      this.setState('error');
      this.callbacks.onError({
        code: 'RECONNECT_EXHAUSTED',
        message: `Live voice disconnected after ${MAX_RECONNECT_ATTEMPTS} reconnect attempts. ${reasonSummary}`,
        setupInstructions: 'Check your connection or server status and tap Reconnect.',
      });
      return;
    }

    this.reconnectAttempts = nextAttempt;
    const delayMs = computeReconnectDelayMs(nextAttempt);
    console.warn(
      `[Momo Voice Client] Scheduling reconnect attempt ${nextAttempt}/${MAX_RECONNECT_ATTEMPTS} in ${delayMs}ms (${reasonSummary})`
    );
    this.pcmAudio?.pauseStreaming();
    this.setState('reconnecting');
    this.callbacks.onError({
      code: 'RECONNECTING',
      message: `Connection interrupted — reconnecting (${nextAttempt}/${MAX_RECONNECT_ATTEMPTS}) in ${(delayMs / 1000).toFixed(0)}s...`,
      setupInstructions: reasonSummary,
    });

    this.clearTimers();
    const retryConfig = this.lastConfig;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (this.intentionalDisconnect || seq !== this.connectSeq) return;
      void this.connectGeminiLive(retryConfig, seq, true);
    }, delayMs);
  }

  private async connectGeminiLive(
    config: LiveVoiceConfig,
    seq: number,
    isReconnect: boolean
  ): Promise<void> {
    this.geminiSessionReady = false;
    this.lastServerError = null;

    // Step 1: Request microphone permission & prepare AudioContexts inside user gesture,
    // WITHOUT starting PCM audio streaming yet (strictly gated until setupComplete/ready).
    if (!this.pcmAudio) {
      this.pcmAudio = new LivePcmAudioController({
        onPcm16kChunk: (base64Pcm, inputLevel) => {
          this.callbacks.onInputLevel(inputLevel);
          if (
            this.geminiSessionReady &&
            base64Pcm &&
            this.ws &&
            this.ws.readyState === WebSocket.OPEN
          ) {
            this.ws.send(JSON.stringify({ type: 'audio', data: base64Pcm }));
          }
        },
        onOutputLevel: (level) => {
          this.callbacks.onOutputLevel(level);
        },
        onPlaybackActiveChange: (isPlaying) => {
          if (
            this.state === 'disconnected' ||
            this.state === 'error' ||
            this.state === 'reconnecting'
          ) {
            return;
          }
          if (isPlaying) {
            if (this.pendingTurnEndAt !== null) {
              this.recordMeasuredLatency(performance.now() - this.pendingTurnEndAt);
              this.pendingTurnEndAt = null;
            }
            this.setState('speaking');
          } else if (this.state === 'speaking' || this.state === 'interrupted') {
            this.setState('listening');
          }
        },
        onSpeechStart: () => {
          if (!this.geminiSessionReady) return;
          if (this.state === 'thinking' || this.state === 'interrupted') {
            this.setState('listening');
          }
        },
        onSpeechEnd: () => {
          if (!this.geminiSessionReady) return;
          this.pendingTurnEndAt = performance.now();
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'speech_end' }));
          }
          if (this.state === 'listening') {
            this.setState('thinking');
          }
        },
        onBargeInDetected: () => {
          if (!this.geminiSessionReady) return;
          this.recordInterruption();
          this.pendingTurnEndAt = null;
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'interrupt' }));
          }
          this.setState('interrupted');
          window.setTimeout(() => {
            if (this.state === 'interrupted') this.setState('listening');
          }, 320);
        },
      });
    }

    this.pcmAudio.setVolume(config.volume);
    this.pcmAudio.setMuted(config.muted);
    this.pcmAudio.setPlaybackRate(config.speakingSpeed);

    try {
      await this.pcmAudio.prepareMicrophone();
    } catch (err) {
      if (seq !== this.connectSeq) return;
      this.pcmAudio.dispose();
      this.pcmAudio = null;
      if (isMicPermissionError(err)) {
        console.warn('[Momo Voice Client] Microphone permission denied:', err);
        this.setState('permission_denied');
        this.callbacks.onError({
          code: 'MICROPHONE_PERMISSION_DENIED',
          message:
            'Microphone permission was denied. Allow microphone access in browser settings and tap Reconnect.',
        });
      } else {
        console.error('[Momo Voice Client] Microphone initialization failed:', err);
        this.setState('error');
        this.callbacks.onError({
          code: 'MICROPHONE_ERROR',
          message: err instanceof Error ? err.message : 'Unable to access microphone device.',
        });
      }
      return;
    }

    if (seq !== this.connectSeq || this.intentionalDisconnect) {
      this.pcmAudio?.dispose();
      this.pcmAudio = null;
      return;
    }

    // Step 2: Open WebSocket (WSS in production HTTPS) and initialize Gemini Live session
    const explicitWsUrl =
      typeof import.meta !== 'undefined' && import.meta.env
        ? (import.meta.env.VITE_VOICE_WS_URL as string | undefined)
        : undefined;
    const wsUrl = buildGeminiLiveWsUrl(window.location, explicitWsUrl);
    console.info(
      `[Momo Voice Client] ${isReconnect ? 'Reconnecting' : 'Connecting'} Gemini Live WebSocket: ${wsUrl}`
    );

    await new Promise<void>((resolve) => {
      let ws: WebSocket;
      try {
        ws = new WebSocket(wsUrl);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Invalid WebSocket URL.';
        console.error('[Momo Voice Client] WebSocket constructor error:', msg);
        this.pcmAudio?.dispose();
        this.pcmAudio = null;
        this.setState('error');
        this.callbacks.onError({
          code: 'WEBSOCKET_INVALID_URL',
          message: `Unable to open WebSocket (${wsUrl}): ${msg}`,
        });
        resolve();
        return;
      }

      this.ws = ws;
      let settled = false;
      let socketOpened = false;
      let sessionWasReady = false;

      const finishPromise = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      this.clearTimers();
      this.setupTimeoutTimer = window.setTimeout(() => {
        if (seq !== this.connectSeq || sessionWasReady) return;
        console.error(
          `[Momo Voice Client] Gemini Live setup timed out after ${SETUP_TIMEOUT_MS}ms (socketOpened=${socketOpened}).`
        );
        this.lastServerError = {
          code: 'GEMINI_SETUP_TIMEOUT',
          message: socketOpened
            ? 'Gemini Live session setup timed out waiting for server ready signal.'
            : `WebSocket connection to ${wsUrl} timed out before opening.`,
          setupInstructions: 'Verify server availability and GEMINI_API_KEY configuration, then tap Reconnect.',
        };
        try {
          ws.close(4000, 'Setup timeout');
        } catch {
          // ignore
        }
      }, SETUP_TIMEOUT_MS);

      ws.onopen = () => {
        if (seq !== this.connectSeq || this.intentionalDisconnect) {
          ws.close(1000, 'Stale connection');
          return;
        }
        socketOpened = true;
        console.info('[Momo Voice Client] WebSocket open; sending Gemini Live start configuration.');
        ws.send(
          JSON.stringify({
            type: 'start',
            config: {
              voiceName: config.voiceName,
              language: config.language,
              personality: config.personality,
              responseLength: config.responseLength,
              humorLevel: config.humorLevel,
              speakingSpeed: config.speakingSpeed,
            },
          })
        );
      };

      ws.onmessage = (event) => {
        if (seq !== this.connectSeq) return;
        const msg = safeParseJsonText<Record<string, unknown>>(String(event.data));
        if (!msg) return;

        const type = msg.type;
        if (type === 'session_opened') {
          console.info('[Momo Voice Client] Upstream Gemini Live session opened; awaiting setupComplete.');
          return;
        }

        if (type === 'ready') {
          if (this.setupTimeoutTimer !== null) {
            window.clearTimeout(this.setupTimeoutTimer);
            this.setupTimeoutTimer = null;
          }
          sessionWasReady = true;
          this.geminiSessionReady = true;
          this.reconnectAttempts = 0;
          this.lastServerError = null;
          this.activeModel = typeof msg.model === 'string' ? msg.model : 'gemini-4-live';
          console.info(`[Momo Voice Client] Gemini Live session ready (model=${this.activeModel}); starting 16kHz audio stream.`);

          // Step 3: Start live audio streaming ONLY after WebSocket & Gemini Live session are ready!
          void this.pcmAudio
            ?.startStreaming()
            .then(() => {
              if (seq !== this.connectSeq || !this.geminiSessionReady) return;
              this.callbacks.onError(null);
              this.setState('listening');
              if (this.initialQueuedCommand) {
                const cmd = this.initialQueuedCommand;
                this.initialQueuedCommand = '';
                this.sendTextPrompt(cmd);
              }
              finishPromise();
            })
            .catch((streamErr) => {
              console.error('[Momo Voice Client] Failed to start audio capture stream:', streamErr);
              this.callbacks.onError({
                code: 'AUDIO_STREAM_ERROR',
                message:
                  streamErr instanceof Error
                    ? streamErr.message
                    : 'Failed to start microphone audio stream.',
              });
              this.setState('error');
              finishPromise();
            });
          return;
        }

        if (type === 'latency' && typeof msg.serverFirstAudioMs === 'number') {
          if (this.pendingTurnEndAt === null) {
            this.recordMeasuredLatency(msg.serverFirstAudioMs);
          }
          return;
        }

        if (type === 'audio' && typeof msg.data === 'string') {
          this.pcmAudio?.enqueuePcm24kBase64(msg.data);
          return;
        }

        if (type === 'input_transcript' && typeof msg.text === 'string') {
          this.callbacks.onUserTranscript(msg.text, false);
          if (this.state === 'listening') {
            this.setState('thinking');
          }
          return;
        }

        if (type === 'output_transcript' && typeof msg.text === 'string') {
          const text = msg.text;
          this.callbacks.onMomoTranscript(text, false, this.activeModel);
          if (text.length >= 4 && Math.abs(text.length - this.lastCueText.length) >= 8) {
            this.lastCueText = text;
            this.callbacks.onBehaviorCue(mapVoiceTranscriptToMomoBehavior(text));
          }
          return;
        }

        if (type === 'interrupted') {
          this.pcmAudio?.interruptPlayback();
          this.recordInterruption();
          this.setState('interrupted');
          window.setTimeout(() => {
            if (this.state === 'interrupted') this.setState('listening');
          }, 320);
          return;
        }

        if (type === 'turn_complete') {
          const inputText = typeof msg.inputText === 'string' ? msg.inputText : '';
          const outputText = typeof msg.outputText === 'string' ? msg.outputText : '';
          if (inputText) this.callbacks.onUserTranscript(inputText, true);
          if (outputText) {
            this.callbacks.onMomoTranscript(outputText, true, this.activeModel);
            this.callbacks.onBehaviorCue(mapVoiceTranscriptToMomoBehavior(outputText));
          }
          this.lastCueText = '';
          if (this.state === 'thinking') {
            this.setState('listening');
          }
          return;
        }

        if (type === 'pending_confirmation' && msg.confirmation) {
          this.callbacks.onPendingConfirmation(msg.confirmation as MomoPendingConfirmation);
          return;
        }

        if (type === 'tool_event' && typeof msg.summary === 'string') {
          this.callbacks.onToolEvent(msg.summary, Boolean(msg.mutatedDb));
          return;
        }

        if (type === 'error') {
          const serverErr = {
            code: typeof msg.code === 'string' ? msg.code : 'VOICE_ERROR',
            message:
              typeof msg.message === 'string' ? msg.message : 'Gemini Live voice error occurred.',
            setupInstructions:
              typeof msg.setupInstructions === 'string' ? msg.setupInstructions : undefined,
          };
          console.error(
            `[Momo Voice Client] Server error frame (code=${serverErr.code}): ${serverErr.message}`
          );
          this.lastServerError = serverErr;
          this.callbacks.onError(serverErr);
          this.setState('error');
          finishPromise();
          return;
        }

        if (type === 'closed') {
          const closeCode = typeof msg.closeCode === 'number' ? msg.closeCode : 1000;
          const reason = typeof msg.reason === 'string' ? msg.reason : 'Gemini Live session closed.';
          console.warn(
            `[Momo Voice Client] Upstream Gemini Live closed (code=${closeCode}, reason="${reason}")`
          );
          this.geminiSessionReady = false;
          if (!this.intentionalDisconnect && sessionWasReady) {
            this.scheduleGeminiReconnect(seq, reason);
          } else if (this.state !== 'error' && this.state !== 'permission_denied') {
            this.setState('disconnected');
          }
          finishPromise();
        }
      };

      ws.onerror = (event) => {
        if (seq !== this.connectSeq) return;
        console.error(
          `[Momo Voice Client] WebSocket error event (url=${wsUrl}, opened=${socketOpened}, ready=${sessionWasReady})`,
          event
        );
        // Detailed error cause & reconnect decision is handled in onclose where close code/reason are available.
      };

      ws.onclose = (closeEvent) => {
        if (this.setupTimeoutTimer !== null) {
          window.clearTimeout(this.setupTimeoutTimer);
          this.setupTimeoutTimer = null;
        }
        if (this.ws === ws) {
          this.ws = null;
        }
        this.geminiSessionReady = false;

        if (seq !== this.connectSeq || this.intentionalDisconnect) {
          this.pcmAudio?.dispose();
          this.pcmAudio = null;
          finishPromise();
          return;
        }

        const stage: 'handshake' | 'setup' | 'active' = sessionWasReady
          ? 'active'
          : socketOpened
            ? 'setup'
            : 'handshake';
        const closeSummary = describeWebSocketClose(
          closeEvent.code,
          closeEvent.reason || '',
          closeEvent.wasClean,
          stage
        );
        console.warn(
          `[Momo Voice Client] WebSocket closed (stage=${stage}, code=${closeEvent.code}, clean=${closeEvent.wasClean}, reason="${closeEvent.reason || 'none'}")`
        );

        // If server already sent a specific fatal error (e.g. missing API key), surface it directly without retrying
        if (this.lastServerError && isFatalVoiceErrorCode(this.lastServerError.code)) {
          this.pcmAudio?.dispose();
          this.pcmAudio = null;
          this.setState('error');
          this.callbacks.onError(this.lastServerError);
          finishPromise();
          return;
        }

        // Unexpected disconnect of a previously live session (or reconnect attempt) -> exponential backoff!
        if (sessionWasReady || isReconnect) {
          this.scheduleGeminiReconnect(seq, this.lastServerError?.message || closeSummary);
          finishPromise();
          return;
        }

        // Initial handshake or setup failure -> run diagnostic probe to reveal the true cause
        if (stage === 'handshake') {
          void this.diagnoseGeminiLiveFailure(wsUrl, closeEvent.code, closeEvent.reason || '').then(
            (diagnosis) => {
              if (seq !== this.connectSeq || this.intentionalDisconnect) return;
              console.error(
                `[Momo Voice Client] Handshake diagnosis (code=${diagnosis.code}): ${diagnosis.message}`
              );
              this.pcmAudio?.dispose();
              this.pcmAudio = null;
              this.setState('error');
              this.callbacks.onError(diagnosis);
              finishPromise();
            }
          );
          return;
        }

        // Setup failed after WS opened
        this.pcmAudio?.dispose();
        this.pcmAudio = null;
        this.setState('error');
        this.callbacks.onError(
          this.lastServerError ?? {
            code: `WS_CLOSE_${closeEvent.code}`,
            message: closeSummary,
            setupInstructions: 'Check server logs and GEMINI_API_KEY configuration, then tap Reconnect.',
          }
        );
        finishPromise();
      };
    });
  }

  private async connectOpenAIRealtime(config: LiveVoiceConfig, seq: number): Promise<void> {
    let tokenData: { clientSecret: string; model: string; voice: string };
    try {
      const res = await fetch('/api/voice/openai-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          config: {
            voiceName: config.voiceName,
            language: config.language,
            personality: config.personality,
            responseLength: config.responseLength,
            humorLevel: config.humorLevel,
            speakingSpeed: config.speakingSpeed,
          },
        }),
      });
      if (seq !== this.connectSeq) return;

      const rawText = await res.text();
      const data = safeParseJsonText<{
        clientSecret?: unknown;
        model?: unknown;
        voice?: unknown;
        code?: unknown;
        error?: unknown;
        setupInstructions?: unknown;
      }>(rawText);

      if (!res.ok) {
        this.setState('error');
        this.callbacks.onError({
          code: typeof data?.code === 'string' ? data.code : 'OPENAI_SESSION_FAILED',
          message: extractFriendlyErrorMessage(
            rawText,
            `Failed to start OpenAI Realtime voice session (HTTP ${res.status}).`
          ),
          setupInstructions:
            typeof data?.setupInstructions === 'string' ? data.setupInstructions : undefined,
        });
        return;
      }

      const clientSecret = typeof data?.clientSecret === 'string' ? data.clientSecret.trim() : '';
      if (!clientSecret) {
        this.setState('error');
        this.callbacks.onError({
          code: 'OPENAI_SESSION_INVALID',
          message: 'Voice server returned an invalid or empty OpenAI session token.',
        });
        return;
      }

      tokenData = {
        clientSecret,
        model: typeof data?.model === 'string' && data.model.trim() ? data.model.trim() : 'gpt-realtime',
        voice: typeof data?.voice === 'string' && data.voice.trim() ? data.voice.trim() : config.voiceName,
      };
      this.activeModel = tokenData.model;
    } catch (err) {
      if (seq !== this.connectSeq) return;
      this.setState('error');
      this.callbacks.onError({
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Network error requesting OpenAI voice token.',
      });
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (seq !== this.connectSeq) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      this.oaiMicStream = stream;
      for (const track of stream.getAudioTracks()) {
        track.enabled = !this.muted;
      }
    } catch (err) {
      if (seq !== this.connectSeq) return;
      if (isMicPermissionError(err)) {
        this.setState('permission_denied');
        this.callbacks.onError({
          code: 'MICROPHONE_PERMISSION_DENIED',
          message:
            'Microphone permission was denied. Allow microphone access in browser settings and tap Reconnect.',
        });
      } else {
        this.setState('error');
        this.callbacks.onError({
          code: 'MICROPHONE_ERROR',
          message: err instanceof Error ? err.message : 'Unable to access microphone.',
        });
      }
      return;
    }

    try {
      const pc = new RTCPeerConnection();
      this.pc = pc;

      const remoteAudio = document.createElement('audio');
      remoteAudio.autoplay = true;
      remoteAudio.volume = this.volume;
      this.oaiRemoteAudioEl = remoteAudio;

      pc.ontrack = (event) => {
        const remoteStream = event.streams[0];
        if (!remoteStream) return;
        remoteAudio.srcObject = remoteStream;
        void remoteAudio.play().catch(() => {});
        this.attachOpenAIAudioMeters(stream, remoteStream);
      };

      pc.onconnectionstatechange = () => {
        if (seq !== this.connectSeq) return;
        if (pc.connectionState === 'failed') {
          this.disconnect();
          this.setState('error');
          this.callbacks.onError({
            code: 'OPENAI_WEBRTC_FAILED',
            message: 'OpenAI Realtime WebRTC connection failed. Tap Reconnect to try again.',
          });
        }
      };

      for (const track of stream.getAudioTracks()) {
        pc.addTrack(track, stream);
      }

      const dc = pc.createDataChannel('oai-events');
      this.dc = dc;

      dc.onopen = () => {
        if (seq !== this.connectSeq) return;
        this.setState('listening');
        if (this.initialQueuedCommand) {
          const cmd = this.initialQueuedCommand;
          this.initialQueuedCommand = '';
          this.sendTextPrompt(cmd);
        }
      };

      dc.onmessage = (event) => {
        if (seq !== this.connectSeq) return;
        const evt = safeParseJsonText<Record<string, unknown>>(String(event.data));
        if (!evt) return;
        void this.handleOpenAIEvent(evt);
      };

      dc.onerror = () => {
        if (seq !== this.connectSeq) return;
        this.callbacks.onError({
          code: 'OPENAI_DATACHANNEL_ERROR',
          message: 'OpenAI Realtime data channel encountered an error.',
        });
      };

      dc.onclose = () => {
        if (seq !== this.connectSeq) return;
        if (this.state !== 'error' && this.state !== 'permission_denied') {
          this.setState('disconnected');
        }
      };

      const offer = await pc.createOffer();
      if (!offer.sdp) {
        throw new Error('Browser failed to generate a valid WebRTC SDP offer.');
      }
      await pc.setLocalDescription(offer);
      if (seq !== this.connectSeq) return;

      const sdpRes = await fetch('https://api.openai.com/v1/realtime/calls', {
        method: 'POST',
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${tokenData.clientSecret}`,
          'Content-Type': 'application/sdp',
        },
      });
      if (seq !== this.connectSeq) return;

      const answerSdp = await sdpRes.text();
      if (!sdpRes.ok) {
        throw new Error(
          extractFriendlyErrorMessage(
            answerSdp,
            `OpenAI WebRTC SDP negotiation failed (HTTP ${sdpRes.status}).`
          )
        );
      }

      if (!answerSdp.trim().startsWith('v=')) {
        throw new Error('OpenAI Realtime API returned an invalid WebRTC SDP answer.');
      }

      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
    } catch (err) {
      if (seq !== this.connectSeq) return;
      this.disconnect();
      this.setState('error');
      this.callbacks.onError({
        code: 'OPENAI_WEBRTC_FAILED',
        message: err instanceof Error ? err.message : 'OpenAI Realtime WebRTC connection failed.',
      });
    }
  }

  private attachOpenAIAudioMeters(localStream: MediaStream, remoteStream: MediaStream): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      this.oaiMeterCtx = ctx;

      const inSrc = ctx.createMediaStreamSource(localStream);
      const inAnalyser = ctx.createAnalyser();
      inAnalyser.fftSize = 256;
      inSrc.connect(inAnalyser);

      const outSrc = ctx.createMediaStreamSource(remoteStream);
      const outAnalyser = ctx.createAnalyser();
      outAnalyser.fftSize = 256;
      outSrc.connect(outAnalyser);

      const inBuf = new Float32Array(256);
      const outBuf = new Float32Array(256);

      const loop = () => {
        inAnalyser.getFloatTimeDomainData(inBuf);
        outAnalyser.getFloatTimeDomainData(outBuf);
        this.callbacks.onInputLevel(this.muted ? 0 : computeRmsLevel(inBuf));
        const outLvl = computeRmsLevel(outBuf);
        this.callbacks.onOutputLevel(outLvl);
        if (outLvl > 0.055 && !this.oaiIsSpeaking) {
          this.oaiIsSpeaking = true;
          if (this.pendingTurnEndAt !== null) {
            this.recordMeasuredLatency(performance.now() - this.pendingTurnEndAt);
            this.pendingTurnEndAt = null;
          }
          this.setState('speaking');
        } else if (outLvl < 0.025 && this.oaiIsSpeaking) {
          this.oaiIsSpeaking = false;
          if (this.state === 'speaking') this.setState('listening');
        }
        this.oaiMeterRafId = requestAnimationFrame(loop);
      };
      this.oaiMeterRafId = requestAnimationFrame(loop);
    } catch {
      // Non-fatal if AudioContext metering is blocked
    }
  }

  private async handleOpenAIEvent(evt: Record<string, unknown>): Promise<void> {
    const type = typeof evt.type === 'string' ? evt.type : '';
    if (type === 'input_audio_buffer.speech_started') {
      if (this.oaiIsSpeaking || this.state === 'speaking') {
        this.recordInterruption();
        if (this.dc && this.dc.readyState === 'open') {
          this.dc.send(JSON.stringify({ type: 'response.cancel' }));
          this.dc.send(JSON.stringify({ type: 'output_audio_buffer.clear' }));
        }
      }
      this.oaiIsSpeaking = false;
      this.setState('interrupted');
      window.setTimeout(() => {
        if (this.state === 'interrupted') this.setState('listening');
      }, 320);
      return;
    }
    if (type === 'input_audio_buffer.speech_stopped') {
      this.pendingTurnEndAt = performance.now();
      this.setState('thinking');
      return;
    }
    if (type === 'conversation.item.input_audio_transcription.completed') {
      const transcript = typeof evt.transcript === 'string' ? evt.transcript.trim() : '';
      if (transcript) this.callbacks.onUserTranscript(transcript, true);
      return;
    }
    if (
      type === 'response.output_audio_transcript.delta' ||
      type === 'response.audio_transcript.delta'
    ) {
      const delta = typeof evt.delta === 'string' ? evt.delta : '';
      this.oaiCurrentMomoText += delta;
      this.callbacks.onMomoTranscript(this.oaiCurrentMomoText, false, this.activeModel);
      if (this.oaiCurrentMomoText.length >= 4) {
        this.callbacks.onBehaviorCue(mapVoiceTranscriptToMomoBehavior(this.oaiCurrentMomoText));
      }
      return;
    }
    if (
      type === 'response.output_audio_transcript.done' ||
      type === 'response.audio_transcript.done'
    ) {
      const finalText =
        typeof evt.transcript === 'string' ? evt.transcript.trim() : this.oaiCurrentMomoText.trim();
      if (finalText) {
        this.callbacks.onMomoTranscript(finalText, true, this.activeModel);
        this.callbacks.onBehaviorCue(mapVoiceTranscriptToMomoBehavior(finalText));
      }
      this.oaiCurrentMomoText = '';
      return;
    }
    if (type === 'response.function_call_arguments.done') {
      const toolName = typeof evt.name === 'string' ? evt.name : '';
      const callId = typeof evt.call_id === 'string' ? evt.call_id : '';
      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs =
          typeof evt.arguments === 'string' && evt.arguments
            ? (JSON.parse(evt.arguments) as Record<string, unknown>)
            : {};
      } catch {
        parsedArgs = {};
      }

      if (toolName && callId && this.dc && this.dc.readyState === 'open') {
        try {
          const res = await fetch('/api/voice/tool', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ toolName, args: parsedArgs }),
          });
          const rawText = await res.text();
          const data =
            safeParseJsonText<{
              pendingConfirmation?: MomoPendingConfirmation;
              summary?: unknown;
              mutatedDb?: unknown;
              responsePayload?: Record<string, unknown>;
            }>(rawText) ?? {};

          if (res.ok) {
            if (data.pendingConfirmation) {
              this.callbacks.onPendingConfirmation(data.pendingConfirmation);
            } else if (typeof data.summary === 'string' && data.summary) {
              this.callbacks.onToolEvent(data.summary, Boolean(data.mutatedDb));
            }
          }
          if (this.dc && this.dc.readyState === 'open') {
            this.dc.send(
              JSON.stringify({
                type: 'conversation.item.create',
                item: {
                  type: 'function_call_output',
                  call_id: callId,
                  output: JSON.stringify(
                    res.ok ? (data.responsePayload ?? { ok: true }) : { ok: false, error: 'Tool execution failed' }
                  ),
                },
              })
            );
            this.dc.send(JSON.stringify({ type: 'response.create' }));
          }
        } catch {
          // non-fatal
        }
      }
      return;
    }
    if (type === 'error') {
      const errObj = evt.error as { message?: string } | undefined;
      this.callbacks.onError({
        code: 'OPENAI_REALTIME_EVENT_ERROR',
        message: errObj?.message || 'OpenAI Realtime error event received.',
      });
    }
  }

  /**
   * Updates answer length / language / personality mid-conversation without dropping the call.
   */
  public async updateSessionConfig(config: LiveVoiceConfig): Promise<void> {
    this.setVolume(config.volume);
    this.setMuted(config.muted);
    this.setSpeakingSpeed(config.speakingSpeed);

    if (this.activeProvider === 'gemini_live' && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'update_config',
          config: {
            voiceName: config.voiceName,
            language: config.language,
            personality: config.personality,
            responseLength: config.responseLength,
            humorLevel: config.humorLevel,
            speakingSpeed: config.speakingSpeed,
          },
        })
      );
      return;
    }

    if (this.activeProvider === 'openai_realtime' && this.dc && this.dc.readyState === 'open') {
      try {
        const res = await fetch('/api/voice/instructions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ provider: 'openai_realtime', config }),
        });
        if (!res.ok) return;
        const parsed = safeParseJsonText<{ instructions?: unknown }>(await res.text());
        if (!parsed || typeof parsed.instructions !== 'string' || !parsed.instructions.trim()) {
          return;
        }
        if (this.dc && this.dc.readyState === 'open') {
          this.dc.send(
            JSON.stringify({
              type: 'session.update',
              session: {
                type: 'realtime',
                instructions: parsed.instructions,
              },
            })
          );
        }
      } catch {
        // non-fatal
      }
    }
  }

  public stopSpeaking(): void {
    this.recordInterruption();
    this.pendingTurnEndAt = null;
    if (this.activeProvider === 'gemini_live') {
      this.pcmAudio?.interruptPlayback();
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'interrupt' }));
      }
      this.setState('interrupted');
      window.setTimeout(() => {
        if (this.state === 'interrupted') this.setState('listening');
      }, 320);
    } else if (this.dc && this.dc.readyState === 'open') {
      this.oaiIsSpeaking = false;
      this.dc.send(JSON.stringify({ type: 'response.cancel' }));
      this.dc.send(JSON.stringify({ type: 'output_audio_buffer.clear' }));
      this.setState('interrupted');
      window.setTimeout(() => {
        if (this.state === 'interrupted') this.setState('listening');
      }, 320);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.pcmAudio?.setMuted(muted);
    if (this.oaiMicStream) {
      for (const track of this.oaiMicStream.getAudioTracks()) {
        track.enabled = !muted;
      }
    }
    if (muted) this.callbacks.onInputLevel(0);
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.pcmAudio?.setVolume(this.volume);
    if (this.oaiRemoteAudioEl) {
      this.oaiRemoteAudioEl.volume = this.volume;
    }
  }

  public setSpeakingSpeed(speed: number): void {
    this.pcmAudio?.setPlaybackRate(speed);
  }

  public sendTextPrompt(text: string): void {
    const trimmed = text.trim();
    if (!trimmed) return;
    this.pendingTurnEndAt = performance.now();
    if (
      this.activeProvider === 'gemini_live' &&
      this.geminiSessionReady &&
      this.ws &&
      this.ws.readyState === WebSocket.OPEN
    ) {
      this.callbacks.onUserTranscript(trimmed, true);
      this.setState('thinking');
      this.ws.send(JSON.stringify({ type: 'text', text: trimmed }));
    } else if (this.dc && this.dc.readyState === 'open') {
      this.callbacks.onUserTranscript(trimmed, true);
      this.setState('thinking');
      this.dc.send(
        JSON.stringify({
          type: 'conversation.item.create',
          item: {
            type: 'message',
            role: 'user',
            content: [{ type: 'input_text', text: trimmed }],
          },
        })
      );
      this.dc.send(JSON.stringify({ type: 'response.create' }));
    }
  }

  public requestExplainMore(): void {
    this.sendTextPrompt('Explain more with a clear example.');
  }

  public disconnect(): void {
    this.connectSeq += 1;
    this.intentionalDisconnect = true;
    this.geminiSessionReady = false;
    this.reconnectAttempts = 0;
    this.lastServerError = null;
    this.clearTimers();

    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'stop' }));
        }
        this.ws.close(1000, 'User ended conversation');
      } catch {
        // ignore
      }
      this.ws = null;
    }

    this.pcmAudio?.dispose();
    this.pcmAudio = null;

    if (this.oaiMeterRafId) {
      cancelAnimationFrame(this.oaiMeterRafId);
      this.oaiMeterRafId = 0;
    }
    void this.oaiMeterCtx?.close();
    this.oaiMeterCtx = null;

    try {
      this.dc?.close();
      this.pc?.close();
    } catch {
      // ignore
    }
    this.dc = null;
    this.pc = null;

    if (this.oaiMicStream) {
      for (const track of this.oaiMicStream.getTracks()) {
        track.stop();
      }
      this.oaiMicStream = null;
    }

    if (this.oaiRemoteAudioEl) {
      this.oaiRemoteAudioEl.pause();
      this.oaiRemoteAudioEl.srcObject = null;
      this.oaiRemoteAudioEl = null;
    }

    this.oaiCurrentMomoText = '';
    this.oaiIsSpeaking = false;
    this.pendingTurnEndAt = null;
    this.callbacks.onInputLevel(0);
    this.callbacks.onOutputLevel(0);
    this.setState('disconnected');
  }
}

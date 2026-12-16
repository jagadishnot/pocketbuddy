/**
 * Pure PCM audio conversion helpers (16-bit signed little-endian), local VAD /
 * barge-in detector, and low-latency 16 kHz capture + gapless 24 kHz playback engine.
 */

export function downsampleFloat32(
  input: Float32Array,
  inputSampleRate: number,
  targetSampleRate: number
): Float32Array {
  if (inputSampleRate === targetSampleRate || inputSampleRate <= 0 || targetSampleRate <= 0) {
    return input;
  }
  const ratio = inputSampleRate / targetSampleRate;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;

  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.min(input.length, Math.round((offsetResult + 1) * ratio));
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer; i++) {
      accum += input[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

export function float32ToInt16Pcm(samples: Float32Array): Int16Array {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    out[i] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
  }
  return out;
}

export function int16PcmToFloat32(pcmBytes: Uint8Array): Float32Array<ArrayBuffer> {
  const sampleCount = Math.floor(pcmBytes.byteLength / 2);
  const view = new DataView(pcmBytes.buffer, pcmBytes.byteOffset, sampleCount * 2);
  const out = new Float32Array(new ArrayBuffer(sampleCount * 4));
  for (let i = 0; i < sampleCount; i++) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(base64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function computeRmsLevel(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / samples.length);
  // Normalize conversational speech (~0.02 - 0.28 RMS) smoothly to 0..1
  return Math.max(0, Math.min(1, rms * 4.2));
}

export type LocalVadEvent = 'none' | 'speech_start' | 'speech_end' | 'barge_in';

/**
 * Pure, testable client-side voice activity & barge-in detector.
 * Detects end-of-speech quickly (~360ms quiet) for accurate latency measurement
 * and detects sustained user speech while Momo is speaking for instant barge-in.
 */
export class LocalVoiceActivityTracker {
  private speakingNow = false;
  private lastVoiceMs = 0;
  private bargeInAccumMs = 0;
  private bargeInFired = false;

  private readonly speechThreshold: number;
  private readonly bargeInThreshold: number;
  private readonly silenceHoldMs: number;
  private readonly bargeInHoldMs: number;

  constructor(options?: {
    speechThreshold?: number;
    bargeInThreshold?: number;
    silenceHoldMs?: number;
    bargeInHoldMs?: number;
  }) {
    this.speechThreshold = options?.speechThreshold ?? 0.085;
    this.bargeInThreshold = options?.bargeInThreshold ?? 0.16;
    this.silenceHoldMs = options?.silenceHoldMs ?? 360;
    this.bargeInHoldMs = options?.bargeInHoldMs ?? 120;
  }

  public reset(): void {
    this.speakingNow = false;
    this.lastVoiceMs = 0;
    this.bargeInAccumMs = 0;
    this.bargeInFired = false;
  }

  public update(params: {
    inputLevel: number;
    chunkDurationMs: number;
    nowMs: number;
    assistantIsSpeaking: boolean;
  }): LocalVadEvent {
    const { inputLevel, chunkDurationMs, nowMs, assistantIsSpeaking } = params;

    // Barge-in detection while Momo is actively speaking (browser AEC suppresses echo)
    if (assistantIsSpeaking) {
      if (inputLevel >= this.bargeInThreshold) {
        this.bargeInAccumMs += chunkDurationMs;
        if (!this.bargeInFired && this.bargeInAccumMs >= this.bargeInHoldMs) {
          this.bargeInFired = true;
          this.speakingNow = true;
          this.lastVoiceMs = nowMs;
          return 'barge_in';
        }
      } else {
        this.bargeInAccumMs = Math.max(0, this.bargeInAccumMs - chunkDurationMs * 1.5);
      }
      return 'none';
    }

    // Assistant is not speaking — reset barge-in latch
    this.bargeInAccumMs = 0;
    this.bargeInFired = false;

    if (inputLevel >= this.speechThreshold) {
      this.lastVoiceMs = nowMs;
      if (!this.speakingNow) {
        this.speakingNow = true;
        return 'speech_start';
      }
      return 'none';
    }

    if (this.speakingNow && nowMs - this.lastVoiceMs >= this.silenceHoldMs) {
      this.speakingNow = false;
      return 'speech_end';
    }

    return 'none';
  }
}

export interface LivePcmAudioCallbacks {
  onPcm16kChunk: (base64Pcm: string, inputLevel: number) => void;
  onOutputLevel: (outputLevel: number) => void;
  onPlaybackActiveChange: (isPlaying: boolean) => void;
  onSpeechStart?: () => void;
  onSpeechEnd?: () => void;
  onBargeInDetected?: () => void;
}

/**
 * Low-latency Web Audio engine for Gemini Live:
 * - Captures mic at 16 kHz in 1024-sample (~64ms) chunks with AEC + noiseSuppression + AGC
 * - Runs local VAD for end-of-speech latency timing & instant barge-in interruption
 * - Plays back 24 kHz signed 16-bit PCM gaplessly with 8ms initial scheduling cushion
 * - Computes live output RMS via AnalyserNode to drive Momo's 3D OLED mouth lip-sync
 */
export class LivePcmAudioController {
  private micStream: MediaStream | null = null;
  private inputCtx: AudioContext | null = null;
  private inputSource: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private silentSink: GainNode | null = null;

  private outputCtx: AudioContext | null = null;
  private outputGain: GainNode | null = null;
  private outputAnalyser: AnalyserNode | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private meterRafId = 0;
  private meterBuffer = new Float32Array(256);
  private vad = new LocalVoiceActivityTracker();

  private micMuted = false;
  private volume = 0.85;
  private playbackRate = 1.05;
  private playing = false;
  private callbacks: LivePcmAudioCallbacks;

  constructor(callbacks: LivePcmAudioCallbacks) {
    this.callbacks = callbacks;
  }

  /**
   * Step 1 (inside user gesture): requests microphone permission and unlocks AudioContexts
   * without starting the live PCM stream yet.
   */
  public async prepareMicrophone(): Promise<MediaStream> {
    if (this.micStream) {
      return this.micStream;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone capture is not supported in this browser.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        sampleRate: 16000,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    this.micStream = stream;
    for (const track of stream.getAudioTracks()) {
      track.enabled = !this.micMuted;
    }
    this.vad.reset();

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!this.inputCtx) {
      this.inputCtx = new AudioCtx({ sampleRate: 16000 });
    }
    if (this.inputCtx.state === 'suspended') {
      await this.inputCtx.resume();
    }

    this.ensureOutputContext();
    if (this.outputCtx && this.outputCtx.state === 'suspended') {
      await this.outputCtx.resume();
    }

    return stream;
  }

  /**
   * Step 2 (called ONLY after Gemini Live WebSocket session emits ready / setupComplete):
   * starts capturing and streaming 16 kHz PCM frames and output metering.
   */
  public async startStreaming(): Promise<void> {
    if (!this.micStream || !this.inputCtx) {
      await this.prepareMicrophone();
    }
    if (!this.micStream || !this.inputCtx) return;

    if (this.inputCtx.state === 'suspended') {
      await this.inputCtx.resume();
    }

    if (this.processorNode) {
      // Already streaming
      return;
    }

    this.vad.reset();
    this.inputSource = this.inputCtx.createMediaStreamSource(this.micStream);
    // 1024 samples @ 16kHz ~= 64ms chunks for ultra-low Alexa-like capture latency
    this.processorNode = this.inputCtx.createScriptProcessor(1024, 1, 1);
    this.silentSink = this.inputCtx.createGain();
    this.silentSink.gain.value = 0;

    this.processorNode.onaudioprocess = (event) => {
      if (this.micMuted) {
        this.callbacks.onPcm16kChunk('', 0);
        return;
      }
      const rawChannel = event.inputBuffer.getChannelData(0);
      const sourceRate = this.inputCtx?.sampleRate ?? 16000;
      const pcmFloat = downsampleFloat32(rawChannel, sourceRate, 16000);
      const level = computeRmsLevel(pcmFloat);
      const chunkDurationMs = (pcmFloat.length / 16000) * 1000;

      const vadEvent = this.vad.update({
        inputLevel: level,
        chunkDurationMs,
        nowMs: performance.now(),
        assistantIsSpeaking: this.playing,
      });

      if (vadEvent === 'barge_in') {
        this.interruptPlayback();
        this.callbacks.onBargeInDetected?.();
      } else if (vadEvent === 'speech_start') {
        this.callbacks.onSpeechStart?.();
      } else if (vadEvent === 'speech_end') {
        this.callbacks.onSpeechEnd?.();
      }

      const int16 = float32ToInt16Pcm(pcmFloat);
      const bytes = new Uint8Array(int16.buffer, int16.byteOffset, int16.byteLength);
      this.callbacks.onPcm16kChunk(bytesToBase64(bytes), level);
    };

    this.inputSource.connect(this.processorNode);
    this.processorNode.connect(this.silentSink);
    this.silentSink.connect(this.inputCtx.destination);

    this.ensureOutputContext();
    this.startOutputMeterLoop();
  }

  /**
   * Pauses PCM capture without releasing microphone permission (used during automatic reconnect).
   */
  public pauseStreaming(): void {
    this.interruptPlayback();
    this.vad.reset();
    try {
      this.processorNode?.disconnect();
      this.inputSource?.disconnect();
      this.silentSink?.disconnect();
    } catch {
      // ignore
    }
    this.processorNode = null;
    this.inputSource = null;
    this.silentSink = null;
  }

  public async startMicrophone(): Promise<MediaStream> {
    const stream = await this.prepareMicrophone();
    await this.startStreaming();
    return stream;
  }

  private ensureOutputContext(): void {
    if (this.outputCtx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.outputCtx = new AudioCtx({ sampleRate: 24000 });
    this.outputGain = this.outputCtx.createGain();
    this.outputGain.gain.value = this.volume;
    this.outputAnalyser = this.outputCtx.createAnalyser();
    this.outputAnalyser.fftSize = 256;
    this.outputGain.connect(this.outputAnalyser);
    this.outputAnalyser.connect(this.outputCtx.destination);
    this.nextStartTime = this.outputCtx.currentTime;
  }

  public enqueuePcm24kBase64(base64Pcm: string): void {
    this.ensureOutputContext();
    if (!this.outputCtx || !this.outputGain) return;
    if (this.outputCtx.state === 'suspended') {
      void this.outputCtx.resume();
    }

    const bytes = base64ToBytes(base64Pcm);
    const floatSamples = int16PcmToFloat32(bytes);
    if (floatSamples.length === 0) return;

    const audioBuffer = this.outputCtx.createBuffer(1, floatSamples.length, 24000);
    audioBuffer.copyToChannel(floatSamples, 0);

    const source = this.outputCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.playbackRate.value = this.playbackRate;
    source.connect(this.outputGain);

    const now = this.outputCtx.currentTime;
    // Tight 8ms initial cushion for fast first-audio start while preserving gapless scheduling
    const startAt = Math.max(now + 0.008, this.nextStartTime);
    const effectiveDuration = audioBuffer.duration / Math.max(0.5, this.playbackRate);
    this.nextStartTime = startAt + effectiveDuration;

    this.activeSources.add(source);
    if (!this.playing) {
      this.playing = true;
      this.callbacks.onPlaybackActiveChange(true);
    }

    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0 && this.playing) {
        this.playing = false;
        this.callbacks.onPlaybackActiveChange(false);
        this.callbacks.onOutputLevel(0);
      }
    };

    source.start(startAt);
  }

  public interruptPlayback(): void {
    for (const src of this.activeSources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.activeSources.clear();
    if (this.outputCtx) {
      this.nextStartTime = this.outputCtx.currentTime;
    }
    if (this.playing) {
      this.playing = false;
      this.callbacks.onPlaybackActiveChange(false);
    }
    this.callbacks.onOutputLevel(0);
  }

  public setMuted(muted: boolean): void {
    this.micMuted = muted;
    if (this.micStream) {
      for (const track of this.micStream.getAudioTracks()) {
        track.enabled = !muted;
      }
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.outputGain && this.outputCtx) {
      this.outputGain.gain.setTargetAtTime(this.volume, this.outputCtx.currentTime, 0.02);
    }
  }

  public setPlaybackRate(rate: number): void {
    this.playbackRate = Math.max(0.75, Math.min(1.35, rate));
  }

  private startOutputMeterLoop(): void {
    if (this.meterRafId) cancelAnimationFrame(this.meterRafId);
    const tick = () => {
      if (this.outputAnalyser && this.playing) {
        this.outputAnalyser.getFloatTimeDomainData(this.meterBuffer);
        const level = computeRmsLevel(this.meterBuffer);
        this.callbacks.onOutputLevel(level);
      } else {
        this.callbacks.onOutputLevel(0);
      }
      this.meterRafId = requestAnimationFrame(tick);
    };
    this.meterRafId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    if (this.meterRafId) {
      cancelAnimationFrame(this.meterRafId);
      this.meterRafId = 0;
    }
    this.interruptPlayback();
    this.vad.reset();
    try {
      this.processorNode?.disconnect();
      this.inputSource?.disconnect();
      this.silentSink?.disconnect();
    } catch {
      // ignore
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) {
        track.stop();
      }
      this.micStream = null;
    }
    void this.inputCtx?.close();
    void this.outputCtx?.close();
    this.inputCtx = null;
    this.outputCtx = null;
    this.outputGain = null;
    this.outputAnalyser = null;
    this.processorNode = null;
    this.inputSource = null;
    this.silentSink = null;
  }
}

import type { VoiceStyle } from '../types/robot';

export interface VoiceConfig {
  style: VoiceStyle;
  volume: number; // 0..1
  muted: boolean;
}

const VOICE_STYLE_PARAMS: Record<VoiceStyle, { pitch: number; rate: number }> = {
  cute: { pitch: 1.42, rate: 1.08 },
  funny: { pitch: 1.56, rate: 1.16 },
  calm: { pitch: 1.02, rate: 0.92 },
  professional: { pitch: 0.98, rate: 1.0 },
  robotic: { pitch: 0.72, rate: 0.96 },
};

export interface SpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

/**
 * VoiceAssistant wrapping browser Web Speech API (TTS + STT) with deterministic
 * duration fallback so mouth animations stay synchronized even in headless or muted sessions.
 */
class VoiceAssistantController {
  private config: VoiceConfig = {
    style: 'cute',
    volume: 0.85,
    muted: false,
  };
  private fallbackTimer: number | null = null;
  private recognition: SpeechRecognitionLike | null = null;

  public updateConfig(partial: Partial<VoiceConfig>): void {
    this.config = { ...this.config, ...partial };
  }

  public getConfig(): VoiceConfig {
    return { ...this.config };
  }

  public isSttSupported(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }

  public isTtsSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public stopSpeaking(): void {
    if (this.fallbackTimer !== null) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.isTtsSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore sandboxed TTS cancellation errors
      }
    }
  }

  public speak(
    text: string,
    overrideStyle?: VoiceStyle,
    callbacks?: SpeakCallbacks
  ): number {
    this.stopSpeaking();

    const style = overrideStyle ?? this.config.style;
    const params = VOICE_STYLE_PARAMS[style];
    const wordCount = Math.max(2, text.trim().split(/\s+/).length);
    const estimatedMs = Math.max(1200, Math.min(5500, Math.round((wordCount * 420) / params.rate)));

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      if (this.fallbackTimer !== null) {
        window.clearTimeout(this.fallbackTimer);
        this.fallbackTimer = null;
      }
      callbacks?.onEnd?.();
    };

    callbacks?.onStart?.();

    // Fallback timer guarantees mouth animation stops cleanly even if SpeechSynthesis does not fire onend
    this.fallbackTimer = window.setTimeout(finishOnce, estimatedMs + 300);

    if (!this.config.muted && this.config.volume > 0.01 && this.isTtsSupported()) {
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.pitch = params.pitch;
        utterance.rate = params.rate;
        utterance.volume = this.config.volume;
        utterance.onend = finishOnce;
        utterance.onerror = finishOnce;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Timer fallback handles completion
      }
    }

    return estimatedMs;
  }

  public startListening(handlers: {
    onResult: (transcript: string) => void;
    onError: (message: string) => void;
    onEnd: () => void;
  }): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      handlers.onError('Browser speech recognition is unavailable here. Use the text prompt below.');
      handlers.onEnd();
      return false;
    }

    this.stopListening();
    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          handlers.onResult(transcript);
        }
      };
      rec.onerror = (ev) => {
        handlers.onError(ev.error ? `Mic input unavailable (${ev.error}). Try typing below.` : 'Mic error.');
      };
      rec.onend = () => {
        this.recognition = null;
        handlers.onEnd();
      };
      this.recognition = rec;
      rec.start();
      return true;
    } catch {
      handlers.onError('Could not access microphone. Use the text prompt below.');
      handlers.onEnd();
      return false;
    }
  }

  public stopListening(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore
      }
      this.recognition = null;
    }
  }
}

export const voiceAssistant = new VoiceAssistantController();

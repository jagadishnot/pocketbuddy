/**
 * Real browser wake-word listener for "Hey Momo" using Web Speech API SpeechRecognition
 * when available, with honest availability detection and clean microphone handoff.
 */

export interface WakeWordMatchResult {
  matched: boolean;
  trailingCommand: string;
}

/**
 * Pure deterministic matcher for "Hey Momo" wake phrases,
 * also extracting any trailing question spoken right after the wake word.
 */
export function detectHeyMomoWakeWord(rawTranscript: string): WakeWordMatchResult {
  const cleaned = rawTranscript.trim();
  if (!cleaned) return { matched: false, trailingCommand: '' };

  const regex = /\b(?:hey|hi|ok|okay|yo|hello)\s*,?\s*momo\b[,.!?\s]*(.*)$/i;
  const match = cleaned.match(regex);
  if (!match) {
    return { matched: false, trailingCommand: '' };
  }
  return {
    matched: true,
    trailingCommand: (match[1] ?? '').trim(),
  };
}

interface BrowserSpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ isFinal?: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionConstructor(): (new () => BrowserSpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognitionLike;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isWakeWordSupported(): boolean {
  return Boolean(getSpeechRecognitionConstructor());
}

export interface WakeWordListenerCallbacks {
  onWakeDetected: (trailingCommand: string) => void;
  onError: (reason: string) => void;
}

export class HeyMomoWakeWordEngine {
  private recognition: BrowserSpeechRecognitionLike | null = null;
  private active = false;
  private restartTimer: number | null = null;
  private callbacks: WakeWordListenerCallbacks;

  constructor(callbacks: WakeWordListenerCallbacks) {
    this.callbacks = callbacks;
  }

  public start(lang = 'en-US'): boolean {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      this.callbacks.onError(
        'Browser wake-word detection is unavailable here — tap Talk to start talking directly.'
      );
      return false;
    }

    this.stop();
    this.active = true;

    const launch = () => {
      if (!this.active) return;
      try {
        const rec = new Ctor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = lang;

        rec.onresult = (event) => {
          if (!this.active) return;
          for (let i = event.results.length - 1; i >= 0; i--) {
            const phrase = event.results[i]?.[0]?.transcript ?? '';
            const hit = detectHeyMomoWakeWord(phrase);
            if (hit.matched) {
              // Stop wake listener immediately so microphone is free for live PCM/WebRTC stream
              this.stop();
              this.callbacks.onWakeDetected(hit.trailingCommand);
              return;
            }
          }
        };

        rec.onerror = (ev) => {
          const code = ev.error ?? '';
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            this.stop();
            this.callbacks.onError(
              'Microphone permission was denied for "Hey Momo" wake word. Allow mic access or tap Talk.'
            );
          }
        };

        rec.onend = () => {
          if (!this.active) return;
          // Auto-rearm continuous wake listening smoothly
          this.restartTimer = window.setTimeout(() => {
            if (this.active) launch();
          }, 250);
        };

        this.recognition = rec;
        rec.start();
      } catch (err) {
        this.stop();
        this.callbacks.onError(
          err instanceof Error ? err.message : 'Unable to start wake-word listener.'
        );
      }
    };

    launch();
    return true;
  }

  public stop(): void {
    this.active = false;
    if (this.restartTimer !== null) {
      window.clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.recognition) {
      try {
        this.recognition.onend = null;
        this.recognition.onresult = null;
        this.recognition.onerror = null;
        this.recognition.stop();
      } catch {
        // ignore already stopped
      }
      this.recognition = null;
    }
  }
}

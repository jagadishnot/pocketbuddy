import type { MomoPersonality, MomoSoundId } from '../types';

export interface MomoSoundMeta {
  id: MomoSoundId;
  label: string;
  vibe: string;
}

export const MOMO_SOUNDS: MomoSoundMeta[] = [
  { id: 'boop', label: 'Boop', vibe: 'Cute tactile cheek/head boop' },
  { id: 'bloop', label: 'Bloop', vibe: 'Bubbly confirmation pop' },
  { id: 'happy_chirp', label: 'Happy Chirp', vibe: 'Cheerful companion chirp' },
  { id: 'laughing', label: 'Laughing', vibe: 'Bouncy giggle trill' },
  { id: 'thinking', label: 'Thinking', vibe: 'Soft curious sonar chimes' },
  { id: 'excited', label: 'Excited', vibe: 'Rising energetic sparkle' },
  { id: 'greeting', label: 'Greeting', vibe: 'Warm 2-note hello chime' },
  { id: 'sleep', label: 'Sleep', vibe: 'Gentle descending lullaby' },
  { id: 'celebration', label: 'Celebration', vibe: 'Joyful 4-note fanfare' },
  { id: 'funny_reaction', label: 'Funny Reaction', vibe: 'Playful springy boing-chirp' },
];

/**
 * Original procedural Web Audio API synthesizer for PocketBuddy AI – Momo.
 * Zero copyrighted audio files; pitch & envelope dynamically adapt to Momo's active personality.
 */
class MomoSoundEngineClass {
  private ctx: AudioContext | null = null;
  private volume = 0.72;
  private muted = false;
  private personality: MomoPersonality = 'cheerful';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m) this.stopSpeech();
  }

  public setPersonality(p: MomoPersonality): void {
    this.personality = p;
  }

  private getPitchScale(): number {
    switch (this.personality) {
      case 'cheerful':
        return 1.12;
      case 'calm':
        return 0.88;
      case 'funny':
        return 1.24;
      case 'study_buddy':
        return 0.96;
      case 'personalized':
      default:
        return 1.05;
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    startOffset: number,
    duration: number,
    startFreq: number,
    endFreq: number,
    wave: OscillatorType,
    gainPeak: number
  ) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const scale = this.getPitchScale();

    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(80, startFreq * scale), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq * scale), now + duration);

    const peak = Math.max(0.001, gainPeak * this.volume * (this.personality === 'calm' ? 0.72 : 1.0));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public play(sound: MomoSoundId): void {
    if (this.muted || this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    switch (sound) {
      case 'boop':
        this.scheduleTone(ctx, 0, 0.11, 520, 740, 'sine', 0.22);
        break;
      case 'bloop':
        this.scheduleTone(ctx, 0, 0.14, 340, 820, 'sine', 0.22);
        break;
      case 'happy_chirp':
        this.scheduleTone(ctx, 0, 0.09, 640, 980, 'triangle', 0.18);
        this.scheduleTone(ctx, 0.09, 0.12, 820, 1240, 'sine', 0.2);
        break;
      case 'laughing':
        this.scheduleTone(ctx, 0, 0.08, 660, 860, 'sine', 0.18);
        this.scheduleTone(ctx, 0.09, 0.08, 720, 940, 'sine', 0.18);
        this.scheduleTone(ctx, 0.18, 0.09, 780, 1080, 'triangle', 0.19);
        this.scheduleTone(ctx, 0.28, 0.11, 860, 1180, 'sine', 0.16);
        break;
      case 'thinking':
        this.scheduleTone(ctx, 0, 0.14, 420, 480, 'sine', 0.14);
        this.scheduleTone(ctx, 0.18, 0.18, 520, 620, 'sine', 0.14);
        break;
      case 'excited':
        this.scheduleTone(ctx, 0, 0.09, 540, 840, 'triangle', 0.2);
        this.scheduleTone(ctx, 0.08, 0.1, 760, 1140, 'triangle', 0.2);
        this.scheduleTone(ctx, 0.16, 0.15, 980, 1480, 'sine', 0.22);
        break;
      case 'greeting':
        this.scheduleTone(ctx, 0, 0.12, 523, 659, 'sine', 0.2);
        this.scheduleTone(ctx, 0.12, 0.18, 659, 880, 'sine', 0.22);
        break;
      case 'sleep':
        this.scheduleTone(ctx, 0, 0.24, 520, 390, 'sine', 0.14);
        this.scheduleTone(ctx, 0.22, 0.34, 390, 280, 'sine', 0.12);
        break;
      case 'celebration':
        this.scheduleTone(ctx, 0, 0.1, 523, 523, 'triangle', 0.2);
        this.scheduleTone(ctx, 0.1, 0.1, 659, 659, 'triangle', 0.2);
        this.scheduleTone(ctx, 0.2, 0.1, 784, 784, 'triangle', 0.2);
        this.scheduleTone(ctx, 0.3, 0.26, 1046, 1180, 'sine', 0.24);
        break;
      case 'funny_reaction':
        this.scheduleTone(ctx, 0, 0.13, 280, 920, 'sawtooth', 0.11);
        this.scheduleTone(ctx, 0.14, 0.11, 880, 420, 'triangle', 0.16);
        this.scheduleTone(ctx, 0.25, 0.14, 460, 1060, 'sine', 0.18);
        break;
    }
  }

  public speak(
    text: string,
    options?: { onStart?: () => void; onEnd?: () => void }
  ): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      options?.onStart?.();
      window.setTimeout(() => options?.onEnd?.(), Math.min(2200, Math.max(900, text.length * 42)));
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.volume = this.volume;
      utter.pitch = this.personality === 'calm' ? 1.05 : this.personality === 'funny' ? 1.38 : 1.24;
      utter.rate = this.personality === 'calm' ? 0.94 : this.personality === 'cheerful' ? 1.1 : 1.02;
      utter.onstart = () => options?.onStart?.();
      utter.onend = () => options?.onEnd?.();
      utter.onerror = () => options?.onEnd?.();
      window.speechSynthesis.speak(utter);
    } catch {
      options?.onStart?.();
      window.setTimeout(() => options?.onEnd?.(), 1400);
    }
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }
}

export const momoSoundEngine = new MomoSoundEngineClass();

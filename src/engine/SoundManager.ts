import type { SoundEffectId, VoiceStyle } from '../types/robot';

export interface SoundSettings {
  volume: number; // 0..1
  muted: boolean;
  sfxEnabled: boolean;
  profile: VoiceStyle;
}

export const SOUND_EFFECT_CATALOG: { id: SoundEffectId; label: string; styleHint: string }[] = [
  { id: 'startup', label: 'Startup', styleHint: 'Rising chime' },
  { id: 'greeting', label: 'Greeting', styleHint: 'Bloop-boop!' },
  { id: 'happy', label: 'Happy', styleHint: 'Yay!' },
  { id: 'laughing', label: 'Laughing', styleHint: 'Hehe!' },
  { id: 'sad', label: 'Sad', styleHint: 'Aww...' },
  { id: 'confused', label: 'Confused', styleHint: 'Hmm?' },
  { id: 'thinking', label: 'Thinking', styleHint: 'Bloop...' },
  { id: 'sleepy', label: 'Sleepy', styleHint: 'Zzz...' },
  { id: 'surprise', label: 'Surprise', styleHint: 'Woop!' },
  { id: 'celebration', label: 'Celebration', styleHint: 'Ta-da!' },
  { id: 'error', label: 'Error', styleHint: 'Gentle bonk' },
  { id: 'low-battery', label: 'Low Battery', styleHint: 'Power chime' },
  { id: 'button', label: 'Button', styleHint: 'Boop!' },
  { id: 'hand-movement', label: 'Servo Move', styleHint: 'Soft whirr' },
  { id: 'funny', label: 'Funny', styleHint: 'Pew-pew!' },
  { id: 'confirmation', label: 'Confirm', styleHint: 'Ding!' },
  { id: 'goodbye', label: 'Goodbye', styleHint: 'Bye-bye!' },
  { id: 'reminder', label: 'Reminder', styleHint: 'Alert chime' },
  { id: 'dance', label: 'Dance', styleHint: 'Boogie riff!' },
  { id: 'charging-wired', label: 'USB-C Plug', styleHint: 'Cute bloop!' },
  { id: 'charging-dock', label: 'Dock Align', styleHint: 'Soft chime' },
  { id: 'charging-complete', label: 'Full Charge', styleHint: 'Yay! 100%' },
];

const PROFILE_PITCH_MULT: Record<VoiceStyle, number> = {
  cute: 1.18,
  funny: 1.32,
  calm: 0.92,
  professional: 1.0,
  robotic: 0.82,
};

/**
 * Dedicated procedural Web Audio API sound engine for PocketBuddy AI.
 * Synthesizes 100% original cute, expressive, non-annoying companion sound effects
 * with zero external audio file dependencies.
 */
class SoundManagerEngine {
  private ctx: AudioContext | null = null;
  private settings: SoundSettings = {
    volume: 0.55,
    muted: false,
    sfxEnabled: true,
    profile: 'cute',
  };

  public getSettings(): SoundSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<SoundSettings>): void {
    this.settings = { ...this.settings, ...partial };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    ctx: AudioContext,
    opts: {
      freqStart: number;
      freqEnd?: number;
      startOffset: number;
      duration: number;
      type?: OscillatorType;
      gainScale?: number;
    }
  ): void {
    const now = ctx.currentTime + opts.startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const pitchMult = PROFILE_PITCH_MULT[this.settings.profile] ?? 1;

    osc.type =
      this.settings.profile === 'robotic' && opts.type !== 'triangle'
        ? 'sawtooth'
        : opts.type ?? 'sine';

    const f0 = Math.max(80, opts.freqStart * pitchMult);
    const f1 = Math.max(80, (opts.freqEnd ?? opts.freqStart) * pitchMult);

    osc.frequency.setValueAtTime(f0, now);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(f1, now + opts.duration);
    }

    const peak = Math.max(0.001, this.settings.volume * (opts.gainScale ?? 0.22));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + Math.min(0.02, opts.duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

    // Optional soft low-pass filter so tones stay warm and friendly
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.settings.profile === 'robotic' ? 1800 : 3600, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + opts.duration + 0.02);
  }

  public play(id: SoundEffectId): void {
    if (this.settings.muted || !this.settings.sfxEnabled || this.settings.volume <= 0.001) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    switch (id) {
      case 'startup':
        this.playTone(ctx, { freqStart: 440, startOffset: 0, duration: 0.11, type: 'sine' });
        this.playTone(ctx, { freqStart: 554, startOffset: 0.09, duration: 0.11, type: 'sine' });
        this.playTone(ctx, { freqStart: 659, startOffset: 0.18, duration: 0.12, type: 'triangle' });
        this.playTone(ctx, { freqStart: 880, startOffset: 0.28, duration: 0.22, type: 'sine' });
        break;

      case 'greeting':
        // Cute chirpy "Bloop-boop!"
        this.playTone(ctx, { freqStart: 520, freqEnd: 780, startOffset: 0, duration: 0.11, type: 'sine' });
        this.playTone(ctx, { freqStart: 680, freqEnd: 1020, startOffset: 0.12, duration: 0.14, type: 'sine' });
        break;

      case 'goodbye':
        this.playTone(ctx, { freqStart: 780, freqEnd: 620, startOffset: 0, duration: 0.15, type: 'sine' });
        this.playTone(ctx, { freqStart: 600, freqEnd: 440, startOffset: 0.16, duration: 0.22, type: 'sine' });
        break;

      case 'happy':
        // "Yay!"
        this.playTone(ctx, { freqStart: 587, freqEnd: 880, startOffset: 0, duration: 0.12, type: 'triangle' });
        this.playTone(ctx, { freqStart: 784, freqEnd: 1175, startOffset: 0.11, duration: 0.18, type: 'sine' });
        break;

      case 'laughing':
        // Playful "Hehe-hehe!"
        [0, 0.1, 0.2, 0.3].forEach((offset, idx) => {
          this.playTone(ctx, {
            freqStart: 620 + idx * 45,
            freqEnd: 840 + idx * 40,
            startOffset: offset,
            duration: 0.08,
            type: 'sine',
            gainScale: 0.2,
          });
        });
        break;

      case 'sad':
        // Gentle descending "Aww..."
        this.playTone(ctx, { freqStart: 520, freqEnd: 380, startOffset: 0, duration: 0.22, type: 'sine', gainScale: 0.18 });
        this.playTone(ctx, { freqStart: 380, freqEnd: 290, startOffset: 0.2, duration: 0.28, type: 'sine', gainScale: 0.16 });
        break;

      case 'confused':
        // Curious rising "Hmm?"
        this.playTone(ctx, { freqStart: 380, freqEnd: 330, startOffset: 0, duration: 0.12, type: 'triangle' });
        this.playTone(ctx, { freqStart: 350, freqEnd: 590, startOffset: 0.12, duration: 0.2, type: 'sine' });
        break;

      case 'thinking':
        // Soft bubbly marimba blips
        this.playTone(ctx, { freqStart: 460, freqEnd: 490, startOffset: 0, duration: 0.09, type: 'sine', gainScale: 0.16 });
        this.playTone(ctx, { freqStart: 540, freqEnd: 520, startOffset: 0.13, duration: 0.09, type: 'sine', gainScale: 0.16 });
        this.playTone(ctx, { freqStart: 620, freqEnd: 660, startOffset: 0.26, duration: 0.12, type: 'sine', gainScale: 0.16 });
        break;

      case 'sleepy':
        // Gentle lullaby hum "Zzz..."
        this.playTone(ctx, { freqStart: 440, freqEnd: 392, startOffset: 0, duration: 0.28, type: 'sine', gainScale: 0.14 });
        this.playTone(ctx, { freqStart: 349, freqEnd: 294, startOffset: 0.28, duration: 0.36, type: 'sine', gainScale: 0.12 });
        break;

      case 'surprise':
        // "Woop!"
        this.playTone(ctx, { freqStart: 420, freqEnd: 1180, startOffset: 0, duration: 0.16, type: 'sine' });
        break;

      case 'celebration':
        // "Ta-da! Yay!"
        this.playTone(ctx, { freqStart: 523, startOffset: 0, duration: 0.1, type: 'triangle' });
        this.playTone(ctx, { freqStart: 659, startOffset: 0.09, duration: 0.1, type: 'triangle' });
        this.playTone(ctx, { freqStart: 784, startOffset: 0.18, duration: 0.1, type: 'triangle' });
        this.playTone(ctx, { freqStart: 1046, freqEnd: 1175, startOffset: 0.27, duration: 0.28, type: 'sine' });
        break;

      case 'dance':
        // Original quirky rhythmic boogie notes
        [523, 659, 587, 784, 880, 784].forEach((freq, i) => {
          this.playTone(ctx, {
            freqStart: freq,
            freqEnd: freq * 1.06,
            startOffset: i * 0.11,
            duration: 0.09,
            type: 'triangle',
            gainScale: 0.19,
          });
        });
        break;

      case 'error':
        this.playTone(ctx, { freqStart: 340, freqEnd: 260, startOffset: 0, duration: 0.14, type: 'triangle', gainScale: 0.18 });
        this.playTone(ctx, { freqStart: 250, freqEnd: 190, startOffset: 0.15, duration: 0.18, type: 'triangle', gainScale: 0.16 });
        break;

      case 'low-battery':
        this.playTone(ctx, { freqStart: 480, freqEnd: 320, startOffset: 0, duration: 0.22, type: 'sine', gainScale: 0.15 });
        this.playTone(ctx, { freqStart: 300, freqEnd: 210, startOffset: 0.24, duration: 0.28, type: 'sine', gainScale: 0.13 });
        break;

      case 'button':
        // Cute "Boop!"
        this.playTone(ctx, { freqStart: 620, freqEnd: 820, startOffset: 0, duration: 0.065, type: 'sine', gainScale: 0.15 });
        break;

      case 'hand-movement':
        // Subtle soft micro-servo tick/whirr
        this.playTone(ctx, { freqStart: 240, freqEnd: 360, startOffset: 0, duration: 0.07, type: 'triangle', gainScale: 0.09 });
        break;

      case 'funny':
        // Playful "Pew-pew / Boing!"
        this.playTone(ctx, { freqStart: 980, freqEnd: 420, startOffset: 0, duration: 0.12, type: 'sine', gainScale: 0.2 });
        this.playTone(ctx, { freqStart: 440, freqEnd: 1080, startOffset: 0.13, duration: 0.14, type: 'triangle', gainScale: 0.2 });
        break;

      case 'confirmation':
        this.playTone(ctx, { freqStart: 659, startOffset: 0, duration: 0.09, type: 'sine', gainScale: 0.19 });
        this.playTone(ctx, { freqStart: 988, startOffset: 0.09, duration: 0.15, type: 'sine', gainScale: 0.19 });
        break;

      case 'listening':
        this.playTone(ctx, { freqStart: 587, freqEnd: 880, startOffset: 0, duration: 0.1, type: 'sine', gainScale: 0.17 });
        break;

      case 'reminder':
        this.playTone(ctx, { freqStart: 784, startOffset: 0, duration: 0.12, type: 'sine', gainScale: 0.2 });
        this.playTone(ctx, { freqStart: 1046, startOffset: 0.14, duration: 0.2, type: 'sine', gainScale: 0.2 });
        break;

      case 'urgent-reminder':
        [0, 0.16, 0.34].forEach((offset) => {
          this.playTone(ctx, {
            freqStart: 988,
            freqEnd: 1175,
            startOffset: offset,
            duration: 0.12,
            type: 'triangle',
            gainScale: 0.24,
          });
        });
        break;

      case 'dance':
        [523, 659, 784, 659, 1046].forEach((freq, i) => {
          this.playTone(ctx, {
            freqStart: freq,
            freqEnd: freq * 1.04,
            startOffset: i * 0.085,
            duration: 0.08,
            type: 'triangle',
            gainScale: 0.19,
          });
        });
        break;

      case 'charging-wired':
        // Cute rising "Bloop!" when USB-C cable connects
        this.playTone(ctx, { freqStart: 440, freqEnd: 784, startOffset: 0, duration: 0.13, type: 'sine', gainScale: 0.21 });
        this.playTone(ctx, { freqStart: 784, freqEnd: 1046, startOffset: 0.11, duration: 0.14, type: 'sine', gainScale: 0.18 });
        break;

      case 'charging-dock':
        // Warm futuristic harmonic chime when settling onto wireless dock
        this.playTone(ctx, { freqStart: 392, freqEnd: 523, startOffset: 0, duration: 0.22, type: 'sine', gainScale: 0.18 });
        this.playTone(ctx, { freqStart: 587, freqEnd: 784, startOffset: 0.14, duration: 0.26, type: 'triangle', gainScale: 0.16 });
        break;

      case 'charging-complete':
        // Original joyful "Yay!" triad arpeggio on 100% full charge
        [523, 659, 784, 1046, 1318].forEach((freq, i) => {
          this.playTone(ctx, {
            freqStart: freq,
            startOffset: i * 0.075,
            duration: 0.16,
            type: 'sine',
            gainScale: 0.2,
          });
        });
        break;
    }
  }
}

export const soundManager = new SoundManagerEngine();

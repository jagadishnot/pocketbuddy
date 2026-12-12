import * as THREE from 'three';
import type { RobotKinematicPose } from '../types/robot';

/**
 * Generates a subtle radial contact shadow texture for grounding the robot on the CAD studio plinth.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  grad.addColorStop(0.45, 'rgba(2, 6, 23, 0.34)');
  grad.addColorStop(0.78, 'rgba(2, 6, 23, 0.08)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a fine linear brushed-metal bump/roughness CanvasTexture (linear data space).
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);

  // Deterministic pseudo-random streaks for repeatable brushed grain
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < h; y++) {
    const tone = Math.floor(110 + rand() * 38);
    ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
    ctx.fillRect(0, y, w, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

export type PcbTheme = 'green-pi' | 'blue-carrier' | 'dark-esp' | 'purple-amp' | 'teal-power';

const PCB_PALETTES: Record<
  PcbTheme,
  { mask: string; trace: string; silk: string; pad: string; label: string }
> = {
  'green-pi': {
    mask: '#0f5132',
    trace: '#198754',
    silk: '#e2e8f0',
    pad: '#eab308',
    label: 'RPi ZERO 2 W',
  },
  'blue-carrier': {
    mask: '#0d3b66',
    trace: '#1d5fa7',
    silk: '#cbd5e1',
    pad: '#facc15',
    label: 'PB-CARRIER v1',
  },
  'dark-esp': {
    mask: '#161f2e',
    trace: '#293a54',
    silk: '#e2e8f0',
    pad: '#fbbf24',
    label: 'ESP32-S3-WROOM',
  },
  'purple-amp': {
    mask: '#3b1d5a',
    trace: '#5b2d8a',
    silk: '#f1f5f9',
    pad: '#f59e0b',
    label: 'MAX98357A I2S',
  },
  'teal-power': {
    mask: '#0f4c5c',
    trace: '#1b6e82',
    silk: '#e2e8f0',
    pad: '#eab308',
    label: 'PWR-DIST 5V/3V3',
  },
};

const pcbTextureCache = new Map<PcbTheme, THREE.CanvasTexture>();

/**
 * Generates crisp procedural PCB solder-mask, copper routing traces, gold vias, and silkscreen text.
 */
export function getPcbTexture(theme: PcbTheme): THREE.CanvasTexture {
  const existing = pcbTextureCache.get(theme);
  if (existing) return existing;

  const p = PCB_PALETTES[theme];
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Solder mask base
  ctx.fillStyle = p.mask;
  ctx.fillRect(0, 0, w, h);

  // Subtle fiberglass weave grid
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Orthogonal & 45-degree copper routing traces
  ctx.strokeStyle = p.trace;
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const startX = 28 + i * 26;
    const midY = 70 + (i % 5) * 46;
    ctx.beginPath();
    ctx.moveTo(startX, 24);
    ctx.lineTo(startX, midY);
    ctx.lineTo(startX + 36, midY + 36);
    ctx.lineTo(startX + 36, h - 24);
    ctx.stroke();
  }

  // Horizontal power bus traces
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(20, 48);
  ctx.lineTo(w - 20, 48);
  ctx.moveTo(20, h - 48);
  ctx.lineTo(w - 20, h - 48);
  ctx.stroke();

  // Gold plated vias & mounting pads
  ctx.fillStyle = p.pad;
  const vias = [
    [32, 32],
    [w - 32, 32],
    [32, h - 32],
    [w - 32, h - 32],
  ];
  for (const [vx, vy] of vias) {
    ctx.beginPath();
    ctx.arc(vx, vy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(vx, vy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.pad;
  }

  // Small signal vias
  for (let i = 0; i < 24; i++) {
    const x = 60 + ((i * 53) % (w - 120));
    const y = 72 + ((i * 37) % (h - 144));
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.pad;
  }

  // Silkscreen border & component designators
  ctx.strokeStyle = p.silk;
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.fillStyle = p.silk;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(p.label, 30, h - 24);
  ctx.font = '13px monospace';
  ctx.fillText('J1  U1  C1  R4  GND  +5V  3V3', 30, 38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  pcbTextureCache.set(theme, tex);
  return tex;
}

/**
 * Renders PocketBuddy AI's animated 2.6" TFT IPS digital face onto a 512x384 HTML5 Canvas.
 */
export function drawRobotFaceCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pose: RobotKinematicPose,
  elapsed: number
): void {
  // Deep IPS OLED-grade display backdrop
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    20,
    width * 0.5,
    height * 0.5,
    width * 0.65
  );
  bgGrad.addColorStop(0, '#071c2c');
  bgGrad.addColorStop(1, '#020810');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle TFT pixel grid overlay
  ctx.fillStyle = 'rgba(56, 189, 248, 0.03)';
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
  }

  const expr = pose.activeExpression;
  const cx = width * 0.5;
  const eyeY = height * 0.43;
  const eyeGap = width * 0.21;
  const lx = cx - eyeGap;
  const rx = cx + eyeGap;
  const lookX = pose.pupilOffsetX * 14;
  const lookY = pose.pupilOffsetY * 10;

  // Color palette shifts subtly by emotional state
  let primaryGlow = '#38bdf8';
  let coreColor = '#e0f2fe';
  if (expr === 'angry') {
    primaryGlow = '#f97316';
    coreColor = '#ffedd5';
  } else if (expr === 'happy' || expr === 'laughing') {
    primaryGlow = '#22d3ee';
    coreColor = '#ecfeff';
  } else if (expr === 'funny') {
    primaryGlow = '#38bdf8';
    coreColor = '#fef08a';
  } else if (expr === 'sad') {
    primaryGlow = '#60a5fa';
    coreColor = '#dbeafe';
  } else if (expr === 'sleepy') {
    primaryGlow = '#818cf8';
    coreColor = '#e0e7ff';
  }

  ctx.save();
  ctx.shadowColor = primaryGlow;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = primaryGlow;
  ctx.fillStyle = primaryGlow;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Draw Eyes
  const blinkScale = Math.max(0.08, 1 - pose.blinkFactor * 0.92);

  if (expr === 'happy' || expr === 'laughing') {
    // Cheerful curved upward crescent LED eyes (^ ^)
    ctx.lineWidth = 14;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 12, 40, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
    // Rosy digital blush dots
    ctx.shadowBlur = 10;
    ctx.fillStyle = 'rgba(244, 114, 182, 0.42)';
    ctx.beginPath();
    ctx.ellipse(lx - 32, eyeY + 46, 22, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(rx + 32, eyeY + 46, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'funny') {
    // Goofy asymmetric expressive eyes: left big sparkly eye, right cheeky wink!
    const pulse = 1 + Math.sin(elapsed * 8) * 0.08;
    // Left giant googly eye
    ctx.fillStyle = primaryGlow;
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 44 * pulse, 48 * pulse * blinkScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#031322';
    ctx.beginPath();
    ctx.arc(lx + lookX, eyeY + lookY, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(lx + lookX - 6, eyeY + lookY - 7, 7, 0, Math.PI * 2);
    ctx.fill();

    // Right playful winking chevron (> <)
    ctx.strokeStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(rx + 30, eyeY - 22);
    ctx.lineTo(rx - 18, eyeY);
    ctx.lineTo(rx + 30, eyeY + 22);
    ctx.stroke();

    // Cute rosy cheeks
    ctx.shadowBlur = 8;
    ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
    ctx.beginPath();
    ctx.ellipse(lx - 36, eyeY + 54, 20, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(rx + 36, eyeY + 54, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Standard rounded OLED pill/oval eyes with expressive eyelids & glowing highlights
    const eyeW = 42;
    const eyeH = expr === 'sleepy' ? 22 : 50 * blinkScale;

    for (let i = 0; i < 2; i++) {
      const ex = i === 0 ? lx : rx;
      const isLeft = i === 0;
      const localH = expr === 'confused' && !isLeft ? eyeH * 0.72 : eyeH;

      ctx.fillStyle = primaryGlow;
      ctx.beginPath();
      ctx.roundRect(ex - eyeW, eyeY - localH, eyeW * 2, localH * 2, 26);
      ctx.fill();

      // Inner bright core
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.roundRect(
        ex - eyeW * 0.72 + lookX * 0.45,
        eyeY - localH * 0.72 + lookY * 0.45,
        eyeW * 1.44,
        localH * 1.44,
        18
      );
      ctx.fill();

      // Specular catchlight
      if (localH > 16) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 12 + lookX * 0.5, eyeY - localH * 0.35 + lookY * 0.4, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eyelid cutouts for emotional states
      if (expr === 'angry') {
        ctx.fillStyle = '#04101c';
        ctx.beginPath();
        if (isLeft) {
          ctx.moveTo(ex - 50, eyeY - 58);
          ctx.lineTo(ex + 50, eyeY - 12);
          ctx.lineTo(ex + 50, eyeY - 64);
        } else {
          ctx.moveTo(ex + 50, eyeY - 58);
          ctx.lineTo(ex - 50, eyeY - 12);
          ctx.lineTo(ex - 50, eyeY - 64);
        }
        ctx.closePath();
        ctx.fill();
      } else if (expr === 'sad') {
        ctx.fillStyle = '#04101c';
        ctx.beginPath();
        if (isLeft) {
          ctx.moveTo(ex - 50, eyeY - 14);
          ctx.lineTo(ex + 50, eyeY - 58);
          ctx.lineTo(ex - 50, eyeY - 64);
        } else {
          ctx.moveTo(ex + 50, eyeY - 14);
          ctx.lineTo(ex - 50, eyeY - 58);
          ctx.lineTo(ex + 50, eyeY - 64);
        }
        ctx.closePath();
        ctx.fill();
      } else if (expr === 'sleepy') {
        ctx.fillStyle = '#04101c';
        ctx.fillRect(ex - 50, eyeY - 46, 100, 32);
      }
    }
  }

  // Eyebrows
  ctx.lineWidth = 9;
  ctx.strokeStyle = primaryGlow;
  if (expr === 'confused') {
    // Left raised arch, right flat lowered
    ctx.beginPath();
    ctx.arc(lx, eyeY - 58, 28, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx - 30, eyeY - 56);
    ctx.lineTo(rx + 32, eyeY - 50);
    ctx.stroke();
  } else if (expr === 'angry') {
    ctx.beginPath();
    ctx.moveTo(lx - 34, eyeY - 66);
    ctx.lineTo(lx + 34, eyeY - 38);
    ctx.moveTo(rx + 34, eyeY - 66);
    ctx.lineTo(rx - 34, eyeY - 38);
    ctx.stroke();
  } else if (expr === 'sad') {
    ctx.beginPath();
    ctx.moveTo(lx - 34, eyeY - 40);
    ctx.lineTo(lx + 30, eyeY - 64);
    ctx.moveTo(rx + 34, eyeY - 40);
    ctx.lineTo(rx - 30, eyeY - 64);
    ctx.stroke();
  } else if (expr === 'neutral' || expr === 'talking') {
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(lx - 26, eyeY - 68);
    ctx.lineTo(lx + 26, eyeY - 68);
    ctx.moveTo(rx - 26, eyeY - 68);
    ctx.lineTo(rx + 26, eyeY - 68);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Mouth
  const mouthY = height * 0.74;
  ctx.strokeStyle = primaryGlow;
  ctx.fillStyle = primaryGlow;
  ctx.lineWidth = 10;

  if (expr === 'talking') {
    // Animated LED voice equalizer / talking mouth
    const barCount = 7;
    const barW = 14;
    const gap = 8;
    const totalW = barCount * barW + (barCount - 1) * gap;
    const startX = cx - totalW / 2;
    for (let i = 0; i < barCount; i++) {
      const weight = 1 - Math.abs(i - 3) * 0.2;
      const hBar =
        10 +
        (pose.mouthOpen * 42 + Math.abs(Math.sin(elapsed * 12 + i * 0.9)) * 18) * weight;
      ctx.beginPath();
      ctx.roundRect(startX + i * (barW + gap), mouthY - hBar / 2, barW, hBar, 6);
      ctx.fill();
    }
  } else if (expr === 'laughing' || expr === 'funny') {
    // Open joyful D-smile with playful tongue in funny mode
    const openH = 28 + pose.mouthOpen * 26;
    ctx.beginPath();
    ctx.moveTo(cx - 56, mouthY - 10);
    ctx.quadraticCurveTo(cx, mouthY + openH * 1.45, cx + 56, mouthY - 10);
    ctx.closePath();
    ctx.fill();
    if (expr === 'funny') {
      ctx.fillStyle = '#fb7185';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.ellipse(cx + 12, mouthY + openH * 0.55, 20, 14, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expr === 'happy') {
    ctx.beginPath();
    ctx.arc(cx, mouthY - 16, 46, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else if (expr === 'sad') {
    ctx.beginPath();
    ctx.arc(cx, mouthY + 34, 38, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  } else if (expr === 'angry') {
    ctx.beginPath();
    ctx.moveTo(cx - 44, mouthY + 8);
    ctx.lineTo(cx - 20, mouthY - 6);
    ctx.lineTo(cx, mouthY + 8);
    ctx.lineTo(cx + 20, mouthY - 6);
    ctx.lineTo(cx + 44, mouthY + 8);
    ctx.stroke();
  } else if (expr === 'confused') {
    ctx.beginPath();
    ctx.moveTo(cx - 38, mouthY + 4);
    ctx.quadraticCurveTo(cx - 12, mouthY - 12, cx + 8, mouthY + 4);
    ctx.quadraticCurveTo(cx + 26, mouthY + 18, cx + 44, mouthY - 2);
    ctx.stroke();
  } else if (expr === 'sleepy') {
    // Small peaceful O yawn + floating Zzz
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 4, 18, 12 + Math.sin(elapsed * 2) * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = '#a5b4fc';
    const floatY = Math.sin(elapsed * 2.2) * 8;
    ctx.fillText('z', width - 92, 92 + floatY);
    ctx.font = 'bold 32px monospace';
    ctx.fillText('Z', width - 66, 66 - floatY * 0.6);
  } else {
    // Friendly subtle companion smile
    ctx.beginPath();
    ctx.arc(cx, mouthY - 22, 42, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();
  }

  ctx.restore();

  // Thin crisp display border vignette
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, width - 16, height - 16);
}

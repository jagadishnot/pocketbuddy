import type { MomoChargingMode, MomoEmotion } from '../types';

export interface MomoEmotionMeta {
  id: MomoEmotion;
  label: string;
  accentColor: string;
  blushIntensity: number;
}

export const MOMO_EMOTION_LIBRARY: MomoEmotionMeta[] = [
  { id: 'happy', label: 'Happy', accentColor: '#38bdf8', blushIntensity: 0.48 },
  { id: 'excited', label: 'Excited', accentColor: '#22d3ee', blushIntensity: 0.65 },
  { id: 'laughing', label: 'Laughing', accentColor: '#38bdf8', blushIntensity: 0.72 },
  { id: 'curious', label: 'Curious', accentColor: '#67e8f9', blushIntensity: 0.25 },
  { id: 'confused', label: 'Confused', accentColor: '#a78bfa', blushIntensity: 0.15 },
  { id: 'thinking', label: 'Thinking', accentColor: '#818cf8', blushIntensity: 0.12 },
  { id: 'sleepy', label: 'Sleepy', accentColor: '#7dd3fc', blushIntensity: 0.35 },
  { id: 'sad', label: 'Sad', accentColor: '#60a5fa', blushIntensity: 0.1 },
  { id: 'angry', label: 'Angry', accentColor: '#fb7185', blushIntensity: 0.0 },
  { id: 'shy', label: 'Shy', accentColor: '#38bdf8', blushIntensity: 0.88 },
  { id: 'surprised', label: 'Surprised', accentColor: '#22d3ee', blushIntensity: 0.35 },
  { id: 'love', label: 'Love', accentColor: '#f472b6', blushIntensity: 0.92 },
  { id: 'listening', label: 'Listening', accentColor: '#2dd4bf', blushIntensity: 0.25 },
  { id: 'talking', label: 'Talking', accentColor: '#38bdf8', blushIntensity: 0.42 },
  { id: 'sarcastic', label: 'Sarcastic', accentColor: '#c084fc', blushIntensity: 0.15 },
  { id: 'reassuring', label: 'Reassuring', accentColor: '#5eead4', blushIntensity: 0.55 },
  { id: 'proud', label: 'Proud', accentColor: '#fbbf24', blushIntensity: 0.58 },
  { id: 'bored', label: 'Bored', accentColor: '#94a3b8', blushIntensity: 0.08 },
  { id: 'playful', label: 'Playful', accentColor: '#34d399', blushIntensity: 0.62 },
  { id: 'focused', label: 'Focused', accentColor: '#38bdf8', blushIntensity: 0.18 },
  { id: 'scared', label: 'Scared', accentColor: '#93c5fd', blushIntensity: 0.1 },
  { id: 'relaxed', label: 'Relaxed', accentColor: '#6ee7b7', blushIntensity: 0.44 },
  { id: 'celebrating', label: 'Celebrating', accentColor: '#facc15', blushIntensity: 0.78 },
  { id: 'crying', label: 'Crying', accentColor: '#60a5fa', blushIntensity: 0.2 },
  { id: 'mischievous', label: 'Mischievous', accentColor: '#c084fc', blushIntensity: 0.45 },
];

export interface MomoFaceRenderParams {
  emotion: MomoEmotion;
  blinkFactor: number; // 0 open .. 1 closed
  mouthOpen: number; // 0 .. 1
  pupilOffsetX: number; // -1 .. 1
  pupilOffsetY: number; // -1 .. 1
  time: number;
  isSpeaking: boolean;
  sleepMode: boolean;
  chargingMode: MomoChargingMode;
  batteryPercent: number;
  blushBoost?: number; // 0 .. 1
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.beginPath();
  const topY = cy - size * 0.28;
  ctx.moveTo(cx, cy + size * 0.62);
  ctx.bezierCurveTo(
    cx - size * 0.92,
    cy + size * 0.08,
    cx - size * 0.9,
    topY - size * 0.52,
    cx,
    topY
  );
  ctx.bezierCurveTo(
    cx + size * 0.9,
    topY - size * 0.52,
    cx + size * 0.92,
    cy + size * 0.08,
    cx,
    cy + size * 0.62
  );
  ctx.closePath();
  ctx.fill();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Renders PocketBuddy AI – Momo's glossy black OLED face display (512 × 320).
 * Supports all 25 animated digital expressions, sparkling baby-monkey eyes, pupils,
 * eyebrows, lip-synced mouth, rosy blush cheeks, and subtle status badges.
 */
export function renderMomoFaceCanvas(
  ctx: CanvasRenderingContext2D,
  params: MomoFaceRenderParams
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const {
    emotion,
    blinkFactor,
    mouthOpen,
    pupilOffsetX,
    pupilOffsetY,
    time,
    isSpeaking,
    sleepMode,
    chargingMode,
    batteryPercent,
    blushBoost = 0,
  } = params;

  const meta =
    MOMO_EMOTION_LIBRARY.find((e) => e.id === emotion) ?? MOMO_EMOTION_LIBRARY[0];
  const effectiveEmotion: MomoEmotion = sleepMode ? 'sleepy' : emotion;
  const eyeColor = sleepMode ? '#7dd3fc' : meta.accentColor;

  // 1. Deep glossy OLED black backdrop
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 24, w * 0.5, h * 0.5, w * 0.62);
  bgGrad.addColorStop(0, '#0c1322');
  bgGrad.addColorStop(0.7, '#060911');
  bgGrad.addColorStop(1, '#020408');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Integrated baby-monkey muzzle highlight around lower face
  const muzzleGrad = ctx.createRadialGradient(w * 0.5, h * 0.72, 12, w * 0.5, h * 0.74, 138);
  muzzleGrad.addColorStop(0, 'rgba(235, 229, 220, 0.13)');
  muzzleGrad.addColorStop(0.65, 'rgba(201, 123, 83, 0.06)');
  muzzleGrad.addColorStop(1, 'rgba(12, 19, 34, 0)');
  ctx.fillStyle = muzzleGrad;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.73, 136, 70, 0, 0, Math.PI * 2);
  ctx.fill();

  const leftEyeX = w * 0.315;
  const rightEyeX = w * 0.685;
  const bounceY =
    effectiveEmotion === 'laughing' ||
    effectiveEmotion === 'excited' ||
    effectiveEmotion === 'celebrating'
      ? Math.sin(time * 9) * 4
      : effectiveEmotion === 'scared'
        ? Math.sin(time * 24) * 2.5
        : 0;
  const eyeY = h * 0.43 + bounceY;

  // 2. Rosy cheek blush glow
  const blushAlpha = sleepMode
    ? 0.28
    : Math.min(1, (meta.blushIntensity + blushBoost * 0.65) * (0.88 + Math.sin(time * 3.2) * 0.12));
  if (blushAlpha > 0.05) {
    for (const bx of [w * 0.18, w * 0.82]) {
      const blushGrad = ctx.createRadialGradient(bx, h * 0.61, 5, bx, h * 0.61, 48);
      blushGrad.addColorStop(0, `rgba(255, 136, 130, ${blushAlpha * 0.82})`);
      blushGrad.addColorStop(0.6, `rgba(251, 146, 120, ${blushAlpha * 0.32})`);
      blushGrad.addColorStop(1, 'rgba(251, 146, 120, 0)');
      ctx.fillStyle = blushGrad;
      ctx.beginPath();
      ctx.ellipse(bx, h * 0.61, 48, 28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Expressive Digital Eyes + Pupils + Blinking across all 25 emotions
  ctx.save();
  ctx.shadowColor = eyeColor;
  ctx.shadowBlur = sleepMode ? 12 : 24;
  ctx.fillStyle = eyeColor;
  ctx.strokeStyle = eyeColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const px = pupilOffsetX * 12;
  const py = pupilOffsetY * 9;

  for (const side of [-1, 1] as const) {
    const cx = side === -1 ? leftEyeX : rightEyeX;
    const isBlinking = blinkFactor > 0.72;

    if (effectiveEmotion === 'love') {
      const pulse = 1 + Math.sin(time * 7.5) * 0.08;
      ctx.fillStyle = '#f472b6';
      ctx.shadowColor = '#f472b6';
      drawHeart(ctx, cx, eyeY, 44 * pulse);
      drawSparkle(ctx, cx - 12, eyeY - 12, 8, 0.9);
      continue;
    }

    if (effectiveEmotion === 'celebrating') {
      const pulse = 1 + Math.sin(time * 9.5 + side) * 0.1;
      ctx.fillStyle = '#facc15';
      ctx.shadowColor = '#facc15';
      drawStar(ctx, cx, eyeY, 46 * pulse, 21 * pulse);
      drawSparkle(ctx, cx + 18, eyeY - 18, 9, 0.95);
      continue;
    }

    if (effectiveEmotion === 'playful' && side === 1) {
      // Cute playful wink on right eye!
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(cx, eyeY + 10, 35, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      continue;
    }

    if (
      effectiveEmotion === 'laughing' ||
      effectiveEmotion === 'proud' ||
      effectiveEmotion === 'relaxed' ||
      (isBlinking && effectiveEmotion !== 'sleepy')
    ) {
      ctx.lineWidth = 12;
      ctx.beginPath();
      if (effectiveEmotion === 'laughing' || effectiveEmotion === 'proud') {
        ctx.arc(cx, eyeY + 14, 38, Math.PI * 1.15, Math.PI * 1.85);
      } else if (effectiveEmotion === 'relaxed') {
        ctx.arc(cx, eyeY + 4, 36, Math.PI * 1.18, Math.PI * 1.82);
      } else {
        ctx.moveTo(cx - 38, eyeY + 6);
        ctx.quadraticCurveTo(cx, eyeY + 14, cx + 38, eyeY + 6);
      }
      ctx.stroke();
      continue;
    }

    if (effectiveEmotion === 'sleepy') {
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, eyeY + 2, 34, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx, eyeY + 6, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    const eyeW =
      effectiveEmotion === 'surprised' || effectiveEmotion === 'scared'
        ? 48
        : effectiveEmotion === 'excited'
          ? 47
          : effectiveEmotion === 'curious' && side === 1
            ? 49
            : 45;
    const rawH =
      effectiveEmotion === 'surprised' || effectiveEmotion === 'scared'
        ? 55
        : effectiveEmotion === 'angry' || effectiveEmotion === 'mischievous'
          ? 36
          : effectiveEmotion === 'sarcastic' || effectiveEmotion === 'bored'
            ? 30
            : effectiveEmotion === 'focused'
              ? 42
              : effectiveEmotion === 'reassuring' || effectiveEmotion === 'happy'
                ? 50
                : 52;
    const eyeH = Math.max(8, rawH * (1 - blinkFactor * 0.85));

    // Outer luminous cyan/accent halo
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, cx - eyeW - 4, eyeY - eyeH - 4, (eyeW + 4) * 2, (eyeH + 4) * 2, eyeW * 0.92);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    if (effectiveEmotion === 'curious') {
      ctx.translate(cx, eyeY);
      ctx.rotate(side * 0.08);
      ctx.translate(-cx, -eyeY);
    }
    ctx.fillStyle = eyeColor;
    drawRoundedRect(ctx, cx - eyeW, eyeY - eyeH, eyeW * 2, eyeH * 2, eyeW * 0.9);
    ctx.fill();

    // Inner glossy dark baby-monkey pupil
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#060d1c';
    const pupilR =
      effectiveEmotion === 'surprised' || effectiveEmotion === 'scared'
        ? 14
        : effectiveEmotion === 'focused'
          ? 24
          : 22;
    ctx.beginPath();
    ctx.ellipse(
      cx + px,
      eyeY + py,
      pupilR,
      Math.min(pupilR * 1.15, Math.max(4, eyeH * 0.76)),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Dual sparkling catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + px - 12, eyeY + py - 13, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + px + 11, eyeY + py + 9, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(103, 232, 249, 0.85)';
    ctx.beginPath();
    ctx.arc(cx + px + 13, eyeY + py - 12, 3.2, 0, Math.PI * 2);
    ctx.fill();

    if (
      effectiveEmotion === 'excited' ||
      effectiveEmotion === 'happy' ||
      effectiveEmotion === 'curious' ||
      effectiveEmotion === 'playful'
    ) {
      drawSparkle(ctx, cx + 21, eyeY - 21, 10 + Math.sin(time * 8) * 2, 0.94);
    }

    // Animated teardrops for crying
    if (effectiveEmotion === 'crying') {
      const dropY = eyeY + eyeH + 6 + ((time * 42 + (side === 1 ? 14 : 0)) % 28);
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.ellipse(cx + side * 14, dropY, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sculpted eyelid masks
    ctx.fillStyle = '#060911';
    if (effectiveEmotion === 'happy' || effectiveEmotion === 'reassuring' || effectiveEmotion === 'playful') {
      ctx.beginPath();
      ctx.arc(cx, eyeY + eyeH + 22, 46, Math.PI * 1.18, Math.PI * 1.82);
      ctx.fill();
    } else if (effectiveEmotion === 'angry' || effectiveEmotion === 'mischievous') {
      ctx.beginPath();
      ctx.moveTo(cx - eyeW - 6, eyeY - eyeH - 6);
      ctx.lineTo(cx + eyeW + 6, eyeY - eyeH - 6);
      if (side === -1) {
        ctx.lineTo(cx + eyeW + 6, eyeY - 4);
        ctx.lineTo(cx - eyeW - 6, eyeY - eyeH + 8);
      } else {
        ctx.lineTo(cx + eyeW + 6, eyeY - eyeH + 8);
        ctx.lineTo(cx - eyeW - 6, eyeY - 4);
      }
      ctx.closePath();
      ctx.fill();
    } else if (effectiveEmotion === 'sarcastic' || effectiveEmotion === 'bored') {
      ctx.fillRect(cx - eyeW - 4, eyeY - eyeH - 4, eyeW * 2 + 8, eyeH * 0.8);
    } else if (effectiveEmotion === 'sad' || effectiveEmotion === 'crying') {
      ctx.beginPath();
      ctx.moveTo(cx - eyeW - 6, eyeY - eyeH - 6);
      ctx.lineTo(cx + eyeW + 6, eyeY - eyeH - 6);
      if (side === -1) {
        ctx.lineTo(cx + eyeW + 6, eyeY - eyeH + 6);
        ctx.lineTo(cx - eyeW - 6, eyeY - 6);
      } else {
        ctx.lineTo(cx + eyeW + 6, eyeY - 6);
        ctx.lineTo(cx - eyeW - 6, eyeY - eyeH + 6);
      }
      ctx.closePath();
      ctx.fill();
    } else if (effectiveEmotion === 'listening') {
      const pulseR = 46 + Math.sin(time * 5.2) * 4;
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, eyeY, pulseR, pulseR * 1.05, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // 4. Expressive Digital Eyebrows
  ctx.save();
  ctx.strokeStyle = eyeColor;
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.shadowColor = eyeColor;
  ctx.shadowBlur = 10;

  for (const side of [-1, 1] as const) {
    const cx = side === -1 ? leftEyeX : rightEyeX;
    let yOff = -66;
    let tilt = 0;

    if (effectiveEmotion === 'angry' || effectiveEmotion === 'mischievous') {
      yOff = -54;
      tilt = side === -1 ? 16 : -16;
    } else if (effectiveEmotion === 'sad' || effectiveEmotion === 'crying' || effectiveEmotion === 'reassuring') {
      yOff = -62;
      tilt = side === -1 ? -12 : 12;
    } else if (effectiveEmotion === 'scared') {
      yOff = -78;
      tilt = side === -1 ? -14 : 14;
    } else if (effectiveEmotion === 'confused') {
      yOff = side === -1 ? -58 : -76;
      tilt = side === -1 ? 8 : -10;
    } else if (effectiveEmotion === 'curious' || effectiveEmotion === 'playful') {
      yOff = side === 1 ? -76 : -64;
      tilt = side === 1 ? -7 : 3;
    } else if (effectiveEmotion === 'thinking' || effectiveEmotion === 'focused') {
      yOff = side === -1 ? -58 : -68;
      tilt = side === -1 ? 7 : -7;
    } else if (effectiveEmotion === 'surprised' || effectiveEmotion === 'excited' || effectiveEmotion === 'celebrating') {
      yOff = -78;
    } else if (effectiveEmotion === 'sarcastic' || effectiveEmotion === 'bored') {
      yOff = side === 1 ? -72 : -54;
      tilt = side === 1 ? -8 : 2;
    } else if (effectiveEmotion === 'sleepy' || effectiveEmotion === 'relaxed') {
      yOff = -48;
      tilt = side === -1 ? -4 : 4;
    }

    ctx.beginPath();
    ctx.moveTo(cx - 26, eyeY + yOff - tilt * 0.5);
    ctx.quadraticCurveTo(cx, eyeY + yOff - 8, cx + 26, eyeY + yOff + tilt * 0.5);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Cute Baby-Monkey Button Nose + Animated Mouth
  ctx.save();
  const mx = w * 0.5;
  const my = h * 0.73;

  ctx.fillStyle = 'rgba(201, 123, 83, 0.75)';
  ctx.beginPath();
  ctx.ellipse(mx, h * 0.625, 9, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(mx - 2.5, h * 0.62, 3, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = eyeColor;
  ctx.fillStyle = eyeColor;
  ctx.shadowColor = eyeColor;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 8.0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isSpeaking || effectiveEmotion === 'talking') {
    const openH = 9 + mouthOpen * 26;
    const openW = 24 + mouthOpen * 16;
    ctx.beginPath();
    ctx.ellipse(mx, my, openW, openH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c1322';
    ctx.beginPath();
    ctx.ellipse(mx, my + 2, openW * 0.65, Math.max(3, openH * 0.52), 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    effectiveEmotion === 'laughing' ||
    effectiveEmotion === 'excited' ||
    effectiveEmotion === 'celebrating'
  ) {
    const open = 20 + Math.sin(time * 9) * 5;
    ctx.beginPath();
    ctx.moveTo(mx - 42, my - 8);
    ctx.quadraticCurveTo(mx, my - 2, mx + 42, my - 8);
    ctx.quadraticCurveTo(mx, my + open * 1.9, mx - 42, my - 8);
    ctx.closePath();
    ctx.fill();
  } else if (effectiveEmotion === 'surprised' || effectiveEmotion === 'scared') {
    ctx.beginPath();
    ctx.ellipse(mx, my + 2, 16, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (effectiveEmotion === 'sad' || effectiveEmotion === 'crying') {
    ctx.beginPath();
    ctx.arc(mx, my + 24, 28, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  } else if (effectiveEmotion === 'angry') {
    ctx.beginPath();
    ctx.moveTo(mx - 30, my + 10);
    ctx.lineTo(mx - 12, my + 2);
    ctx.lineTo(mx + 12, my + 2);
    ctx.lineTo(mx + 30, my + 10);
    ctx.stroke();
  } else if (effectiveEmotion === 'bored') {
    ctx.beginPath();
    ctx.moveTo(mx - 24, my + 5);
    ctx.lineTo(mx + 24, my + 5);
    ctx.stroke();
  } else if (effectiveEmotion === 'confused' || effectiveEmotion === 'thinking') {
    ctx.beginPath();
    ctx.moveTo(mx - 22, my + 4);
    ctx.quadraticCurveTo(mx - 4, my - 6, mx + 12, my + 6);
    ctx.quadraticCurveTo(mx + 22, my + 12, mx + 30, my + 2);
    ctx.stroke();
  } else if (effectiveEmotion === 'sarcastic' || effectiveEmotion === 'mischievous') {
    ctx.beginPath();
    ctx.moveTo(mx - 26, my + 6);
    ctx.quadraticCurveTo(mx + 8, my + 10, mx + 34, my - 10);
    ctx.stroke();
  } else if (effectiveEmotion === 'sleepy') {
    ctx.beginPath();
    ctx.ellipse(mx, my + 4, 11, 7 + Math.sin(time * 2.1) * 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (effectiveEmotion === 'shy' || effectiveEmotion === 'curious' || effectiveEmotion === 'playful') {
    ctx.beginPath();
    ctx.arc(mx - 11, my - 2, 11, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx + 11, my - 2, 11, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(mx, my - 10, 32, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
  }
  ctx.restore();

  // 6. Floating Micro-Cues
  ctx.save();
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  if (effectiveEmotion === 'sleepy') {
    const floatY = (time * 16) % 24;
    ctx.fillStyle = 'rgba(125, 211, 252, 0.8)';
    ctx.fillText('z', w * 0.83, h * 0.28 - floatY * 0.5);
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Z', w * 0.88, h * 0.21 - floatY * 0.7);
  } else if (effectiveEmotion === 'thinking' || effectiveEmotion === 'focused') {
    for (let i = 0; i < 3; i++) {
      const a = 0.35 + 0.65 * Math.max(0, Math.sin(time * 4.5 - i * 0.9));
      ctx.fillStyle = `rgba(129, 140, 248, ${a})`;
      ctx.beginPath();
      ctx.arc(w * 0.79 + i * 16, h * 0.21, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effectiveEmotion === 'celebrating' || effectiveEmotion === 'proud') {
    drawSparkle(ctx, w * 0.16, h * 0.22, 12, 0.9);
    drawSparkle(ctx, w * 0.85, h * 0.22, 12, 0.9);
  }
  ctx.restore();

  // 7. Subtle Top-Edge Charging/Sleep Status
  if (chargingMode !== 'none' || sleepMode) {
    ctx.save();
    const badgeColor =
      chargingMode === 'wireless'
        ? '#22d3ee'
        : chargingMode === 'wired'
          ? '#f59e0b'
          : '#94a3b8';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillStyle = badgeColor;
    const label =
      chargingMode === 'wireless'
        ? `QI DOCK · ${Math.round(batteryPercent)}%`
        : chargingMode === 'wired'
          ? `USB-C · ${Math.round(batteryPercent)}%`
          : `SLEEP · ${Math.round(batteryPercent)}%`;
    ctx.textAlign = 'center';
    ctx.fillText(label, w * 0.5, 34);
    ctx.restore();
  }
}

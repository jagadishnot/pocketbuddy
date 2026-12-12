import type { FaceExpression, RobotKinematicPose } from '../types/robot';

export interface ExpressionMeta {
  id: FaceExpression;
  label: string;
  category: 'positive' | 'playful' | 'cognitive' | 'emotional' | 'system';
}

/**
 * Complete 20-Expression Library for PocketBuddy AI's 2.6" TFT IPS Display
 */
export const FACE_EXPRESSION_LIBRARY: ExpressionMeta[] = [
  { id: 'happy', label: 'Happy', category: 'positive' },
  { id: 'cute', label: 'Cute', category: 'positive' },
  { id: 'laughing', label: 'Laughing', category: 'playful' },
  { id: 'sleepy', label: 'Sleepy', category: 'emotional' },
  { id: 'sad', label: 'Sad', category: 'emotional' },
  { id: 'angry', label: 'Angry', category: 'emotional' },
  { id: 'confused', label: 'Confused', category: 'cognitive' },
  { id: 'surprised', label: 'Surprised', category: 'playful' },
  { id: 'excited', label: 'Excited', category: 'positive' },
  { id: 'shy', label: 'Shy', category: 'emotional' },
  { id: 'thinking', label: 'Thinking', category: 'cognitive' },
  { id: 'listening', label: 'Listening', category: 'cognitive' },
  { id: 'talking', label: 'Talking', category: 'cognitive' },
  { id: 'sarcastic', label: 'Sarcastic', category: 'playful' },
  { id: 'love', label: 'Love', category: 'positive' },
  { id: 'greeting', label: 'Greeting', category: 'positive' },
  { id: 'crying-laughing', label: 'Crying-Laughing', category: 'playful' },
  { id: 'error', label: 'Error', category: 'system' },
  { id: 'low-battery', label: 'Low-Battery', category: 'system' },
  { id: 'celebration', label: 'Celebration', category: 'positive' },
];

function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.72);
  ctx.bezierCurveTo(
    cx - size * 1.15,
    cy + size * 0.05,
    cx - size * 0.95,
    cy - size * 0.85,
    cx,
    cy - size * 0.25
  );
  ctx.bezierCurveTo(
    cx + size * 0.95,
    cy - size * 0.85,
    cx + size * 1.15,
    cy + size * 0.05,
    cx,
    cy + size * 0.72
  );
  ctx.closePath();
  ctx.fill();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawBlush(
  ctx: CanvasRenderingContext2D,
  lx: number,
  rx: number,
  eyeY: number,
  alpha = 0.45
) {
  ctx.save();
  ctx.shadowBlur = 12;
  ctx.shadowColor = '#fb7185';
  ctx.fillStyle = `rgba(251, 113, 133, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(lx - 34, eyeY + 50, 24, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(rx + 34, eyeY + 50, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTalkingEqualizerMouth(
  ctx: CanvasRenderingContext2D,
  cx: number,
  mouthY: number,
  mouthOpen: number,
  elapsed: number,
  primaryGlow: string
) {
  ctx.fillStyle = primaryGlow;
  const barCount = 7;
  const barW = 14;
  const gap = 8;
  const totalW = barCount * barW + (barCount - 1) * gap;
  const startX = cx - totalW / 2;
  for (let i = 0; i < barCount; i++) {
    const weight = 1 - Math.abs(i - 3) * 0.18;
    const hBar =
      10 +
      (mouthOpen * 46 + Math.abs(Math.sin(elapsed * 14 + i * 0.85)) * 18) * weight;
    ctx.beginPath();
    ctx.roundRect(startX + i * (barW + gap), mouthY - hBar / 2, barW, hBar, 6);
    ctx.fill();
  }
}

/**
 * FaceAnimationEngine: Renders all 20 expressive animated digital faces + live speech mouth sync
 * + blinking + eye tracking + reminder/system icons directly onto the 3D TFT IPS display CanvasTexture.
 */
export function renderAnimatedFace(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pose: RobotKinematicPose,
  elapsed: number
): void {
  const expr = pose.activeExpression;

  // 1. Deep TFT IPS Backlight Backdrop
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.44,
    24,
    width * 0.5,
    height * 0.5,
    width * 0.68
  );
  if (expr === 'error') {
    bgGrad.addColorStop(0, '#2a1215');
    bgGrad.addColorStop(1, '#090406');
  } else if (expr === 'low-battery') {
    bgGrad.addColorStop(0, '#1f160c');
    bgGrad.addColorStop(1, '#070605');
  } else if (expr === 'love') {
    bgGrad.addColorStop(0, '#251026');
    bgGrad.addColorStop(1, '#06050d');
  } else {
    bgGrad.addColorStop(0, '#071c2e');
    bgGrad.addColorStop(1, '#020710');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle IPS sub-pixel scanlines
  ctx.fillStyle = 'rgba(56, 189, 248, 0.032)';
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
  }

  // Bounce modulation for joyful expressions
  const bounceY =
    expr === 'laughing' || expr === 'celebration' || expr === 'excited' || expr === 'crying-laughing'
      ? Math.sin(elapsed * 10) * 7
      : expr === 'funny'
        ? Math.sin(elapsed * 8) * 5
        : 0;

  const cx = width * 0.5;
  const eyeY = height * 0.43 + bounceY;
  const eyeGap = width * 0.21;
  const lx = cx - eyeGap;
  const rx = cx + eyeGap;
  const lookX = pose.pupilOffsetX * 15;
  const lookY = pose.pupilOffsetY * 11;

  // Color palette calibrated per emotional state
  let primaryGlow = '#38bdf8';
  let coreColor = '#e0f2fe';
  if (expr === 'angry') {
    primaryGlow = '#f97316';
    coreColor = '#ffedd5';
  } else if (expr === 'love') {
    primaryGlow = '#f472b6';
    coreColor = '#fce7f3';
  } else if (expr === 'error') {
    primaryGlow = '#fb923c';
    coreColor = '#ffedd5';
  } else if (expr === 'low-battery') {
    primaryGlow = '#f59e0b';
    coreColor = '#fef3c7';
  } else if (expr === 'sleepy') {
    primaryGlow = '#818cf8';
    coreColor = '#e0e7ff';
  } else if (expr === 'sad') {
    primaryGlow = '#60a5fa';
    coreColor = '#dbeafe';
  } else if (expr === 'celebration' || expr === 'excited' || expr === 'happy' || expr === 'greeting') {
    primaryGlow = '#22d3ee';
    coreColor = '#ecfeff';
  } else if (expr === 'cute' || expr === 'shy') {
    primaryGlow = '#38bdf8';
    coreColor = '#f0f9ff';
  }

  ctx.save();
  ctx.shadowColor = primaryGlow;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = primaryGlow;
  ctx.fillStyle = primaryGlow;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const blinkScale = Math.max(0.08, 1 - pose.blinkFactor * 0.92);

  // 2. Celebration Confetti / Listening Rings Background Accents
  if (expr === 'celebration') {
    const confettiColors = ['#22d3ee', '#facc15', '#fb7185', '#34d399', '#a78bfa'];
    for (let i = 0; i < 14; i++) {
      const px = ((i * 73 + elapsed * 35) % (width - 40)) + 20;
      const py = ((i * 41 + elapsed * 90) % (height - 40)) + 20;
      ctx.fillStyle = confettiColors[i % confettiColors.length];
      ctx.shadowBlur = 6;
      ctx.fillRect(px, py, 7, 7);
    }
    ctx.fillStyle = primaryGlow;
    ctx.shadowBlur = 18;
  } else if (expr === 'listening') {
    const pulse = (elapsed * 1.4) % 1;
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - pulse) * 0.45})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, height * 0.5, 95 + pulse * 115, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Draw Eyes for all 20 Expressions
  if (expr === 'happy' || expr === 'greeting') {
    ctx.lineWidth = 14;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 12, 42, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
    drawBlush(ctx, lx, rx, eyeY, 0.42);
    if (expr === 'greeting') {
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = '#fef08a';
      drawFourPointStar(ctx, width - 58, 66 + Math.sin(elapsed * 6) * 5, 16, 6);
    }
  } else if (expr === 'laughing' || expr === 'crying-laughing') {
    // Joyful squinting chevron eyes (> <)
    ctx.lineWidth = 13;
    // Left eye >
    ctx.beginPath();
    ctx.moveTo(lx - 32, eyeY - 22);
    ctx.lineTo(lx + 24, eyeY);
    ctx.lineTo(lx - 32, eyeY + 22);
    ctx.stroke();
    // Right eye <
    ctx.beginPath();
    ctx.moveTo(rx + 32, eyeY - 22);
    ctx.lineTo(rx - 24, eyeY);
    ctx.lineTo(rx + 32, eyeY + 22);
    ctx.stroke();
    drawBlush(ctx, lx, rx, eyeY, 0.45);

    if (expr === 'crying-laughing') {
      // Animated shimmering tears of joy flying out from outer corners!
      const dropShift = (elapsed * 26) % 18;
      ctx.fillStyle = '#7dd3fc';
      ctx.shadowColor = '#38bdf8';
      for (const [tx, dir] of [
        [lx - 42, -1],
        [rx + 42, 1],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(
          tx + dir * (dropShift * 0.8),
          eyeY + 24 + dropShift * 0.7,
          14,
          9,
          dir * -0.45,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
  } else if (expr === 'love') {
    const beat = 1 + Math.sin(elapsed * 7.5) * 0.1;
    ctx.fillStyle = '#f472b6';
    ctx.shadowColor = '#ec4899';
    drawHeart(ctx, lx, eyeY, 44 * beat);
    drawHeart(ctx, rx, eyeY, 44 * beat);
    ctx.fillStyle = '#fdf2f8';
    ctx.beginPath();
    ctx.arc(lx - 14, eyeY - 12, 7, 0, Math.PI * 2);
    ctx.arc(rx - 14, eyeY - 12, 7, 0, Math.PI * 2);
    ctx.fill();
    drawBlush(ctx, lx, rx, eyeY, 0.55);
  } else if (expr === 'excited' || expr === 'celebration') {
    const twinkle = 1 + Math.sin(elapsed * 9) * 0.1;
    for (const ex of [lx, rx]) {
      ctx.fillStyle = primaryGlow;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 45, 52 * blinkScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#fef08a';
      drawFourPointStar(ctx, ex + lookX * 0.3, eyeY + lookY * 0.3, 28 * twinkle, 9 * twinkle);
      drawFourPointStar(ctx, ex + 20, eyeY - 22, 10, 3.5);
    }
    drawBlush(ctx, lx, rx, eyeY, 0.45);
  } else if (expr === 'cute') {
    // Large sparkling adorable eyes with dual catchlights
    for (const ex of [lx, rx]) {
      ctx.fillStyle = primaryGlow;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 2, 48, 56 * blinkScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#062038';
      ctx.beginPath();
      ctx.ellipse(ex + lookX * 0.35, eyeY + 4 + lookY * 0.35, 32, 38 * blinkScale, 0, 0, Math.PI * 2);
      ctx.fill();
      if (blinkScale > 0.3) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 12 + lookX * 0.35, eyeY - 14 + lookY * 0.35, 13, 0, Math.PI * 2);
        ctx.arc(ex + 13 + lookX * 0.35, eyeY + 12 + lookY * 0.35, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawBlush(ctx, lx, rx, eyeY, 0.52);
  } else if (expr === 'surprised') {
    for (const ex of [lx, rx]) {
      ctx.fillStyle = primaryGlow;
      ctx.beginPath();
      ctx.arc(ex, eyeY, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#031322';
      ctx.beginPath();
      ctx.arc(ex + lookX * 0.25, eyeY + lookY * 0.25, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 14, eyeY - 14, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expr === 'error') {
    // Confused X-spiral eyes + gentle amber warning icon
    ctx.lineWidth = 11;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.moveTo(ex - 26, eyeY - 24);
      ctx.lineTo(ex + 26, eyeY + 24);
      ctx.moveTo(ex + 26, eyeY - 24);
      ctx.lineTo(ex - 26, eyeY + 24);
      ctx.stroke();
    }
    // Gentle warning triangle in upper right
    const warnAlpha = 0.65 + Math.sin(elapsed * 6) * 0.3;
    ctx.save();
    ctx.globalAlpha = warnAlpha;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(width - 54, 28);
    ctx.lineTo(width - 30, 68);
    ctx.lineTo(width - 78, 68);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('!', width - 60, 62);
    ctx.restore();
  } else if (expr === 'funny') {
    const pulse = 1 + Math.sin(elapsed * 8) * 0.08;
    ctx.fillStyle = primaryGlow;
    ctx.beginPath();
    ctx.ellipse(lx, eyeY, 44 * pulse, 48 * pulse * blinkScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#031322';
    ctx.beginPath();
    ctx.arc(lx + lookX, eyeY + lookY, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lx + lookX - 6, eyeY + lookY - 7, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(rx + 30, eyeY - 22);
    ctx.lineTo(rx - 18, eyeY);
    ctx.lineTo(rx + 30, eyeY + 22);
    ctx.stroke();
    drawBlush(ctx, lx, rx, eyeY, 0.48);
  } else {
    // Expressive rounded OLED eyes for neutral, talking, listening, thinking, shy, sarcastic, confused, sleepy, low-battery, sad, angry
    const eyeW = expr === 'listening' ? 46 : 42;
    const isDroopy = expr === 'sleepy' || expr === 'low-battery';
    const baseH = isDroopy ? 24 : expr === 'sarcastic' ? 30 : 50 * blinkScale;

    let customLookX = lookX;
    let customLookY = lookY;
    if (expr === 'thinking') {
      customLookX = 14 + Math.sin(elapsed * 1.8) * 6;
      customLookY = -16;
    } else if (expr === 'shy') {
      customLookX = -10;
      customLookY = 16;
    } else if (expr === 'sarcastic') {
      customLookX = 18;
      customLookY = -2;
    }

    for (let i = 0; i < 2; i++) {
      const ex = i === 0 ? lx : rx;
      const isLeft = i === 0;
      const localH = expr === 'confused' && !isLeft ? baseH * 0.7 : baseH;

      ctx.fillStyle = primaryGlow;
      ctx.beginPath();
      ctx.roundRect(ex - eyeW, eyeY - localH, eyeW * 2, localH * 2, 26);
      ctx.fill();

      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.roundRect(
        ex - eyeW * 0.72 + customLookX * 0.45,
        eyeY - localH * 0.72 + customLookY * 0.45,
        eyeW * 1.44,
        localH * 1.44,
        18
      );
      ctx.fill();

      if (localH > 16) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(
          ex - 12 + customLookX * 0.5,
          eyeY - localH * 0.34 + customLookY * 0.4,
          8,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Eyelid shaping masks
      if (expr === 'angry') {
        ctx.fillStyle = '#04101c';
        ctx.beginPath();
        if (isLeft) {
          ctx.moveTo(ex - 52, eyeY - 60);
          ctx.lineTo(ex + 52, eyeY - 12);
          ctx.lineTo(ex + 52, eyeY - 66);
        } else {
          ctx.moveTo(ex + 52, eyeY - 60);
          ctx.lineTo(ex - 52, eyeY - 12);
          ctx.lineTo(ex - 52, eyeY - 66);
        }
        ctx.closePath();
        ctx.fill();
      } else if (expr === 'sad') {
        ctx.fillStyle = '#04101c';
        ctx.beginPath();
        if (isLeft) {
          ctx.moveTo(ex - 52, eyeY - 12);
          ctx.lineTo(ex + 52, eyeY - 60);
          ctx.lineTo(ex - 52, eyeY - 66);
        } else {
          ctx.moveTo(ex + 52, eyeY - 12);
          ctx.lineTo(ex - 52, eyeY - 60);
          ctx.lineTo(ex + 52, eyeY - 66);
        }
        ctx.closePath();
        ctx.fill();
      } else if (isDroopy || expr === 'sarcastic') {
        ctx.fillStyle = expr === 'low-battery' ? '#120d08' : '#04101c';
        ctx.fillRect(ex - 50, eyeY - 46, 100, isDroopy ? 34 : 26);
      }
    }

    if (expr === 'shy') {
      drawBlush(ctx, lx, rx, eyeY, 0.58);
    }

    // Thinking animated ellipsis dots
    if (expr === 'thinking') {
      const dotPhase = Math.floor(elapsed * 3) % 4;
      ctx.fillStyle = '#7dd3fc';
      for (let d = 0; d < 3; d++) {
        ctx.globalAlpha = d < dotPhase ? 1 : 0.25;
        ctx.beginPath();
        ctx.arc(width - 94 + d * 22, 62, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Low-battery icon glyph in top-right corner of screen
    if (expr === 'low-battery') {
      const blink = Math.sin(elapsed * 4.5) > -0.2;
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.strokeRect(width - 96, 32, 54, 28);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(width - 42, 40, 7, 12);
      if (blink) {
        ctx.fillRect(width - 90, 38, 12, 16);
      }
      ctx.restore();
    }
  }

  // 4. Eyebrows
  ctx.lineWidth = 9;
  ctx.strokeStyle = primaryGlow;
  if (expr === 'confused' || expr === 'sarcastic') {
    ctx.beginPath();
    ctx.arc(lx, eyeY - 56, 28, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx - 30, eyeY - 54);
    ctx.lineTo(rx + 32, eyeY - 48);
    ctx.stroke();
  } else if (expr === 'thinking') {
    ctx.beginPath();
    ctx.moveTo(lx - 26, eyeY - 62);
    ctx.lineTo(lx + 26, eyeY - 66);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY - 60, 26, Math.PI * 1.15, Math.PI * 1.85);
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
  } else if (expr === 'surprised') {
    ctx.beginPath();
    ctx.arc(lx, eyeY - 64, 28, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY - 64, 28, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (expr === 'neutral' || expr === 'talking' || expr === 'listening') {
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(lx - 26, eyeY - 68);
    ctx.lineTo(lx + 26, eyeY - 68);
    ctx.moveTo(rx - 26, eyeY - 68);
    ctx.lineTo(rx + 26, eyeY - 68);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 5. Mouth (Speech-Synced whenever isSpeaking is true, or expression-specific)
  const mouthY = height * 0.74 + bounceY * 0.5;
  ctx.strokeStyle = primaryGlow;
  ctx.fillStyle = primaryGlow;
  ctx.lineWidth = 10;

  if (expr === 'talking' || pose.isSpeaking) {
    drawTalkingEqualizerMouth(ctx, cx, mouthY, Math.max(0.25, pose.mouthOpen), elapsed, primaryGlow);
  } else if (
    expr === 'laughing' ||
    expr === 'crying-laughing' ||
    expr === 'celebration' ||
    expr === 'excited' ||
    expr === 'funny'
  ) {
    const openH = 26 + Math.abs(Math.sin(elapsed * 7.8)) * 22;
    ctx.beginPath();
    ctx.moveTo(cx - 56, mouthY - 10);
    ctx.quadraticCurveTo(cx, mouthY + openH * 1.45, cx + 56, mouthY - 10);
    ctx.closePath();
    ctx.fill();
    if (expr === 'funny' || expr === 'laughing') {
      ctx.fillStyle = '#fb7185';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.ellipse(cx + 10, mouthY + openH * 0.52, 20, 13, 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expr === 'cute' || expr === 'love') {
    // Adorable cat-like ':3' w-smile
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx - 18, mouthY - 6, 18, Math.PI * 0.1, Math.PI * 0.9);
    ctx.arc(cx + 18, mouthY - 6, 18, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  } else if (expr === 'happy' || expr === 'greeting') {
    ctx.beginPath();
    ctx.arc(cx, mouthY - 16, 46, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else if (expr === 'surprised') {
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 4, 22, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (expr === 'sarcastic') {
    ctx.beginPath();
    ctx.moveTo(cx - 34, mouthY + 6);
    ctx.quadraticCurveTo(cx + 8, mouthY + 8, cx + 38, mouthY - 14);
    ctx.stroke();
  } else if (expr === 'sad' || expr === 'low-battery') {
    ctx.beginPath();
    ctx.arc(cx, mouthY + 34, 38, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  } else if (expr === 'angry' || expr === 'error') {
    ctx.beginPath();
    ctx.moveTo(cx - 44, mouthY + 8);
    ctx.lineTo(cx - 20, mouthY - 6);
    ctx.lineTo(cx, mouthY + 8);
    ctx.lineTo(cx + 20, mouthY - 6);
    ctx.lineTo(cx + 44, mouthY + 8);
    ctx.stroke();
  } else if (expr === 'confused' || expr === 'thinking') {
    ctx.beginPath();
    ctx.moveTo(cx - 34, mouthY + 4);
    ctx.quadraticCurveTo(cx - 8, mouthY - 10, cx + 10, mouthY + 4);
    ctx.quadraticCurveTo(cx + 24, mouthY + 14, cx + 38, mouthY - 2);
    ctx.stroke();
  } else if (expr === 'shy') {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, mouthY - 6, 20, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  } else if (expr === 'sleepy') {
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 4, 18, 12 + Math.sin(elapsed * 2) * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = '#a5b4fc';
    const floatY = Math.sin(elapsed * 2.2) * 8;
    ctx.fillText('z', width - 92, 92 + floatY);
    ctx.font = 'bold 32px monospace';
    ctx.fillText('Z', width - 66, 66 - floatY * 0.6);
  } else if (expr === 'listening') {
    ctx.beginPath();
    ctx.arc(cx, mouthY - 18, 30, Math.PI * 0.24, Math.PI * 0.76);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, mouthY - 22, 42, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();
  }

  // 6. Reminder Bell / Urgent Alert Overlay on TFT Display when Reminder Active
  if (pose.reminderIcon && pose.reminderIcon !== 'none') {
    const isUrgent = pose.reminderIcon === 'urgent';
    const badgeColor = isUrgent ? '#ef4444' : '#38bdf8';
    const ringSwing = Math.sin(elapsed * (isUrgent ? 18 : 10)) * 0.22;
    ctx.save();
    ctx.translate(64, 54);
    ctx.rotate(ringSwing);
    ctx.fillStyle = badgeColor;
    ctx.shadowColor = badgeColor;
    ctx.shadowBlur = 14;
    // Simple crisp reminder bell silhouette
    ctx.beginPath();
    ctx.arc(0, -4, 15, Math.PI, 0);
    ctx.lineTo(18, 14);
    ctx.lineTo(-18, 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (isUrgent) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, width - 12, height - 12);
    }
  }

  // 7. Live Charging & Battery Percentage Overlay on TFT Display
  if (pose.chargingOverlay && pose.chargingOverlay.mode !== 'none') {
    const { mode, percentage } = pose.chargingOverlay;
    const pct = Math.max(0, Math.min(100, Math.round(percentage)));
    const accent =
      mode === 'error'
        ? '#ef4444'
        : mode === 'low'
          ? '#f59e0b'
          : mode === 'full'
            ? '#22c55e'
            : '#22d3ee';

    ctx.save();
    // Crisp battery gauge icon at top-right of TFT screen
    const bx = width - 122;
    const by = 24;
    const bw = 54;
    const bh = 24;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);
    // Battery positive terminal nub
    ctx.fillStyle = accent;
    ctx.fillRect(bx + bw + 2, by + 6, 5, 12);

    // Animated fill level
    const fillW = Math.max(4, ((bw - 8) * pct) / 100);
    ctx.fillStyle = accent;
    ctx.globalAlpha = mode === 'wired' || mode === 'wireless' ? 0.78 + Math.sin(elapsed * 4.5) * 0.2 : 0.92;
    ctx.fillRect(bx + 4, by + 4, fillW, bh - 8);
    ctx.globalAlpha = 1;

    // Percentage readout
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = accent;
    ctx.textAlign = 'right';
    ctx.fillText(`${pct}%`, bx - 10, by + 19);

    // Cute charging bolt or wireless wave badge at top-left
    if (mode === 'wired' || mode === 'wireless') {
      ctx.fillStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(46, 20);
      ctx.lineTo(32, 42);
      ctx.lineTo(43, 42);
      ctx.lineTo(37, 60);
      ctx.lineTo(54, 36);
      ctx.lineTo(43, 36);
      ctx.closePath();
      ctx.fill();

      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(mode === 'wireless' ? 'QI CHG' : 'USB-C', 62, 43);
    } else if (mode === 'full') {
      ctx.font = 'bold 15px monospace';
      ctx.fillStyle = '#22c55e';
      ctx.textAlign = 'left';
      ctx.fillText('100% FULL', 26, 42);
    } else if (mode === 'error') {
      ctx.font = 'bold 15px monospace';
      ctx.fillStyle = '#ef4444';
      ctx.textAlign = 'left';
      ctx.fillText('CHG FAULT', 26, 42);
    }
    ctx.restore();
  }

  ctx.restore();

  // Thin crisp display border vignette
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, width - 16, height - 16);
}

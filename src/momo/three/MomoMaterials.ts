import * as THREE from 'three';

/**
 * Shared procedural PBR palette & texture helpers for PocketBuddy AI – Momo.
 * Aesthetic: Warm brushed copper, ceramic pearl white, glossy obsidian glass,
 * soft charcoal elastomer pads, and refined cyan/violet LED accents.
 */
export const MOMO_PALETTE = {
  pearlWhite: '#f5f2ed',
  pearlCream: '#ebe5dc',
  pawGroove: '#2a303f',
  pawDarkShell: '#1d222c',
  pawPadSlate: '#6c7484',
  pawPadPink: '#f6a2b4',
  pawPadCoral: '#ef869b',
  warmCopper: '#c97b53',
  deepCopper: '#965435',
  obsidianGlass: '#080b12',
  graphiteBody: '#1b202c',
  softPad: '#161a24',
  heartGlow: '#fff7ed',
  cyanLed: '#22d3ee',
  violetLed: '#a78bfa',
  studioBg: '#0c1018',
};

export function createMomoContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(3, 6, 12, 0.78)');
  grad.addColorStop(0.55, 'rgba(5, 9, 18, 0.36)');
  grad.addColorStop(1, 'rgba(5, 9, 18, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createMomoPcbTexture(variant: 'emerald' | 'indigo' | 'copper'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const base =
    variant === 'emerald' ? '#0f4c3a' : variant === 'indigo' ? '#1e2952' : '#4a2a1d';
  const trace =
    variant === 'emerald' ? '#2dd4bf' : variant === 'indigo' ? '#818cf8' : '#e09f74';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = trace;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  for (let i = 16; i < 248; i += 24) {
    ctx.beginPath();
    ctx.moveTo(12, i);
    ctx.lineTo(96, i);
    ctx.lineTo(120, i + 12);
    ctx.lineTo(244, i + 12);
    ctx.stroke();
  }

  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#eab308';
  for (let x = 24; x <= 232; x += 34) {
    for (let y = 24; y <= 232; y += 52) {
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a subtle brushed metallic roughness/bump map for warm copper accents.
 */
export function createBrushedCopperTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    const lum = 112 + ((y * 37) % 32);
    ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
    ctx.fillRect(0, y, 128, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

export function detectMomoSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

import * as THREE from 'three';

/**
 * Shared clipping plane for CAD Cutaway View (slices the right-front +X side open cleanly).
 */
export const CUTAWAY_CLIP_PLANE = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.02);

/**
 * Detects CPU software WebGL (SwiftShader, llvmpipe, WARP) from GPU renderer string.
 * Frees the temporary probe context immediately.
 */
let cachedSoftwareGl: boolean | null = null;
export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = false;
    return false;
  }
}

/**
 * Creates a centered 2D rounded-rectangle THREE.Shape.
 */
export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2 - 0.001, height / 2 - 0.001);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/**
 * Creates a centered beveled rounded-box ExtrudeGeometry (high-craft consumer hardware silhouette).
 */
export function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevelSize = 0.025,
  bevelThickness = 0.025,
  bevelSegments = 4
): THREE.ExtrudeGeometry {
  const innerW = Math.max(0.02, width - bevelSize * 2);
  const innerH = Math.max(0.02, height - bevelSize * 2);
  const innerD = Math.max(0.01, depth - bevelThickness * 2);
  const shape = createRoundedRectShape(innerW, innerH, Math.max(0.01, radius - bevelSize));

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelSegments,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 14,
  });
  geom.center();
  return geom;
}

/**
 * Creates a hollow rounded-frame ExtrudeGeometry (for bezel frames, open shells, or chassis ribs).
 */
export function createHollowFrameGeometry(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  depth: number,
  outerRadius: number,
  innerRadius: number,
  bevelSize = 0.012
): THREE.ExtrudeGeometry {
  const outer = createRoundedRectShape(outerW, outerH, outerRadius);
  const hole = new THREE.Path();
  const x = -innerW / 2;
  const y = -innerH / 2;
  const r = Math.min(innerRadius, innerW / 2 - 0.001, innerH / 2 - 0.001);

  hole.moveTo(x + r, y);
  hole.lineTo(x + innerW - r, y);
  hole.quadraticCurveTo(x + innerW, y, x + innerW, y + r);
  hole.lineTo(x + innerW, y + innerH - r);
  hole.quadraticCurveTo(x + innerW, y + innerH, x + innerW - r, y + innerH);
  hole.lineTo(x + r, y + innerH);
  hole.quadraticCurveTo(x, y + innerH, x, y + innerH - r);
  hole.lineTo(x, y + r);
  hole.quadraticCurveTo(x, y, x + r, y);
  outer.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
    curveSegments: 12,
  });
  geom.center();
  return geom;
}

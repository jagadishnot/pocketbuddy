import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { renderMomoFaceCanvas } from '../engines/MomoExpressionEngine';
import type { MomoAnimationState } from '../types';

interface MomoFaceProps {
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  elapsedRef: React.MutableRefObject<number>;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * Oversized glossy black rounded-rectangular OLED face display embedded cleanly
 * inside Momo's thin brushed-copper bezel. Renders large sparkling eyes, animated eyebrows,
 * rosy blush cheeks, and live lip-synced mouth across all 25 expressions.
 */
export const MomoFace: React.FC<MomoFaceProps> = ({ animStateRef, elapsedRef }) => {
  const { gl } = useThree();
  const lastDrawRef = useRef(-1);

  const { canvas, ctx, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 340;
    const context = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return { canvas: c, ctx: context, texture: tex };
  }, [gl]);

  // Rounded-rectangular OLED screen surface matching copper bezel opening (0.845 × 0.515, r = 0.122)
  const screenGeo = useMemo(() => {
    const w = 0.845;
    const h = 0.515;
    const shape = createRoundedRectShape(w, h, 0.122);
    const geo = new THREE.ShapeGeometry(shape, 24);
    const pos = geo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      uvs[i * 2] = x / w + 0.5;
      uvs[i * 2 + 1] = y / h + 0.5;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    renderMomoFaceCanvas(ctx, {
      emotion: animStateRef.current.activeEmotion,
      blinkFactor: 0,
      mouthOpen: 0,
      pupilOffsetX: 0,
      pupilOffsetY: 0,
      time: 0,
      isSpeaking: false,
      sleepMode: false,
      chargingMode: 'none',
      batteryPercent: 86,
      blushBoost: 0,
    });
    texture.needsUpdate = true;

    return () => {
      texture.dispose();
      screenGeo.dispose();
    };
  }, [ctx, texture, screenGeo, animStateRef, canvas]);

  useFrame(() => {
    const t = elapsedRef.current;
    if (Math.abs(t - lastDrawRef.current) < 0.032 && lastDrawRef.current >= 0) {
      return;
    }
    lastDrawRef.current = t;
    const s = animStateRef.current;
    renderMomoFaceCanvas(ctx, {
      emotion: s.activeEmotion,
      blinkFactor: s.blinkFactor,
      mouthOpen: s.mouthOpen,
      pupilOffsetX: s.pupilOffsetX,
      pupilOffsetY: s.pupilOffsetY,
      time: t,
      isSpeaking: s.isSpeaking,
      sleepMode: s.sleepMode,
      chargingMode: s.chargingMode,
      batteryPercent: s.batteryPercent,
      blushBoost: s.blushBoost,
    });
    texture.needsUpdate = true;
  });

  return (
    <group position={[0, -0.01, 0.383]} name="momo-oled-face">
      {/* Recessed glossy black backing plate */}
      <mesh geometry={screenGeo} position={[0, 0, -0.005]}>
        <meshPhysicalMaterial
          color="#04070d"
          roughness={0.08}
          metalness={0.12}
          clearcoat={1.0}
          clearcoatRoughness={0.06}
        />
      </mesh>
      {/* Active luminous OLED pixel plane */}
      <mesh geometry={screenGeo}>
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={1.25}
          roughness={0.14}
          metalness={0.04}
        />
      </mesh>
      {/* Protective glossy front glass cover sheet */}
      <mesh geometry={screenGeo} position={[0, 0, 0.003]}>
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.05}
          metalness={0.0}
          clearcoat={1.0}
          clearcoatRoughness={0.04}
          transparent
          opacity={0.06}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

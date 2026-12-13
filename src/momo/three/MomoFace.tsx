import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { renderMomoFaceCanvas } from '../engines/MomoExpressionEngine';
import type { MomoAnimationState } from '../types';

interface MomoFaceProps {
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  elapsedRef: React.MutableRefObject<number>;
}

/**
 * Oversized curved glossy black oval OLED face display embedded flush inside
 * baby-monkey Momo's warm copper bezel. Renders sparkling eyes, blush, muzzle, and mouth.
 */
export const MomoFace: React.FC<MomoFaceProps> = ({ animStateRef, elapsedRef }) => {
  const { gl } = useThree();
  const lastDrawRef = useRef(-1);

  const { canvas, ctx, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const context = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return { canvas: c, ctx: context, texture: tex };
  }, [gl]);

  // Smooth oversized baby-monkey elliptical OLED dome (Rx = 0.495, Ry = 0.342)
  const screenGeo = useMemo(() => {
    const rings = 14;
    const segments = 60;
    const rx = 0.495;
    const ry = 0.342;
    const domeBulge = 0.064;

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    positions.push(0, 0, domeBulge);
    uvs.push(0.5, 0.5);

    for (let r = 1; r <= rings; r++) {
      const frac = r / rings;
      const z = domeBulge * Math.cos((frac * Math.PI) / 2);
      for (let s = 0; s < segments; s++) {
        const theta = (s / segments) * Math.PI * 2;
        const nx = Math.cos(theta) * frac;
        const ny = Math.sin(theta) * frac;
        positions.push(nx * rx, ny * ry, z);
        uvs.push(0.5 + nx * 0.48, 0.5 + ny * 0.48);
      }
    }

    for (let s = 0; s < segments; s++) {
      const next = (s + 1) % segments;
      indices.push(0, 1 + s, 1 + next);
    }

    for (let r = 1; r < rings; r++) {
      const innerStart = 1 + (r - 1) * segments;
      const outerStart = 1 + r * segments;
      for (let s = 0; s < segments; s++) {
        const next = (s + 1) % segments;
        const i0 = innerStart + s;
        const i1 = innerStart + next;
        const o0 = outerStart + s;
        const o1 = outerStart + next;
        indices.push(i0, o0, o1);
        indices.push(i0, o1, i1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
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
    <group position={[0, -0.018, 0.51]} name="momo-oled-face">
      <mesh geometry={screenGeo} position={[0, 0, -0.008]}>
        <meshPhysicalMaterial
          color="#04070d"
          roughness={0.08}
          metalness={0.12}
          clearcoat={1.0}
          clearcoatRoughness={0.06}
        />
      </mesh>
      <mesh geometry={screenGeo}>
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={1.25}
          roughness={0.12}
          metalness={0.04}
        />
      </mesh>
    </group>
  );
};

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ComponentRenderStyle } from '../../engine/explodedLayout';
import type { RobotKinematicPose } from '../../types/robot';
import { renderAnimatedFace } from '../../engine/FaceAnimationEngine';
import { createHollowFrameGeometry } from '../geometryUtils';
import { getPcbTexture } from '../proceduralTextures';

interface DisplayModuleProps {
  poseRef: React.MutableRefObject<RobotKinematicPose>;
  elapsedRef: React.MutableRefObject<number>;
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Layer 2: 2.6" TFT IPS Display, Animated Digital Face CanvasTexture,
 * Driver PCB, Aluminum Mounting Brackets, Smoked Visor, and Orange Kapton FPC Ribbon Cable.
 */
export const DisplayModule: React.FC<DisplayModuleProps> = ({
  poseRef,
  elapsedRef,
  style,
  onSelect,
}) => {
  const lastDrawRef = useRef(-1);

  const { canvas, ctx, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    const context = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { canvas: c, ctx: context, texture: tex };
  }, []);

  const pcbTex = useMemo(() => getPcbTexture('blue-carrier'), []);

  const bezelGeometry = useMemo(
    () => createHollowFrameGeometry(0.74, 0.44, 0.62, 0.35, 0.032, 0.08, 0.045, 0.008),
    []
  );

  // Orange Kapton FPC ribbon curve looping from back of display down toward neck
  const fpcGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.15, -0.045),
      new THREE.Vector3(0, -0.22, -0.11),
      new THREE.Vector3(0, -0.27, -0.21),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.012, 6, false);
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
      bezelGeometry.dispose();
      fpcGeometry.dispose();
    };
  }, [texture, bezelGeometry, fpcGeometry]);

  // Update the live TFT face canvas smoothly (throttled to ~24 Hz to keep software WebGL crisp & fast)
  useFrame(() => {
    const now = elapsedRef.current;
    if (lastDrawRef.current < 0 || Math.abs(now - lastDrawRef.current) > 0.04) {
      renderAnimatedFace(ctx, canvas.width, canvas.height, poseRef.current, now);
      texture.needsUpdate = true;
      lastDrawRef.current = now;
    }
  });

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#0ea5e9' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.35 : 0;

  return (
    <group
      name="display-module"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Smoked glossy face bezel frame */}
      <mesh geometry={bezelGeometry} position={[0, 0, 0.01]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#0f172a"
          roughness={0.18}
          metalness={0.25}
          clearcoat={0.9}
          clearcoatRoughness={0.12}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Active 2.6" TFT IPS LCD Panel displaying animated face */}
      <mesh position={[0, 0, 0.016]}>
        <planeGeometry args={[0.62, 0.35]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#ffffff"
          emissiveIntensity={0.92}
          roughness={0.12}
          metalness={0.05}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Protective optical glass cover overlay */}
      <mesh position={[0, 0, 0.025]} renderOrder={4}>
        <planeGeometry args={[0.64, 0.37]} />
        <meshStandardMaterial
          color="#a5f3fc"
          roughness={0.06}
          metalness={0.1}
          transparent
          opacity={0.08 * style.opacity}
          depthWrite={false}
        />
      </mesh>

      {/* Display Driver PCB behind LCD */}
      <mesh position={[0, 0, -0.025]} castShadow>
        <boxGeometry args={[0.66, 0.38, 0.018]} />
        <meshStandardMaterial
          map={pcbTex}
          color="#ffffff"
          roughness={0.45}
          metalness={0.2}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Left & Right Aluminum Screen Mounting Brackets */}
      {[-0.355, 0.355].map((xPos, idx) => (
        <group key={idx} position={[xPos, 0, -0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.036, 0.32, 0.042]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.26}
              metalness={0.86}
              transparent={style.transparent}
              opacity={style.opacity}
            />
          </mesh>
          {/* M2 bracket mounting bolts */}
          {[-0.11, 0.11].map((yOff, bIdx) => (
            <mesh key={bIdx} position={[0, yOff, -0.024]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.014, 10]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.9} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Orange Kapton FPC Display Ribbon Cable */}
      <mesh geometry={fpcGeometry} scale={[2.8, 0.25, 1]}>
        <meshStandardMaterial
          color="#ea580c"
          roughness={0.38}
          metalness={0.22}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>
    </group>
  );
};

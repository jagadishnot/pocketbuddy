import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getExplodedOffset,
  type ComponentRenderStyle,
} from '../../engine/explodedLayout';
import { getPcbTexture } from '../proceduralTextures';

interface SpeakerModuleProps {
  explodeCurrentRef: React.MutableRefObject<number>;
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Layer 11: Voice Output Assembly
 * - MAX98357A I2S Class-D Audio Amplifier PCB (purple breakout)
 * - Miniature 4-Ohm 28mm Speaker inside sealed acoustic resonance enclosure chamber
 */
export const SpeakerModule: React.FC<SpeakerModuleProps> = ({
  explodeCurrentRef,
  style,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const ampTex = useMemo(() => getPcbTexture('purple-amp'), []);

  useFrame(() => {
    if (groupRef.current) {
      const [ox, oy, oz] = getExplodedOffset('audio-system', explodeCurrentRef.current);
      groupRef.current.position.set(-0.20 + ox, 0.30 + oy, -0.17 + oz);
    }
  });

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#0ea5e9' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.42 : 0;

  return (
    <group
      ref={groupRef}
      position={[-0.20, 0.30, -0.17]}
      name="audio-system"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Sealed Acoustic Speaker Resonance Chamber */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.25, 0.22, 0.095]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.54}
          metalness={0.22}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Miniature 4-Ohm Neodymium Speaker Cone facing rear grille */}
      <group position={[0, 0, -0.05]} rotation={[Math.PI / 2, 0, 0]}>
        {/* Speaker outer aluminum basket */}
        <mesh castShadow>
          <cylinderGeometry args={[0.095, 0.095, 0.022, 24]} />
          <meshStandardMaterial
            color="#94a3b8"
            roughness={0.28}
            metalness={0.86}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
        {/* Diaphragm surround */}
        <mesh position={[0, -0.012, 0]}>
          <cylinderGeometry args={[0.078, 0.082, 0.008, 24]} />
          <meshStandardMaterial color="#0f172a" roughness={0.75} />
        </mesh>
        {/* Central dust cap */}
        <mesh position={[0, -0.016, 0]}>
          <sphereGeometry args={[0.032, 16, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.4} />
        </mesh>
        {/* Copper magnet coil accent on inner side */}
        <mesh position={[0, 0.025, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 0.032, 20]} />
          <meshStandardMaterial color="#b45309" roughness={0.3} metalness={0.88} />
        </mesh>
      </group>

      {/* MAX98357A I2S Class-D Audio Amplifier Breakout PCB */}
      <group position={[0.02, 0.15, 0.02]}>
        <mesh castShadow>
          <boxGeometry args={[0.17, 0.14, 0.016]} />
          <meshStandardMaterial
            map={ampTex}
            color="#ffffff"
            roughness={0.46}
            metalness={0.22}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
        {/* MAX98357A QFN IC */}
        <mesh position={[0, 0, 0.012]}>
          <boxGeometry args={[0.045, 0.045, 0.01]} />
          <meshStandardMaterial color="#090d16" roughness={0.4} metalness={0.35} />
        </mesh>
        {/* 2-Pin Speaker Screw Terminal Block */}
        <mesh position={[-0.055, -0.04, 0.02]}>
          <boxGeometry args={[0.048, 0.036, 0.032]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
};

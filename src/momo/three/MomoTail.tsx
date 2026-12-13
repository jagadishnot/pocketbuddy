import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MOMO_TAIL_SEGMENT_COUNT } from '../engines/MomoTailAnimationEngine';
import type { MomoAnimationState } from '../types';
import { MOMO_PALETTE } from './MomoMaterials';

interface MomoTailProps {
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  explodeRef: React.MutableRefObject<number>;
  sleepMode: boolean;
}

const SEGMENT_LENGTHS = [0.165, 0.16, 0.155, 0.15, 0.142, 0.135, 0.125, 0.115];
const SEGMENT_RADII = [0.06, 0.056, 0.052, 0.048, 0.045, 0.042, 0.039, 0.037];

/**
 * Momo's Signature Baby-Monkey Tail:
 * Large, smooth, articulated C-curved mechanical monkey tail emerging from the lower rear seated body
 * and curling playfully upward around Momo's side so it is unmistakably visible from front-side views.
 */
export const MomoTail: React.FC<MomoTailProps> = ({ animStateRef, explodeRef, sleepMode }) => {
  const rootRef = useRef<THREE.Group>(null);
  const segRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame(() => {
    const segs = animStateRef.current.tailSegments;
    const exp = explodeRef.current;

    if (rootRef.current) {
      // Mounted low on the right-rear seated body & angled outward so the C-arc frames Momo's side cleanly
      rootRef.current.position.set(0.20, 0.20, -0.31 - exp * 0.65);
    }

    for (let i = 0; i < MOMO_TAIL_SEGMENT_COUNT; i++) {
      const grp = segRefs.current[i];
      const pose = segs[i];
      if (grp && pose) {
        grp.rotation.set(pose.pitch, pose.yaw, pose.roll);
      }
    }
  });

  const renderChain = (index: number): React.ReactNode => {
    if (index >= MOMO_TAIL_SEGMENT_COUNT) {
      // Cute rounded luminous baby-monkey tail tip
      return (
        <group position={[0, 0, -0.025]}>
          <mesh castShadow>
            <sphereGeometry args={[0.054, 22, 20]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.22}
              clearcoat={0.68}
            />
          </mesh>
          <mesh position={[0, 0, -0.034]}>
            <sphereGeometry args={[0.034, 18, 18]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={sleepMode ? 0.55 : 1.55}
              roughness={0.18}
            />
          </mesh>
        </group>
      );
    }

    const len = SEGMENT_LENGTHS[index];
    const rad = SEGMENT_RADII[index];
    const isEven = index % 2 === 0;

    return (
      <group
        key={index}
        ref={(el) => {
          segRefs.current[index] = el;
        }}
        position={index === 0 ? [0, 0, 0] : [0, 0, -SEGMENT_LENGTHS[index - 1]]}
        name={`momo-tail-segment-${index + 1}`}
      >
        {/* Smooth Warm-Copper Ball Servo Joint */}
        <mesh castShadow>
          <sphereGeometry args={[rad * 1.04, 18, 16]} />
          <meshStandardMaterial
            color={MOMO_PALETTE.warmCopper}
            roughness={0.24}
            metalness={0.88}
          />
        </mesh>

        {/* Glowing Cyan / Violet LED Accent Ring */}
        <mesh position={[0, 0, -len * 0.22]}>
          <torusGeometry args={[rad * 0.96, 0.008, 10, 26]} />
          <meshStandardMaterial
            color={isEven ? MOMO_PALETTE.cyanLed : MOMO_PALETTE.violetLed}
            emissive={isEven ? MOMO_PALETTE.cyanLed : MOMO_PALETTE.violetLed}
            emissiveIntensity={sleepMode ? 0.4 : 1.25}
          />
        </mesh>

        {/* Smooth Rounded Pearl-White Tail Segment Fairing */}
        <mesh position={[0, 0, -len * 0.52]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[rad * 0.9, rad * 0.97, len * 0.8, 22]} />
          <meshPhysicalMaterial
            color={MOMO_PALETTE.pearlWhite}
            roughness={0.24}
            metalness={0.04}
            clearcoat={0.62}
          />
        </mesh>

        {renderChain(index + 1)}
      </group>
    );
  };

  return (
    <group
      ref={rootRef}
      position={[0.20, 0.20, -0.31]}
      rotation={[0, -1.18, 0]}
      name="momo-signature-tail"
    >
      {/* Smooth Copper Tail Drive Collar mounted into lower rear seated body */}
      <mesh position={[0, 0, 0.038]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.078, 0.094, 0.085, 24]} />
        <meshStandardMaterial
          color={MOMO_PALETTE.warmCopper}
          roughness={0.26}
          metalness={0.88}
        />
      </mesh>
      {renderChain(0)}
    </group>
  );
};

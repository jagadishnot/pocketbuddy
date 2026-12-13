import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MomoAnimationState } from '../types';
import { MomoHands } from './MomoHands';
import { MOMO_PALETTE } from './MomoMaterials';

interface MomoArmsProps {
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  explodeRef: React.MutableRefObject<number>;
}

interface SingleArmProps {
  side: 'left' | 'right';
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  explodeRef: React.MutableRefObject<number>;
}

/**
 * Short, soft, chubby rounded baby-monkey robotic arms with smooth copper ball joints,
 * tiny glowing shoulder light ring, and cute paw-like 3-finger hands.
 */
const SingleMomoArm: React.FC<SingleArmProps> = ({ side, animStateRef, explodeRef }) => {
  const shoulderMountRef = useRef<THREE.Group>(null);
  const shoulderPivotRef = useRef<THREE.Group>(null);
  const elbowPivotRef = useRef<THREE.Group>(null);
  const wristPivotRef = useRef<THREE.Group>(null);

  const mirror = side === 'right' ? 1 : -1;
  const initialPose =
    side === 'right' ? animStateRef.current.rightArm : animStateRef.current.leftArm;

  useFrame(() => {
    const pose =
      side === 'right' ? animStateRef.current.rightArm : animStateRef.current.leftArm;
    const exp = explodeRef.current;

    if (shoulderMountRef.current) {
      shoulderMountRef.current.position.set(mirror * (0.375 + exp * 0.42), 0.585, 0.045);
    }
    if (shoulderPivotRef.current) {
      shoulderPivotRef.current.rotation.set(
        pose.shoulderPitch,
        mirror * (pose.shoulderYaw ?? 0),
        mirror * pose.shoulderRoll
      );
    }
    if (elbowPivotRef.current) {
      elbowPivotRef.current.rotation.set(pose.elbowFlex, 0, mirror * (pose.elbowRoll ?? 0));
    }
    if (wristPivotRef.current) {
      wristPivotRef.current.rotation.set(
        pose.wristPitch ?? 0,
        pose.wristRoll,
        mirror * (pose.wristTilt ?? 0)
      );
    }
  });

  return (
    <group
      ref={shoulderMountRef}
      position={[mirror * 0.375, 0.585, 0.045]}
      name={`momo-arm-${side}`}
    >
      {/* Smooth Rounded Shoulder Cushion Flange */}
      <mesh position={[-mirror * 0.032, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.068, 0.082, 0.072, 24]} />
        <meshStandardMaterial color={MOMO_PALETTE.pearlCream} roughness={0.3} metalness={0.05} />
      </mesh>

      {/* Warm Copper Rounded Shoulder Ball Joint (3-DOF Articulated) */}
      <group
        ref={shoulderPivotRef}
        rotation={[
          initialPose.shoulderPitch,
          mirror * (initialPose.shoulderYaw ?? 0),
          mirror * initialPose.shoulderRoll,
        ]}
      >
        <mesh castShadow>
          <sphereGeometry args={[0.07, 24, 20]} />
          <meshStandardMaterial
            color={MOMO_PALETTE.warmCopper}
            roughness={0.24}
            metalness={0.88}
          />
        </mesh>

        {/* Short Chubby Pearl-White Upper Arm */}
        <mesh position={[0, -0.105, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.06, 0.1, 10, 20]} />
          <meshPhysicalMaterial
            color={MOMO_PALETTE.pearlWhite}
            roughness={0.24}
            metalness={0.03}
            clearcoat={0.62}
          />
        </mesh>

        {/* Soft Cyan Glowing Shoulder Accent Ring */}
        <mesh position={[0, -0.062, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.061, 0.007, 10, 24]} />
          <meshStandardMaterial
            color={MOMO_PALETTE.cyanLed}
            emissive={MOMO_PALETTE.cyanLed}
            emissiveIntensity={0.95}
          />
        </mesh>

        {/* Smooth Copper Elbow Joint (2-DOF Flex + Akimbo Inward Roll) */}
        <group
          ref={elbowPivotRef}
          position={[0, -0.195, 0]}
          rotation={[initialPose.elbowFlex, 0, mirror * (initialPose.elbowRoll ?? 0)]}
        >
          <mesh castShadow>
            <sphereGeometry args={[0.056, 20, 18]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.24}
              metalness={0.88}
            />
          </mesh>

          {/* Short Rounded Forearm */}
          <mesh position={[0, -0.09, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.056, 0.085, 10, 20]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.24}
              metalness={0.03}
              clearcoat={0.62}
            />
          </mesh>

          {/* Articulated 3-DOF Wrist + Cute Rounded 5-Digit Baby-Monkey Paw */}
          <group
            ref={wristPivotRef}
            position={[0, -0.168, 0]}
            rotation={[
              initialPose.wristPitch ?? 0,
              initialPose.wristRoll,
              mirror * (initialPose.wristTilt ?? 0),
            ]}
          >
            <MomoHands side={side} animStateRef={animStateRef} />
          </group>
        </group>
      </group>
    </group>
  );
};

export const MomoArms: React.FC<MomoArmsProps> = ({ animStateRef, explodeRef }) => {
  return (
    <group name="momo-bilateral-arms">
      <SingleMomoArm side="left" animStateRef={animStateRef} explodeRef={explodeRef} />
      <SingleMomoArm side="right" animStateRef={animStateRef} explodeRef={explodeRef} />
    </group>
  );
};

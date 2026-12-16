import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MomoAnimationState } from '../types';
import { MomoHands } from './MomoHands';
import { createBrushedCopperTexture, MOMO_PALETTE } from './MomoMaterials';

interface MomoArmsProps {
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  explodeRef: React.MutableRefObject<number>;
}

interface SingleArmProps {
  side: 'left' | 'right';
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  explodeRef: React.MutableRefObject<number>;
  upperArmGeo: THREE.BufferGeometry;
  forearmGeo: THREE.BufferGeometry;
  copperBump: THREE.CanvasTexture;
}

/**
 * Adorable Baby-Buddy Companion Arms:
 * - Rounded, slightly wider shoulders blending smoothly into the upper pear torso (zero exposed dark mechanics)
 * - Short, softly curved pearl-white upper arm + short rounded forearm
 * - Subtle elbow & wrist articulation with small brushed-copper decorative rings only
 * - Slightly oversized cuddly paws (1.11x) at wrists
 */
const SingleMomoArm: React.FC<SingleArmProps> = ({
  side,
  animStateRef,
  explodeRef,
  upperArmGeo,
  forearmGeo,
  copperBump,
}) => {
  const shoulderMountRef = useRef<THREE.Group>(null);
  const shoulderPivotRef = useRef<THREE.Group>(null);
  const elbowPivotRef = useRef<THREE.Group>(null);
  const wristPivotRef = useRef<THREE.Group>(null);

  const mirror = side === 'right' ? 1 : -1;
  const initialPose =
    side === 'right' ? animStateRef.current.rightArm : animStateRef.current.leftArm;

  useFrame(() => {
    const st = animStateRef.current;
    const pose = side === 'right' ? st.rightArm : st.leftArm;
    const exp = explodeRef.current;
    const breathExpand = ((st.breathScale ?? 1) - 1) * 0.25;
    const lift = (st.chestLift ?? 0) * 0.55;

    if (shoulderMountRef.current) {
      shoulderMountRef.current.position.set(
        mirror * (0.284 + breathExpand + exp * 0.4),
        0.58 + lift,
        0.016
      );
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
      position={[mirror * 0.284, 0.58, 0.016]}
      name={`momo-arm-${side}`}
    >
      {/* Smooth Pearl-White Rounded Shoulder Fairing (Completely conceals internal mechanics) */}
      <mesh position={[-mirror * 0.022, 0.002, 0]} scale={[1.05, 1.02, 0.98]} castShadow receiveShadow>
        <sphereGeometry args={[0.076, 24, 18]} />
        <meshPhysicalMaterial
          color={MOMO_PALETTE.pearlWhite}
          roughness={0.22}
          metalness={0.03}
          clearcoat={0.7}
          clearcoatRoughness={0.18}
        />
      </mesh>

      {/* Small Decorative Brushed-Copper Shoulder Trim Ring */}
      <mesh
        position={[-mirror * 0.006, -0.002, 0]}
        rotation={[0, Math.PI / 2, mirror * 0.18]}
        castShadow
      >
        <torusGeometry args={[0.071, 0.0038, 12, 32]} />
        <meshStandardMaterial
          color={MOMO_PALETTE.warmCopper}
          roughness={0.24}
          metalness={0.88}
          bumpMap={copperBump}
          bumpScale={0.003}
        />
      </mesh>

      {/* 3-DOF Articulated Shoulder Pivot */}
      <group
        ref={shoulderPivotRef}
        rotation={[
          initialPose.shoulderPitch,
          mirror * (initialPose.shoulderYaw ?? 0),
          mirror * initialPose.shoulderRoll,
        ]}
      >
        {/* Smooth Pearl-White Shoulder Dome */}
        <mesh position={[0, -0.004, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.069, 24, 18]} />
          <meshPhysicalMaterial
            color={MOMO_PALETTE.pearlWhite}
            roughness={0.22}
            metalness={0.03}
            clearcoat={0.7}
            clearcoatRoughness={0.18}
          />
        </mesh>

        {/* Short Softly Curved Pearl-White Upper Arm */}
        <mesh
          geometry={upperArmGeo}
          position={[mirror * 0.003, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color={MOMO_PALETTE.pearlWhite}
            roughness={0.22}
            metalness={0.03}
            clearcoat={0.68}
            clearcoatRoughness={0.18}
          />
        </mesh>

        {/* Smooth Concealed Rounded Elbow Transition (2-DOF Flex + Roll) */}
        <group
          ref={elbowPivotRef}
          position={[0, -0.098, 0]}
          rotation={[initialPose.elbowFlex, 0, mirror * (initialPose.elbowRoll ?? 0)]}
        >
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.066, 24, 18]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.22}
              metalness={0.03}
              clearcoat={0.68}
              clearcoatRoughness={0.18}
            />
          </mesh>

          {/* Subtle Decorative Copper Elbow Seam Ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.066, 0.0035, 10, 28]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.25}
              metalness={0.88}
              bumpMap={copperBump}
              bumpScale={0.003}
            />
          </mesh>

          {/* Short Rounded Sleeve-Style Forearm */}
          <mesh geometry={forearmGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.22}
              metalness={0.03}
              clearcoat={0.68}
              clearcoatRoughness={0.18}
            />
          </mesh>

          {/* Smooth Pearl-White Sleeve Cuff + Small Decorative Copper Wrist Ring */}
          <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.058, 0.0075, 10, 26]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.23}
              metalness={0.03}
              clearcoat={0.65}
            />
          </mesh>
          <mesh position={[0, -0.083, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.057, 0.0038, 10, 28]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.24}
              metalness={0.88}
              bumpMap={copperBump}
              bumpScale={0.003}
            />
          </mesh>

          {/* Articulated 3-DOF Wrist + Slightly Oversized Cuddly Mitten Paw */}
          <group
            ref={wristPivotRef}
            position={[0, -0.084, 0]}
            rotation={[
              initialPose.wristPitch ?? 0,
              initialPose.wristRoll,
              mirror * (initialPose.wristTilt ?? 0),
            ]}
          >
            <group scale={1.11}>
              <MomoHands side={side} animStateRef={animStateRef} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

export const MomoArms: React.FC<MomoArmsProps> = ({ animStateRef, explodeRef }) => {
  const { upperArmGeo, forearmGeo, copperBump } = useMemo(() => {
    const upperPts = [
      new THREE.Vector2(0.0, -0.098),
      new THREE.Vector2(0.058, -0.092),
      new THREE.Vector2(0.066, -0.072),
      new THREE.Vector2(0.069, -0.048),
      new THREE.Vector2(0.069, -0.022),
      new THREE.Vector2(0.064, -0.004),
      new THREE.Vector2(0.0, 0.0),
    ];
    const upper = new THREE.LatheGeometry(upperPts, 28);
    upper.computeVertexNormals();

    const forePts = [
      new THREE.Vector2(0.0, -0.084),
      new THREE.Vector2(0.057, -0.08),
      new THREE.Vector2(0.066, -0.058),
      new THREE.Vector2(0.068, -0.032),
      new THREE.Vector2(0.065, -0.008),
      new THREE.Vector2(0.0, 0.0),
    ];
    const fore = new THREE.LatheGeometry(forePts, 28);
    fore.computeVertexNormals();

    return {
      upperArmGeo: upper,
      forearmGeo: fore,
      copperBump: createBrushedCopperTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      upperArmGeo.dispose();
      forearmGeo.dispose();
      copperBump.dispose();
    };
  }, [upperArmGeo, forearmGeo, copperBump]);

  return (
    <group name="momo-bilateral-arms">
      <SingleMomoArm
        side="left"
        animStateRef={animStateRef}
        explodeRef={explodeRef}
        upperArmGeo={upperArmGeo}
        forearmGeo={forearmGeo}
        copperBump={copperBump}
      />
      <SingleMomoArm
        side="right"
        animStateRef={animStateRef}
        explodeRef={explodeRef}
        upperArmGeo={upperArmGeo}
        forearmGeo={forearmGeo}
        copperBump={copperBump}
      />
    </group>
  );
};


import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MomoAnimationState } from '../types';
import { MomoFace } from './MomoFace';
import { createBrushedCopperTexture, MOMO_PALETTE } from './MomoMaterials';

interface MomoHeadProps {
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  elapsedRef: React.MutableRefObject<number>;
  explodeRef: React.MutableRefObject<number>;
  transparentShell: boolean;
  onHeadPat: () => void;
  onPatCheek?: () => void;
}

/**
 * Adorable Baby-Monkey Robotic Head for PocketBuddy AI – Momo:
 * - Oversized (~30% larger) rounded pearl-white cranium, wider than the compact seated torso
 * - Cute sculpted curved baby-monkey hair tuft on top of the head
 * - Large circular ears with soft warm-copper inner dishes & cyan halo accents
 * - Integrated rounded baby-monkey cheek/muzzle contour around a large glossy oval OLED face
 * - Discreet hidden forehead optical & MEMS sensor flush inside the smooth rounded forehead
 * - Interactive head-pet and cheek-pat click zones
 */
export const MomoHead: React.FC<MomoHeadProps> = ({
  animStateRef,
  elapsedRef,
  explodeRef,
  transparentShell,
  onHeadPat,
  onPatCheek,
}) => {
  const headPivotRef = useRef<THREE.Group>(null);
  const leftEarRef = useRef<THREE.Group>(null);
  const rightEarRef = useRef<THREE.Group>(null);
  const shellGroupRef = useRef<THREE.Group>(null);

  const copperBump = useMemo(() => createBrushedCopperTexture(), []);

  // Oversized warm brushed copper oval visor bezel matching MomoFace (Rx = 0.495, Ry = 0.342)
  const faceBezelGeo = useMemo(() => {
    const geo = new THREE.TorusGeometry(0.496, 0.036, 18, 56);
    geo.scale(1.03, 0.71, 0.8);
    return geo;
  }, []);

  // Playful curved baby-monkey hair tuft (2 organic swooping curls on top of head)
  const { mainTuftGeo, subTuftGeo } = useMemo(() => {
    const c1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.02, 0.095, 0.03),
      new THREE.Vector3(0.085, 0.145, 0.055),
      new THREE.Vector3(0.145, 0.115, 0.05),
    ]);
    const c2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0, -0.01),
      new THREE.Vector3(-0.045, 0.075, 0.015),
      new THREE.Vector3(-0.105, 0.095, 0.03),
    ]);
    return {
      mainTuftGeo: new THREE.TubeGeometry(c1, 20, 0.036, 14, false),
      subTuftGeo: new THREE.TubeGeometry(c2, 16, 0.025, 12, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      copperBump.dispose();
      faceBezelGeo.dispose();
      mainTuftGeo.dispose();
      subTuftGeo.dispose();
    };
  }, [copperBump, faceBezelGeo, mainTuftGeo, subTuftGeo]);

  useFrame(() => {
    const s = animStateRef.current;
    const exp = explodeRef.current;

    if (headPivotRef.current) {
      // Baby-monkey proportions: large head seated snugly above compact torso (Y = 1.24)
      headPivotRef.current.position.set(0, 1.24 + exp * 0.44, 0);
      headPivotRef.current.rotation.set(s.headPitch, s.headYaw, s.headRoll);
    }

    if (shellGroupRef.current) {
      shellGroupRef.current.position.set(0, 0, -exp * 0.22);
    }

    if (leftEarRef.current) {
      leftEarRef.current.position.set(-0.71 - exp * 0.28, 0.01, -0.02);
      leftEarRef.current.rotation.z = 0.07 + s.earWiggle;
    }
    if (rightEarRef.current) {
      rightEarRef.current.position.set(0.71 + exp * 0.28, 0.01, -0.02);
      rightEarRef.current.rotation.z = -0.07 - s.earWiggle;
    }
  });

  const shellOpacity = transparentShell ? 0.26 : 1;

  return (
    <group name="momo-head-assembly">
      {/* Compact Smooth Copper Neck Gimbal uniting Head & Compact Seated Body */}
      <group position={[0, 0.77, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.145, 0.17, 0.13, 28]} />
          <meshStandardMaterial
            color={MOMO_PALETTE.graphiteBody}
            roughness={0.44}
            metalness={0.42}
          />
        </mesh>
        <mesh position={[0, 0.036, 0]} castShadow>
          <cylinderGeometry args={[0.168, 0.168, 0.034, 28]} />
          <meshStandardMaterial
            color={MOMO_PALETTE.warmCopper}
            roughness={0.26}
            metalness={0.88}
            bumpMap={copperBump}
            bumpScale={0.004}
          />
        </mesh>
        <mesh position={[0, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.156, 0.009, 10, 36]} />
          <meshStandardMaterial
            color={MOMO_PALETTE.cyanLed}
            emissive={MOMO_PALETTE.cyanLed}
            emissiveIntensity={1.15}
          />
        </mesh>
      </group>

      {/* Oversized Movable Baby-Monkey Head */}
      <group
        ref={headPivotRef}
        position={[0, 1.24, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onHeadPat();
        }}
      >
        <group ref={shellGroupRef}>
          {/* Main oversized rounded pearl-white baby-monkey cranium (wider than torso!) */}
          <mesh position={[0, 0.015, -0.05]} scale={[1.13, 0.91, 0.90]} castShadow receiveShadow>
            <sphereGeometry args={[0.585, 44, 36]} />
            <meshPhysicalMaterial
              key={`head-shell-${transparentShell ? 't' : 'o'}`}
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.24}
              metalness={0.03}
              clearcoat={0.68}
              clearcoatRoughness={0.2}
              transparent={transparentShell}
              opacity={shellOpacity}
              depthWrite={!transparentShell}
            />
          </mesh>

          {/* Soft integrated rounded baby-monkey lower muzzle & chubby cheeks */}
          <mesh position={[0, -0.22, 0.08]} scale={[1.08, 0.56, 0.78]} castShadow receiveShadow>
            <sphereGeometry args={[0.5, 36, 26]} />
            <meshPhysicalMaterial
              key={`head-muzzle-${transparentShell ? 't' : 'o'}`}
              color={MOMO_PALETTE.pearlCream}
              roughness={0.3}
              metalness={0.03}
              clearcoat={0.42}
              transparent={transparentShell}
              opacity={shellOpacity}
              depthWrite={!transparentShell}
            />
          </mesh>

          {/* Interactive Cute Soft Chubby Cheek Pat Zones (Left & Right) */}
          {[-1, 1].map((side) => (
            <mesh
              key={`cheek-${side}`}
              position={[side * 0.45, -0.14, 0.34]}
              scale={[1.0, 0.85, 0.75]}
              onClick={(e) => {
                e.stopPropagation();
                onPatCheek?.();
              }}
            >
              <sphereGeometry args={[0.145, 24, 20]} />
              <meshPhysicalMaterial
                color={MOMO_PALETTE.pearlCream}
                roughness={0.32}
                metalness={0.02}
                clearcoat={0.35}
                transparent={transparentShell}
                opacity={shellOpacity}
                depthWrite={!transparentShell}
              />
            </mesh>
          ))}

          {/* Cute Sculpted Baby-Monkey Hair Tuft on Top of Head */}
          <group position={[-0.02, 0.525, 0.04]} name="momo-hair-tuft">
            <mesh geometry={mainTuftGeo} castShadow>
              <meshPhysicalMaterial
                color={MOMO_PALETTE.pearlWhite}
                roughness={0.24}
                clearcoat={0.65}
              />
            </mesh>
            <mesh position={[0.145, 0.115, 0.05]} castShadow>
              <sphereGeometry args={[0.037, 14, 14]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.warmCopper}
                roughness={0.26}
                metalness={0.86}
              />
            </mesh>
            <mesh geometry={subTuftGeo} castShadow>
              <meshStandardMaterial
                color={MOMO_PALETTE.warmCopper}
                roughness={0.26}
                metalness={0.88}
                bumpMap={copperBump}
                bumpScale={0.004}
              />
            </mesh>
            <mesh position={[-0.105, 0.095, 0.03]}>
              <sphereGeometry args={[0.025, 12, 12]} />
              <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.26} metalness={0.88} />
            </mesh>
          </group>

          {/* Warm Brushed Copper Oval Visor Bezel framing the oversized OLED Face */}
          <mesh geometry={faceBezelGeo} position={[0, -0.018, 0.502]} castShadow>
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.24}
              metalness={0.88}
              bumpMap={copperBump}
              bumpScale={0.004}
            />
          </mesh>

          {/* Glossy Obsidian Backing Shell cleanly seated behind the curved OLED dome */}
          <mesh position={[0, -0.018, 0.476]} scale={[1.02, 0.70, 0.08]} castShadow>
            <sphereGeometry args={[0.49, 36, 26]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.obsidianGlass}
              roughness={0.1}
              metalness={0.15}
              clearcoat={1.0}
              clearcoatRoughness={0.08}
            />
          </mesh>

          {/* Discreet Hidden Forehead Sensor Seamlessly Flush Inside Smooth Rounded Forehead */}
          <group position={[0, 0.412, 0.308]} rotation={[-0.48, 0, 0]} name="momo-forehead-sensors">
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.014, 0.082, 8, 16]} />
              <meshPhysicalMaterial
                color={MOMO_PALETTE.obsidianGlass}
                roughness={0.12}
                metalness={0.25}
                clearcoat={1.0}
              />
            </mesh>
            {/* Tiny concealed optical camera pupil */}
            <mesh position={[0, 0, 0.011]}>
              <sphereGeometry args={[0.01, 14, 14]} />
              <meshPhysicalMaterial
                color="#0f172a"
                roughness={0.05}
                clearcoat={1.0}
                emissive="#38bdf8"
                emissiveIntensity={0.35}
              />
            </mesh>
            {/* Micro violet presence LED dot */}
            <mesh position={[0.032, 0, 0.01]}>
              <sphereGeometry args={[0.005, 10, 10]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.violetLed}
                emissive={MOMO_PALETTE.violetLed}
                emissiveIntensity={1.2}
              />
            </mesh>
          </group>
        </group>

        {/* Live Animated Oversized Curved Glossy OLED Face Display */}
        <MomoFace animStateRef={animStateRef} elapsedRef={elapsedRef} />

        {/* Large Adorable Circular Baby-Monkey Ears (Left & Right) */}
        {[
          { side: -1, ref: leftEarRef, x: -0.71 },
          { side: 1, ref: rightEarRef, x: 0.71 },
        ].map(({ side, ref, x }) => (
          <group
            key={side}
            ref={ref}
            position={[x, 0.01, -0.02]}
            name={`momo-ear-${side < 0 ? 'left' : 'right'}`}
          >
            {/* Smooth recessed rear copper mounting stem connecting cleanly to skull */}
            <mesh
              position={[-side * 0.165, 0, -0.032]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[0.078, 0.092, 0.14, 24]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.warmCopper}
                roughness={0.26}
                metalness={0.88}
                bumpMap={copperBump}
                bumpScale={0.004}
              />
            </mesh>

            {/* Large circular pearl-white outer ear cushion */}
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.285, 0.295, 0.105, 40]} />
              <meshPhysicalMaterial
                color={MOMO_PALETTE.pearlWhite}
                roughness={0.24}
                metalness={0.03}
                clearcoat={0.62}
                clearcoatRoughness={0.2}
              />
            </mesh>

            {/* Soft rounded outer ear torus rim */}
            <mesh castShadow>
              <torusGeometry args={[0.282, 0.054, 18, 40]} />
              <meshPhysicalMaterial
                color={MOMO_PALETTE.pearlWhite}
                roughness={0.24}
                metalness={0.03}
                clearcoat={0.62}
              />
            </mesh>

            {/* Soft warm-copper inner baby-monkey ear dish */}
            <mesh position={[0, 0, 0.042]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.205, 0.18, 0.038, 36]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.warmCopper}
                roughness={0.26}
                metalness={0.84}
                bumpMap={copperBump}
                bumpScale={0.004}
              />
            </mesh>

            {/* Soft inner cream-peach acoustic ear cushion detail */}
            <mesh position={[0, -0.015, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.115, 0.105, 0.014, 28]} />
              <meshStandardMaterial color="#dfa382" roughness={0.45} metalness={0.28} />
            </mesh>

            {/* Glowing Cyan Accent Ear Halo Ring */}
            <mesh position={[0, 0, 0.06]}>
              <torusGeometry args={[0.212, 0.011, 12, 40]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.cyanLed}
                emissive={MOMO_PALETTE.cyanLed}
                emissiveIntensity={1.15}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

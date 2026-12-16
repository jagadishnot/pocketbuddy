import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MomoAnimationState } from '../types';
import { MOMO_PALETTE } from './MomoMaterials';

interface MomoLegsProps {
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  explodeRef: React.MutableRefObject<number>;
}

interface SingleLegProps {
  side: 'left' | 'right';
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  explodeRef: React.MutableRefObject<number>;
}

/**
 * Reference-Matched PocketBuddy AI Momo Legs & Feet (Hip Mount Y = 0.188 -> Sole Flush Y = 0.000):
 * - Two large, thick, bulb-shaped pearl-white upper thighs emerging directly from lower sides of torso
 * - Small central thigh gap with subtle torso belly overlap & clean curved hip crease seam
 * - Extremely short minimal lower leg collar (zero exposed mechanical knee joint)
 * - Large outward-angled rounded oval feet: pearl-white upper foot housing + glossy black rounded toe cap & sole
 */
const SingleMomoLeg: React.FC<SingleLegProps> = ({ side, animStateRef, explodeRef }) => {
  const hipMountRef = useRef<THREE.Group>(null);
  const hipPivotRef = useRef<THREE.Group>(null);
  const kneePivotRef = useRef<THREE.Group>(null);
  const anklePivotRef = useRef<THREE.Group>(null);

  const mirror = side === 'right' ? 1 : -1;
  const initialPose =
    side === 'right' ? animStateRef.current.rightLeg : animStateRef.current.leftLeg;

  // 1. Dominant broad, chubby bulb-shaped upper thigh emerging smoothly from lower torso sides
  const thighBulbGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.092),
      new THREE.Vector2(0.096, -0.088),
      new THREE.Vector2(0.112, -0.072),
      new THREE.Vector2(0.132, -0.044),
      new THREE.Vector2(0.144, -0.012),
      new THREE.Vector2(0.144, 0.018),
      new THREE.Vector2(0.128, 0.044),
      new THREE.Vector2(0.086, 0.064),
      new THREE.Vector2(0.0, 0.07),
    ];
    const geo = new THREE.LatheGeometry(pts, 36);
    geo.scale(1.03, 1.0, 1.08);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 2. Extremely short, thick seamless lower-leg collar (zero tall shin, zero pinch)
  const lowerCollarGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.028),
      new THREE.Vector2(0.104, -0.026),
      new THREE.Vector2(0.108, -0.008),
      new THREE.Vector2(0.108, 0.008),
      new THREE.Vector2(0.101, 0.022),
      new THREE.Vector2(0.0, 0.024),
    ];
    const geo = new THREE.LatheGeometry(pts, 32);
    geo.scale(1.02, 1.0, 1.12);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 3. Pearl-white upper foot housing dome (seamless integration above glossy black toe/sole)
  const whiteFootHousingGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.028),
      new THREE.Vector2(0.106, -0.028),
      new THREE.Vector2(0.108, -0.006),
      new THREE.Vector2(0.101, 0.016),
      new THREE.Vector2(0.082, 0.032),
      new THREE.Vector2(0.0, 0.038),
    ];
    const geo = new THREE.LatheGeometry(pts, 32);
    geo.scale(1.04, 1.0, 1.24);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 4. Glossy black lower foot sole + rounded perimeter pad (flush at local Y = -0.028 -> World Y = 0.000)
  const blackSoleBaseGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.028),
      new THREE.Vector2(0.1, -0.028),
      new THREE.Vector2(0.112, -0.018),
      new THREE.Vector2(0.114, 0.0),
      new THREE.Vector2(0.107, 0.016),
      new THREE.Vector2(0.088, 0.024),
      new THREE.Vector2(0.0, 0.026),
    ];
    const geo = new THREE.LatheGeometry(pts, 36);
    geo.scale(1.05, 1.0, 1.34);
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      thighBulbGeo.dispose();
      lowerCollarGeo.dispose();
      whiteFootHousingGeo.dispose();
      blackSoleBaseGeo.dispose();
    };
  }, [thighBulbGeo, lowerCollarGeo, whiteFootHousingGeo, blackSoleBaseGeo]);

  useFrame(() => {
    const leg = side === 'right' ? animStateRef.current.rightLeg : animStateRef.current.leftLeg;
    const exp = explodeRef.current;

    if (hipMountRef.current) {
      hipMountRef.current.position.set(
        mirror * (0.156 + exp * 0.16),
        0.188 - exp * 0.09,
        0.012
      );
    }
    if (hipPivotRef.current) {
      hipPivotRef.current.rotation.set(leg.hipPitch, 0, mirror * leg.hipRoll);
    }
    if (kneePivotRef.current) {
      kneePivotRef.current.rotation.set(leg.kneeFlex, 0, 0);
    }
    if (anklePivotRef.current) {
      anklePivotRef.current.rotation.set(
        leg.anklePitch,
        mirror * (0.22 + (leg.footYaw ?? 0)),
        mirror * (leg.ankleRoll ?? 0)
      );
    }
  });

  return (
    <group
      ref={hipMountRef}
      position={[mirror * 0.156, 0.188, 0.012]}
      name={`momo-leg-${side}`}
    >
      {/* Subtle Recessed Curved Hip Seam (Creates crisp reference shadow line without protruding) */}
      <mesh
        position={[-mirror * 0.01, 0.026, 0.002]}
        rotation={[0.06, 0, mirror * 0.34]}
        scale={[1.0, 0.72, 1.0]}
      >
        <sphereGeometry args={[0.122, 28, 20]} />
        <meshStandardMaterial
          color={MOMO_PALETTE.graphiteBody}
          roughness={0.68}
          metalness={0.08}
        />
      </mesh>

      {/* Hip Articulation Pivot */}
      <group
        ref={hipPivotRef}
        rotation={[initialPose.hipPitch, 0, mirror * initialPose.hipRoll]}
      >
        {/* Broad, Chubby Bulb-Shaped Pearl-White Upper Thigh */}
        <mesh
          geometry={thighBulbGeo}
          position={[mirror * 0.002, 0, 0.002]}
          rotation={[0, 0, mirror * 0.04]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color={MOMO_PALETTE.pearlWhite}
            roughness={0.22}
            metalness={0.03}
            clearcoat={0.7}
            clearcoatRoughness={0.18}
          />
        </mesh>

        {/* Concealed Smooth Knee Pivot (Zero exposed mechanical hardware) */}
        <group
          ref={kneePivotRef}
          position={[0, -0.072, 0]}
          rotation={[initialPose.kneeFlex, 0, 0]}
        >
          {/* Concealed Internal Soft Blend Cushion (keeps transitions gap-free when sitting/walking) */}
          <mesh position={[0, 0.002, 0.004]} scale={[1.03, 0.85, 1.08]}>
            <sphereGeometry args={[0.102, 24, 18]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.22}
              metalness={0.03}
              clearcoat={0.66}
            />
          </mesh>

          {/* Extremely Short, Thick Minimal Lower-Leg Collar */}
          <mesh geometry={lowerCollarGeo} position={[0, -0.004, 0.006]} castShadow receiveShadow>
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.22}
              metalness={0.03}
              clearcoat={0.68}
              clearcoatRoughness={0.18}
            />
          </mesh>

          {/* Ankle Pivot & Large Outward-Facing Rounded Oval Foot (Sole Flush at World Y = 0.000) */}
          <group
            ref={anklePivotRef}
            position={[0, -0.024, 0.006]}
            rotation={[
              initialPose.anklePitch,
              mirror * (0.22 + (initialPose.footYaw ?? 0)),
              mirror * (initialPose.ankleRoll ?? 0),
            ]}
          >
            {/* Pearl-White Upper Foot Housing (Seamless continuation of leg shell) */}
            <mesh
              geometry={whiteFootHousingGeo}
              position={[0, -0.022, 0.014]}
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

            {/* Glossy Black Rounded Front Toe Cap (Curving smoothly over front toe into sole) */}
            <mesh
              position={[0, -0.048, 0.068]}
              rotation={[0.16, 0, 0]}
              scale={[1.04, 0.68, 1.1]}
              castShadow
              receiveShadow
            >
              <sphereGeometry args={[0.098, 28, 22]} />
              <meshPhysicalMaterial
                color="#10141f"
                roughness={0.17}
                metalness={0.08}
                clearcoat={0.94}
                clearcoatRoughness={0.1}
              />
            </mesh>

            {/* Glossy Black Integrated Lower Foot & Sole Pad (Bottom flush at Local Y = -0.092 -> World Y = 0.000) */}
            <mesh
              geometry={blackSoleBaseGeo}
              position={[0, -0.064, 0.025]}
              castShadow
              receiveShadow
            >
              <meshPhysicalMaterial
                color="#121723"
                roughness={0.22}
                metalness={0.06}
                clearcoat={0.86}
                clearcoatRoughness={0.14}
              />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
};

export const MomoLegs: React.FC<MomoLegsProps> = ({ animStateRef, explodeRef }) => {
  return (
    <group name="momo-bilateral-legs">
      <SingleMomoLeg side="left" animStateRef={animStateRef} explodeRef={explodeRef} />
      <SingleMomoLeg side="right" animStateRef={animStateRef} explodeRef={explodeRef} />
    </group>
  );
};

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MomoAnimationState, MomoChargingMode } from '../types';
import { createBrushedCopperTexture, MOMO_PALETTE } from './MomoMaterials';

interface MomoBodyProps {
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  explodeRef: React.MutableRefObject<number>;
  transparentShell: boolean;
  sleepMode: boolean;
  chargingMode: MomoChargingMode;
  onSelectChest?: () => void;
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

function createHeartShape(scale: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.8 * scale);
  s.bezierCurveTo(
    -1.05 * scale,
    -0.1 * scale,
    -0.95 * scale,
    0.85 * scale,
    0,
    0.32 * scale
  );
  s.bezierCurveTo(
    0.95 * scale,
    0.85 * scale,
    1.05 * scale,
    -0.1 * scale,
    0,
    -0.8 * scale
  );
  return s;
}

/**
 * Adorable Baby-Buddy Pear-Shaped Companion Torso (Y = 0.112..0.695):
 * - Soft, chubby continuous pearl-white shell: narrower smooth upper chest/shoulders expanding into a fuller protruding belly
 * - Seamless overlap over the top of Momo's bulb thighs (zero mechanical waist gaps)
 * - Small metallic copper bezel with glowing heart emblem & subtle cyan status light
 * - Gentle breathing chest/belly expansion synced from MomoGestureEngine
 */
export const MomoBody: React.FC<MomoBodyProps> = ({
  animStateRef,
  explodeRef,
  transparentShell,
  sleepMode,
  chargingMode,
  onSelectChest,
}) => {
  const heartMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const cyanLedMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const rearPanelRef = useRef<THREE.Group>(null);
  const frontShellRef = useRef<THREE.Group>(null);

  const copperBump = useMemo(() => createBrushedCopperTexture(), []);

  // Soft pear-shaped baby-buddy torso: narrower upper shoulders/chest, fuller chubby rounded belly
  const torsoGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.112),
      new THREE.Vector2(0.128, 0.124),
      new THREE.Vector2(0.236, 0.158),
      new THREE.Vector2(0.314, 0.214),
      new THREE.Vector2(0.35, 0.284),
      new THREE.Vector2(0.354, 0.346),
      new THREE.Vector2(0.334, 0.42),
      new THREE.Vector2(0.292, 0.502),
      new THREE.Vector2(0.242, 0.58),
      new THREE.Vector2(0.198, 0.644),
      new THREE.Vector2(0.172, 0.688),
      new THREE.Vector2(0.0, 0.695),
    ];
    const geo = new THREE.LatheGeometry(pts, 48);
    geo.scale(1.0, 1.0, 0.88);

    // Sculpt a fuller, protruding soft baby-buddy belly while keeping rear smooth for the hatch
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (z > 0.01 && y > 0.16 && y < 0.55) {
        const u = (y - 0.16) / 0.39;
        const bellyWeight = Math.sin(Math.pow(u, 0.82) * Math.PI);
        const frontFactor = Math.min(1, z / 0.25);
        pos.setZ(i, z + 0.044 * bellyWeight * frontFactor);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Small elegant glowing heart emblem inside circular chest indicator
  const heartGeo = useMemo(() => {
    const shape = createHeartShape(0.023);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.004,
      bevelEnabled: true,
      bevelThickness: 0.0015,
      bevelSize: 0.0015,
      bevelSegments: 2,
      curveSegments: 16,
    });
    geo.center();
    return geo;
  }, []);

  // Compact flush rear removable service panel + matching rounded copper gasket
  const { rearCoverGeo, rearGasketGeo } = useMemo(() => {
    const shape = createRoundedRectShape(0.23, 0.21, 0.055);
    const cover = new THREE.ExtrudeGeometry(shape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 4,
      curveSegments: 16,
    });
    cover.center();

    const gasketShape = createRoundedRectShape(0.248, 0.228, 0.062);
    const gasket = new THREE.ExtrudeGeometry(gasketShape, {
      depth: 0.009,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 3,
      curveSegments: 16,
    });
    gasket.center();
    return { rearCoverGeo: cover, rearGasketGeo: gasket };
  }, []);

  useEffect(() => {
    return () => {
      copperBump.dispose();
      torsoGeo.dispose();
      heartGeo.dispose();
      rearCoverGeo.dispose();
      rearGasketGeo.dispose();
    };
  }, [copperBump, torsoGeo, heartGeo, rearCoverGeo, rearGasketGeo]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const exp = explodeRef.current;
    const st = animStateRef.current;
    const breath = st.breathScale ?? 1;
    const lift = st.chestLift ?? 0;

    if (frontShellRef.current) {
      frontShellRef.current.position.set(0, lift * 0.55, exp * 0.4);
      frontShellRef.current.scale.set(
        breath,
        1 + (breath - 1) * 0.45,
        1 + (breath - 1) * 1.15
      );
    }
    if (rearPanelRef.current) {
      rearPanelRef.current.position.set(0, 0.425 + lift * 0.55, -0.296 - exp * 0.54);
    }
    if (heartMatRef.current) {
      const baseIntensity = sleepMode ? 0.55 : chargingMode !== 'none' ? 1.45 : 1.18;
      heartMatRef.current.emissiveIntensity = baseIntensity + Math.sin(t * 2.6) * 0.18;
    }
    if (cyanLedMatRef.current) {
      const cyanBase = sleepMode ? 0.35 : st.isSpeaking ? 1.4 : 0.9;
      cyanLedMatRef.current.emissiveIntensity = cyanBase + Math.sin(t * 2.2) * 0.22;
    }
  });

  const shellOpacity = transparentShell ? 0.22 : 1;

  return (
    <group name="momo-body-assembly">
      {/* Main Continuous Pear-Shaped Baby-Buddy Pearl-White Enclosure */}
      <group
        ref={frontShellRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelectChest?.();
        }}
      >
        <mesh geometry={torsoGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            key={`torso-shell-${transparentShell ? 't' : 'o'}`}
            color={MOMO_PALETTE.pearlWhite}
            roughness={0.22}
            metalness={0.03}
            clearcoat={0.7}
            clearcoatRoughness={0.18}
            transparent={transparentShell}
            opacity={shellOpacity}
            depthWrite={!transparentShell}
          />
        </mesh>

        {/* Small Copper-Trimmed Chest Heart Indicator + Gentle Cyan Status Light */}
        <group
          position={[0, 0.496, 0.285]}
          rotation={[-0.24, 0, 0]}
          name="momo-chest-status-led"
        >
          {/* Smooth circular brushed-copper bezel */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.056, 0.061, 0.022, 36]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.24}
              metalness={0.88}
              bumpMap={copperBump}
              bumpScale={0.004}
            />
          </mesh>
          {/* Recessed dark glass lens */}
          <mesh position={[0, 0, 0.0095]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.044, 0.044, 0.007, 32]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.obsidianGlass}
              roughness={0.26}
              metalness={0.05}
              clearcoat={0.26}
              clearcoatRoughness={0.32}
            />
          </mesh>
          {/* Subtle glowing cyan status ring inside metallic bezel */}
          <mesh position={[0, 0, 0.013]}>
            <torusGeometry args={[0.0425, 0.0024, 10, 36]} />
            <meshStandardMaterial
              ref={cyanLedMatRef}
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={0.95}
              roughness={0.2}
            />
          </mesh>
          {/* Small glowing heart emblem */}
          <mesh geometry={heartGeo} position={[0, 0.001, 0.0145]}>
            <meshStandardMaterial
              ref={heartMatRef}
              color={chargingMode === 'wired' ? '#fde68a' : MOMO_PALETTE.heartGlow}
              emissive={
                chargingMode === 'wired'
                  ? '#fbbf24'
                  : chargingMode === 'wireless'
                    ? '#bae6fd'
                    : '#fff1e6'
              }
              emissiveIntensity={1.18}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* Flush Removable Rear Service Cover + Compact Recessed USB-C Port & Status LED */}
      <group
        ref={rearPanelRef}
        position={[0, 0.425, -0.296]}
        rotation={[0.17, 0, 0]}
        name="momo-rear-service-cover"
      >
        <mesh geometry={rearGasketGeo} position={[0, 0, 0.004]}>
          <meshStandardMaterial
            color={MOMO_PALETTE.warmCopper}
            roughness={0.26}
            metalness={0.86}
            transparent={transparentShell}
            opacity={transparentShell ? 0.38 : 1}
          />
        </mesh>

        <mesh geometry={rearCoverGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={MOMO_PALETTE.pearlCream}
            roughness={0.28}
            metalness={0.04}
            clearcoat={0.5}
            transparent={transparentShell}
            opacity={transparentShell ? 0.32 : 1}
          />
        </mesh>

        {[
          [-0.08, 0.074],
          [0.08, 0.074],
          [-0.08, -0.074],
          [0.08, -0.074],
        ].map(([fx, fy], idx) => (
          <mesh key={idx} position={[fx, fy, -0.011]}>
            <cylinderGeometry args={[0.0065, 0.0065, 0.004, 12]} />
            <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.25} metalness={0.9} />
          </mesh>
        ))}

        {/* Compact Recessed USB-C Charging Port */}
        <group position={[0, -0.148, -0.008]} name="momo-rear-usbc-port">
          <mesh>
            <boxGeometry args={[0.08, 0.032, 0.012]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.92} />
          </mesh>
          <mesh position={[0, 0, -0.005]}>
            <boxGeometry args={[0.058, 0.016, 0.005]} />
            <meshStandardMaterial color="#020617" roughness={0.9} />
          </mesh>
          <mesh position={[0.056, 0, -0.003]}>
            <sphereGeometry args={[0.008, 12, 12]} />
            <meshStandardMaterial
              color={
                chargingMode === 'wired'
                  ? '#f59e0b'
                  : chargingMode === 'wireless'
                    ? '#22d3ee'
                    : '#22c55e'
              }
              emissive={
                chargingMode === 'wired'
                  ? '#f59e0b'
                  : chargingMode === 'wireless'
                    ? '#22d3ee'
                    : '#22c55e'
              }
              emissiveIntensity={chargingMode !== 'none' ? 1.6 : 0.7}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};

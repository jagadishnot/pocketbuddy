import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MomoChargingMode } from '../types';
import { createBrushedCopperTexture, MOMO_PALETTE } from './MomoMaterials';

interface MomoBodyProps {
  explodeRef: React.MutableRefObject<number>;
  transparentShell: boolean;
  sleepMode: boolean;
  chargingMode: MomoChargingMode;
  onSelectChest?: () => void;
}

/**
 * Legless Compact Seated Baby-Monkey Body for PocketBuddy AI – Momo:
 * - Soft rounded pear-shaped torso seamlessly integrated into a stable rounded seated desk base (Y = 0..0.77)
 * - ZERO legs, knees, ankles, or feet — rests naturally like a seated baby monkey
 * - Warm pearl-white shell, soft cream belly panel, warm brushed copper collar & base ring
 * - Sculpted 3D glowing heart-shaped chest emblem + tiny decorative glowing shoulder lights
 * - Removable rear maintenance panel with recessed USB-C port & charging indicator LED
 */
export const MomoBody: React.FC<MomoBodyProps> = ({
  explodeRef,
  transparentShell,
  sleepMode,
  chargingMode,
  onSelectChest,
}) => {
  const heartMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const rearPanelRef = useRef<THREE.Group>(null);
  const frontShellRef = useRef<THREE.Group>(null);

  const copperBump = useMemo(() => createBrushedCopperTexture(), []);

  // Cute chubby legless pear-shaped seated baby-monkey body (Y = 0.02 .. 0.77, ~44% of total height)
  const torsoLatheGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.01, 0.025),
      new THREE.Vector2(0.35, 0.032),
      new THREE.Vector2(0.43, 0.11),
      new THREE.Vector2(0.46, 0.23),
      new THREE.Vector2(0.445, 0.37),
      new THREE.Vector2(0.405, 0.51),
      new THREE.Vector2(0.345, 0.63),
      new THREE.Vector2(0.265, 0.72),
      new THREE.Vector2(0.175, 0.765),
      new THREE.Vector2(0.01, 0.77),
    ];
    const geo = new THREE.LatheGeometry(pts, 48);
    geo.scale(1.0, 1.0, 0.94);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Sculpted 3D glowing heart emblem geometry for Momo's chest
  const heartGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.044);
    s.bezierCurveTo(0.056, -0.008, 0.068, 0.042, 0.032, 0.052);
    s.bezierCurveTo(0.012, 0.058, 0, 0.038, 0, 0.026);
    s.bezierCurveTo(0, 0.038, -0.012, 0.058, -0.032, 0.052);
    s.bezierCurveTo(-0.068, 0.042, -0.056, -0.008, 0, -0.044);

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 4,
      curveSegments: 24,
    });
    geo.center();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      copperBump.dispose();
      torsoLatheGeo.dispose();
      heartGeo.dispose();
    };
  }, [copperBump, torsoLatheGeo, heartGeo]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const exp = explodeRef.current;

    if (frontShellRef.current) {
      frontShellRef.current.position.set(0, 0, exp * 0.44);
    }
    if (rearPanelRef.current) {
      rearPanelRef.current.position.set(0, 0.39, -0.375 - exp * 0.6);
    }
    if (heartMatRef.current) {
      const baseIntensity = sleepMode ? 0.5 : chargingMode !== 'none' ? 1.55 : 1.2;
      heartMatRef.current.emissiveIntensity = baseIntensity + Math.sin(t * 3.1) * 0.25;
    }
  });

  const shellOpacity = transparentShell ? 0.22 : 1;

  return (
    <group name="momo-body-assembly">
      {/* Integrated Smooth Rounded Seated Base Cushion (flush at Y = 0, stable without legs) */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.37, 0.39, 0.04, 44]} />
        <meshStandardMaterial color={MOMO_PALETTE.softPad} roughness={0.82} metalness={0.06} />
      </mesh>
      {/* Warm Copper Seated Base Accent Trim */}
      <mesh position={[0, 0.046, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.388, 0.014, 14, 48]} />
        <meshStandardMaterial
          color={MOMO_PALETTE.warmCopper}
          roughness={0.26}
          metalness={0.88}
          bumpMap={copperBump}
          bumpScale={0.004}
        />
      </mesh>

      {/* Main Sculpted Rounded Pear-Shaped Seated Baby-Monkey Torso */}
      <group
        ref={frontShellRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelectChest?.();
        }}
      >
        <mesh geometry={torsoLatheGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            key={`torso-shell-${transparentShell ? 't' : 'o'}`}
            color={MOMO_PALETTE.pearlWhite}
            roughness={0.25}
            metalness={0.03}
            clearcoat={0.62}
            clearcoatRoughness={0.22}
            transparent={transparentShell}
            opacity={shellOpacity}
            depthWrite={!transparentShell}
          />
        </mesh>

        {/* Soft Warm-Cream Contoured Baby-Monkey Belly Panel */}
        <mesh position={[0, 0.30, 0.235]} scale={[0.88, 0.96, 0.54]} castShadow>
          <sphereGeometry args={[0.33, 36, 26]} />
          <meshPhysicalMaterial
            key={`belly-patch-${transparentShell ? 't' : 'o'}`}
            color={MOMO_PALETTE.pearlCream}
            roughness={0.34}
            metalness={0.03}
            clearcoat={0.35}
            transparent={transparentShell}
            opacity={shellOpacity}
            depthWrite={!transparentShell}
          />
        </mesh>

        {/* Warm Brushed Copper Rounded Collar Ring */}
        <mesh position={[0, 0.695, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.278, 0.022, 14, 44]} />
          <meshStandardMaterial
            color={MOMO_PALETTE.warmCopper}
            roughness={0.24}
            metalness={0.9}
            bumpMap={copperBump}
            bumpScale={0.004}
            transparent={transparentShell}
            opacity={transparentShell ? 0.5 : 1}
          />
        </mesh>

        {/* Tiny Decorative Glowing Shoulder Accent Lights (Left & Right) */}
        {[-1, 1].map((side) => (
          <group
            key={`shoulder-light-${side}`}
            position={[side * 0.285, 0.645, 0.145]}
            rotation={[0, side * 0.45, -side * 0.28]}
          >
            <mesh>
              <capsuleGeometry args={[0.015, 0.042, 6, 12]} />
              <meshStandardMaterial
                color={side < 0 ? MOMO_PALETTE.cyanLed : MOMO_PALETTE.violetLed}
                emissive={side < 0 ? MOMO_PALETTE.cyanLed : MOMO_PALETTE.violetLed}
                emissiveIntensity={sleepMode ? 0.35 : 1.25}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}

        {/* Small Glowing Heart-Shaped Chest Emblem */}
        <group position={[0, 0.51, 0.378]} rotation={[-0.26, 0, 0]} name="momo-chest-heart-emblem">
          {/* Smooth circular brushed copper medallion bezel */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.102, 0.108, 0.02, 36]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.24}
              metalness={0.88}
              bumpMap={copperBump}
              bumpScale={0.004}
            />
          </mesh>
          {/* Glossy obsidian inner recess */}
          <mesh position={[0, 0, 0.009]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.086, 0.086, 0.01, 32]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.obsidianGlass}
              roughness={0.08}
              clearcoat={1.0}
            />
          </mesh>
          {/* Glowing Sculpted 3D Heart Core */}
          <mesh geometry={heartGeo} position={[0, -0.004, 0.018]}>
            <meshStandardMaterial
              ref={heartMatRef}
              color={chargingMode === 'wired' ? '#fbbf24' : '#38bdf8'}
              emissive={chargingMode === 'wired' ? '#f59e0b' : '#22d3ee'}
              emissiveIntensity={1.25}
              roughness={0.18}
            />
          </mesh>
          {/* Subtle violet halo ring inside emblem */}
          <mesh position={[0, 0, 0.015]}>
            <torusGeometry args={[0.072, 0.005, 10, 32]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.violetLed}
              emissive={MOMO_PALETTE.violetLed}
              emissiveIntensity={sleepMode ? 0.3 : 0.95}
            />
          </mesh>
        </group>

        {/* Subtle Acoustic Speaker Micro-Vents on Lower Belly */}
        <group position={[0, 0.21, 0.415]} rotation={[0.14, 0, 0]} name="momo-speaker-grille">
          {[-0.07, -0.035, 0, 0.035, 0.07].map((sx, idx) => (
            <mesh key={idx} position={[sx, 0, 0]}>
              <capsuleGeometry args={[0.006, 0.034, 4, 8]} />
              <meshStandardMaterial color={MOMO_PALETTE.graphiteBody} roughness={0.7} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Removable Rear Maintenance Panel + Recessed USB-C Port & Status LED */}
      <group ref={rearPanelRef} position={[0, 0.39, -0.375]} name="momo-rear-maintenance-panel">
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.38, 0.042]} />
          <meshPhysicalMaterial
            color={MOMO_PALETTE.graphiteBody}
            roughness={0.44}
            metalness={0.26}
            clearcoat={0.25}
            transparent={transparentShell}
            opacity={transparentShell ? 0.32 : 1}
          />
        </mesh>
        <mesh position={[0, 0, -0.008]}>
          <boxGeometry args={[0.405, 0.405, 0.028]} />
          <meshStandardMaterial
            color={MOMO_PALETTE.warmCopper}
            roughness={0.26}
            metalness={0.86}
            transparent={transparentShell}
            opacity={transparentShell ? 0.38 : 1}
          />
        </mesh>
        {[-0.09, -0.045, 0, 0.045, 0.09].map((vx, idx) => (
          <mesh key={idx} position={[vx, 0.095, -0.022]}>
            <boxGeometry args={[0.02, 0.08, 0.008]} />
            <meshStandardMaterial color="#090d16" roughness={0.85} />
          </mesh>
        ))}
        {/* Recessed Rear USB-C Port (world Y ≈ 0.27, Z ≈ -0.398) */}
        <group position={[0, -0.12, -0.022]} name="momo-rear-usbc-port">
          <mesh>
            <boxGeometry args={[0.105, 0.042, 0.016]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.92} />
          </mesh>
          <mesh position={[0, 0, -0.007]}>
            <boxGeometry args={[0.078, 0.022, 0.006]} />
            <meshStandardMaterial color="#020617" roughness={0.9} />
          </mesh>
          <mesh position={[0.078, 0, -0.005]}>
            <sphereGeometry args={[0.012, 12, 12]} />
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

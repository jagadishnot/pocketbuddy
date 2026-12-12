import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getChargingExplodedOffset } from '../../engine/ChargingSystemEngine';
import {
  getExplodedOffset,
  type ComponentRenderStyle,
} from '../../engine/explodedLayout';
import type { ComponentId } from '../../types/robot';
import {
  CUTAWAY_CLIP_PLANE,
  createHollowFrameGeometry,
  createRoundedBoxGeometry,
} from '../geometryUtils';

interface RobotBodyProps {
  explodeCurrentRef: React.MutableRefObject<number>;
  chargingExplodeRef?: React.MutableRefObject<number>;
  getStyle: (id: ComponentId) => ComponentRenderStyle;
  onSelect: (id: ComponentId) => void;
}

/**
 * Torso Structural & Enclosure Assemblies:
 * - Layer 1: Removable Matte White Front Body Shell (front-shell)
 * - Layer 15: Internal CNC Structural Chassis, Ribs, Brass M2.5 Standoffs & Weighted Base (internal-chassis)
 * - Layer 16: Removable Dark Graphite Rear Cover with Cooling Louvers, Speaker Grille, USB-C, Power Switch, Reset & Screws (rear-cover)
 */
export const RobotBody: React.FC<RobotBodyProps> = ({
  explodeCurrentRef,
  chargingExplodeRef,
  getStyle,
  onSelect,
}) => {
  const frontShellRef = useRef<THREE.Group>(null);
  const internalChassisRef = useRef<THREE.Group>(null);
  const rearCoverRef = useRef<THREE.Group>(null);

  const frontShellGeo = useMemo(
    () => createRoundedBoxGeometry(0.96, 0.78, 0.28, 0.18, 0.036, 0.036, 4),
    []
  );
  const rearShellGeo = useMemo(
    () => createRoundedBoxGeometry(0.96, 0.78, 0.26, 0.18, 0.036, 0.036, 4),
    []
  );
  const chassisRingGeo = useMemo(
    () => createHollowFrameGeometry(0.86, 0.72, 0.72, 0.58, 0.34, 0.14, 0.08, 0.014),
    []
  );
  const baseFootGeo = useMemo(
    () => createRoundedBoxGeometry(0.84, 0.075, 0.70, 0.18, 0.016, 0.016, 3),
    []
  );

  useEffect(() => {
    return () => {
      frontShellGeo.dispose();
      rearShellGeo.dispose();
      chassisRingGeo.dispose();
      baseFootGeo.dispose();
    };
  }, [frontShellGeo, rearShellGeo, chassisRingGeo, baseFootGeo]);

  useFrame(() => {
    const exp = explodeCurrentRef.current;
    const chgExp = chargingExplodeRef ? chargingExplodeRef.current : 0;

    if (frontShellRef.current) {
      const [ox, oy, oz] = getExplodedOffset('front-shell', exp);
      const [cx, cy, cz] = getChargingExplodedOffset('chg-robot-shell', chgExp);
      frontShellRef.current.position.set(ox + cx, 0.45 + oy + cy, 0.24 + oz + cz);
    }

    if (internalChassisRef.current) {
      const [ox, oy, oz] = getExplodedOffset('internal-chassis', exp);
      internalChassisRef.current.position.set(ox, oy, oz);
    }

    if (rearCoverRef.current) {
      const [ox, oy, oz] = getExplodedOffset('rear-cover', exp);
      rearCoverRef.current.position.set(ox, 0.45 + oy, -0.25 + oz - chgExp * 0.55);
    }
  });

  const frontStyle = getStyle('front-shell');
  const chassisStyle = getStyle('internal-chassis');
  const rearStyle = getStyle('rear-cover');

  const frontClipPlanes = frontStyle.useCutawayClip ? [CUTAWAY_CLIP_PLANE] : [];
  const rearClipPlanes = rearStyle.useCutawayClip ? [CUTAWAY_CLIP_PLANE] : [];

  return (
    <group name="robot-body-assembly">
      {/* LAYER 1: Removable Outer Front Body Shell */}
      <group
        ref={frontShellRef}
        position={[0, 0.45, 0.24]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect('front-shell');
        }}
      >
        {frontStyle.visible && (
          <group>
            {/* Primary matte-white sculpted ABS front shell */}
            <mesh geometry={frontShellGeo} castShadow receiveShadow>
              <meshPhysicalMaterial
                key={`front-shell-${frontStyle.transparent ? 't' : 'o'}-${frontStyle.useCutawayClip ? 'c' : 'n'}`}
                color="#f1f5f9"
                roughness={0.44}
                metalness={0.04}
                clearcoat={0.28}
                clearcoatRoughness={0.36}
                emissive={frontStyle.highlighted ? '#0ea5e9' : '#000000'}
                emissiveIntensity={frontStyle.highlighted ? 0.25 : 0}
                transparent={frontStyle.transparent}
                opacity={frontStyle.opacity}
                depthWrite={!frontStyle.transparent}
                clippingPlanes={frontClipPlanes}
                clipShadows
                side={frontStyle.useCutawayClip ? THREE.DoubleSide : THREE.FrontSide}
              />
            </mesh>

            {/* Dark graphite chest accent plate */}
            <mesh position={[0, 0.08, 0.132]} castShadow>
              <boxGeometry args={[0.56, 0.24, 0.025]} />
              <meshStandardMaterial
                color="#1e293b"
                roughness={0.46}
                metalness={0.28}
                transparent={frontStyle.transparent}
                opacity={frontStyle.opacity}
                clippingPlanes={frontClipPlanes}
              />
            </mesh>

            {/* Subtle illuminated cyan status light bar (static engineering accent) */}
            <mesh position={[0, 0.145, 0.146]}>
              <boxGeometry args={[0.26, 0.018, 0.008]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#38bdf8"
                emissiveIntensity={0.9}
                roughness={0.2}
                transparent={frontStyle.transparent}
                opacity={frontStyle.opacity}
                clippingPlanes={frontClipPlanes}
              />
            </mesh>

            {/* Recessed optical window bezel for VL53L1X ToF sensor */}
            <mesh position={[0.14, 0.04, 0.145]}>
              <boxGeometry args={[0.12, 0.055, 0.012]} />
              <meshStandardMaterial
                color="#020617"
                roughness={0.18}
                metalness={0.3}
                transparent={frontStyle.transparent}
                opacity={frontStyle.opacity}
                clippingPlanes={frontClipPlanes}
              />
            </mesh>

            {/* Front lower ventilation louvers */}
            {[-0.16, -0.08, 0, 0.08, 0.16].map((xPos, idx) => (
              <mesh key={idx} position={[xPos, -0.22, 0.138]}>
                <boxGeometry args={[0.036, 0.012, 0.012]} />
                <meshStandardMaterial
                  color="#334155"
                  roughness={0.65}
                  transparent={frontStyle.transparent}
                  opacity={frontStyle.opacity}
                  clippingPlanes={frontClipPlanes}
                />
              </mesh>
            ))}

            {/* 4x M2.5 perimeter seam fastener bosses */}
            {[
              [-0.36, 0.28],
              [0.36, 0.28],
              [-0.36, -0.28],
              [0.36, -0.28],
            ].map(([sx, sy], idx) => (
              <mesh key={idx} position={[sx, sy, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.018, 0.018, 0.025, 12]} />
                <meshStandardMaterial
                  color="#94a3b8"
                  roughness={0.3}
                  metalness={0.85}
                  transparent={frontStyle.transparent}
                  opacity={frontStyle.opacity}
                  clippingPlanes={frontClipPlanes}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* LAYER 15: Internal Structural Chassis, Ribs, Brass Standoffs & Base Foot */}
      <group
        ref={internalChassisRef}
        position={[0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect('internal-chassis');
        }}
      >
        {chassisStyle.visible && (
          <group>
            {/* Weighted non-slip dark rubberized pedestal base (grounded at Y = 0) */}
            <mesh geometry={baseFootGeo} position={[0, 0.038, 0]} castShadow receiveShadow>
              <meshStandardMaterial
                color="#111827"
                roughness={0.78}
                metalness={0.12}
                emissive={chassisStyle.highlighted ? '#0ea5e9' : '#000000'}
                emissiveIntensity={chassisStyle.highlighted ? 0.3 : 0}
                transparent={chassisStyle.transparent}
                opacity={chassisStyle.opacity}
              />
            </mesh>

            {/* Machined aluminum base accent trim ring */}
            <mesh position={[0, 0.078, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.82, 0.016, 0.68]} />
              <meshStandardMaterial
                color="#94a3b8"
                roughness={0.28}
                metalness={0.86}
                transparent={chassisStyle.transparent}
                opacity={chassisStyle.opacity}
              />
            </mesh>

            {/* Core hollow structural aluminum perimeter frame */}
            <mesh
              geometry={chassisRingGeo}
              position={[0, 0.45, 0]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                color="#475569"
                roughness={0.36}
                metalness={0.76}
                emissive={chassisStyle.highlighted ? '#0ea5e9' : '#000000'}
                emissiveIntensity={chassisStyle.highlighted ? 0.3 : 0}
                transparent={chassisStyle.transparent}
                opacity={chassisStyle.opacity}
              />
            </mesh>

            {/* Horizontal internal structural deck separating Battery/Power bay from Compute bay */}
            <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.74, 0.018, 0.44]} />
              <meshStandardMaterial
                color="#334155"
                roughness={0.42}
                metalness={0.68}
                transparent={chassisStyle.transparent}
                opacity={chassisStyle.opacity}
              />
            </mesh>

            {/* Bilateral CNC Aluminum Shoulder Load-Bearing Bulkhead Plates */}
            {[-0.445, 0.445].map((xPos, idx) => (
              <group key={idx} position={[xPos, 0.62, 0]}>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[0.042, 0.24, 0.32]} />
                  <meshStandardMaterial
                    color="#cbd5e1"
                    roughness={0.26}
                    metalness={0.88}
                    transparent={chassisStyle.transparent}
                    opacity={chassisStyle.opacity}
                  />
                </mesh>
                {/* Shoulder axle bearing boss */}
                <mesh
                  position={[xPos > 0 ? 0.025 : -0.025, 0.04, 0]}
                  rotation={[0, 0, Math.PI / 2]}
                >
                  <cylinderGeometry args={[0.068, 0.072, 0.036, 20]} />
                  <meshStandardMaterial
                    color="#64748b"
                    roughness={0.32}
                    metalness={0.85}
                    transparent={chassisStyle.transparent}
                    opacity={chassisStyle.opacity}
                  />
                </mesh>
              </group>
            ))}

            {/* 8x Brass Hex M2.5 PCB Mounting Standoff Pillars */}
            {[
              [-0.30, 0.72, 0.04],
              [0.30, 0.72, 0.04],
              [-0.30, 0.39, 0.04],
              [0.30, 0.39, 0.04],
              [-0.28, 0.70, -0.08],
              [0.28, 0.70, -0.08],
              [-0.28, 0.40, -0.08],
              [0.28, 0.40, -0.08],
            ].map(([bx, by, bz], idx) => (
              <mesh key={idx} position={[bx, by, bz]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 0.09, 6]} />
                <meshStandardMaterial
                  color="#d4a74a"
                  roughness={0.28}
                  metalness={0.92}
                  transparent={chassisStyle.transparent}
                  opacity={chassisStyle.opacity}
                />
              </mesh>
            ))}

            {/* Internal vertical cable routing channels */}
            {[-0.33, 0.33].map((xPos, idx) => (
              <mesh key={idx} position={[xPos, 0.48, 0.06]}>
                <boxGeometry args={[0.028, 0.48, 0.045]} />
                <meshStandardMaterial
                  color="#1e293b"
                  roughness={0.62}
                  metalness={0.22}
                  transparent={chassisStyle.transparent}
                  opacity={chassisStyle.opacity}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* LAYER 16: Removable Rear Dark Graphite Service Cover & I/O Panel */}
      <group
        ref={rearCoverRef}
        position={[0, 0.45, -0.25]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect('rear-cover');
        }}
      >
        {rearStyle.visible && (
          <group>
            {/* Dark graphite matte ABS rear body cover */}
            <mesh geometry={rearShellGeo} castShadow receiveShadow>
              <meshPhysicalMaterial
                key={`rear-shell-${rearStyle.transparent ? 't' : 'o'}-${rearStyle.useCutawayClip ? 'c' : 'n'}`}
                color="#1e293b"
                roughness={0.52}
                metalness={0.14}
                clearcoat={0.18}
                clearcoatRoughness={0.45}
                emissive={rearStyle.highlighted ? '#0ea5e9' : '#000000'}
                emissiveIntensity={rearStyle.highlighted ? 0.3 : 0}
                transparent={rearStyle.transparent}
                opacity={rearStyle.opacity}
                depthWrite={!rearStyle.transparent}
                clippingPlanes={rearClipPlanes}
                clipShadows
                side={rearStyle.useCutawayClip ? THREE.DoubleSide : THREE.FrontSide}
              />
            </mesh>

            {/* Upper convective cooling vents aligned to Raspberry Pi heatsink */}
            {[-0.18, -0.10, -0.02, 0.06, 0.14, 0.22].map((xPos, idx) => (
              <mesh key={idx} position={[xPos, 0.18, -0.132]}>
                <boxGeometry args={[0.042, 0.11, 0.012]} />
                <meshStandardMaterial
                  color="#020617"
                  roughness={0.85}
                  transparent={rearStyle.transparent}
                  opacity={rearStyle.opacity}
                  clippingPlanes={rearClipPlanes}
                />
              </mesh>
            ))}

            {/* Rear acoustic speaker perforation grid */}
            {[-0.25, -0.20, -0.15].map((xPos, xi) =>
              [-0.14, -0.09, -0.04].map((yPos, yi) => (
                <mesh
                  key={`${xi}-${yi}`}
                  position={[xPos, yPos, -0.132]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <cylinderGeometry args={[0.011, 0.011, 0.01, 10]} />
                  <meshStandardMaterial
                    color="#020617"
                    roughness={0.9}
                    transparent={rearStyle.transparent}
                    opacity={rearStyle.opacity}
                    clippingPlanes={rearClipPlanes}
                  />
                </mesh>
              ))
            )}

            {/* Recessed Rear I/O Service Bay: USB-C Charging Port, Slide Power Switch, Reset Pinhole & Charge LEDs */}
            <group position={[0.08, -0.22, -0.128]}>
              {/* Dark recessed anodized I/O bezel */}
              <mesh>
                <boxGeometry args={[0.42, 0.11, 0.02]} />
                <meshStandardMaterial
                  color="#0f172a"
                  roughness={0.4}
                  metalness={0.5}
                  transparent={rearStyle.transparent}
                  opacity={rearStyle.opacity}
                  clippingPlanes={rearClipPlanes}
                />
              </mesh>

              {/* USB-C Charging Port Shield */}
              <mesh position={[-0.11, 0, -0.008]}>
                <boxGeometry args={[0.095, 0.038, 0.014]} />
                <meshStandardMaterial
                  color="#cbd5e1"
                  roughness={0.24}
                  metalness={0.92}
                  transparent={rearStyle.transparent}
                  opacity={rearStyle.opacity}
                  clippingPlanes={rearClipPlanes}
                />
              </mesh>
              <mesh position={[-0.11, 0, -0.015]}>
                <boxGeometry args={[0.075, 0.022, 0.006]} />
                <meshStandardMaterial color="#020617" roughness={0.9} />
              </mesh>

              {/* Mechanical Slide Power Switch */}
              <mesh position={[0.03, 0, -0.01]}>
                <boxGeometry args={[0.072, 0.036, 0.014]} />
                <meshStandardMaterial color="#334155" roughness={0.5} />
              </mesh>
              <mesh position={[0.045, 0, -0.02]}>
                <boxGeometry args={[0.028, 0.032, 0.018]} />
                <meshStandardMaterial color="#ef4444" roughness={0.35} />
              </mesh>

              {/* Recessed Reset Tactile Button */}
              <mesh position={[0.12, 0, -0.01]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.016, 0.016, 0.014, 12]} />
                <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
              </mesh>

              {/* Static Charge / Power Status LED Indicators */}
              <mesh position={[0.17, 0.016, -0.012]}>
                <sphereGeometry args={[0.009, 10, 10]} />
                <meshStandardMaterial
                  color="#22c55e"
                  emissive="#22c55e"
                  emissiveIntensity={1.1}
                />
              </mesh>
              <mesh position={[0.17, -0.016, -0.012]}>
                <sphereGeometry args={[0.009, 10, 10]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#38bdf8"
                  emissiveIntensity={1.1}
                />
              </mesh>
            </group>

            {/* 4x Recessed M2.5 Stainless Rear Cover Screws */}
            {[
              [-0.36, 0.28],
              [0.36, 0.28],
              [-0.36, -0.28],
              [0.36, -0.28],
            ].map(([sx, sy], idx) => (
              <mesh key={idx} position={[sx, sy, -0.132]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.012, 12]} />
                <meshStandardMaterial
                  color="#cbd5e1"
                  roughness={0.22}
                  metalness={0.92}
                  transparent={rearStyle.transparent}
                  opacity={rearStyle.opacity}
                  clippingPlanes={rearClipPlanes}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>
    </group>
  );
};

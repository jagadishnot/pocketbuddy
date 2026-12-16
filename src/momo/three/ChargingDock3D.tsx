import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MomoChargingMode } from '../types';
import { createBrushedCopperTexture, MOMO_PALETTE } from './MomoMaterials';

interface ChargingDock3DProps {
  chargingMode: MomoChargingMode;
  showDockAlways?: boolean;
  batteryPercent: number;
}

/**
 * Dual Charging 3D Engineering Module for PocketBuddy AI – Momo:
 * 1. Sleek Compact Wireless Inductive Charging Cradle:
 *    - Low-profile pearl-white rounded charging puck (top surface Y = 0.088)
 *    - Warm brushed copper perimeter trim & translucent obsidian top revealing copper Qi Tx coil
 *    - Glowing cyan/emerald LED charging halo & upward inductive flux rings when active
 * 2. Wired USB-C Charging Assembly:
 *    - Aluminum USB-C male plug aligned cleanly into Momo's compact rear USB-C port ([0, 0.44, -0.262])
 *    - Smooth braided power cable curving onto the studio plinth into a compact 5V power adapter
 */
export const ChargingDock3D: React.FC<ChargingDock3DProps> = ({
  chargingMode,
  showDockAlways = false,
  batteryPercent,
}) => {
  const ledRingMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const fluxRing1Ref = useRef<THREE.Mesh>(null);
  const fluxRing2Ref = useRef<THREE.Mesh>(null);
  const cablePulseRef = useRef<THREE.Mesh>(null);

  const copperBump = useMemo(() => createBrushedCopperTexture(), []);

  // Wired USB-C cable path from Momo's rear USB-C port ([0, 0.278, -0.308]) smoothly to 5V adapter on floor
  const usbCableCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.278, -0.36),
        new THREE.Vector3(-0.04, 0.23, -0.50),
        new THREE.Vector3(-0.16, 0.12, -0.72),
        new THREE.Vector3(-0.34, 0.032, -0.90),
        new THREE.Vector3(-0.54, 0.032, -1.04),
      ]),
    []
  );

  const usbCableGeo = useMemo(
    () => new THREE.TubeGeometry(usbCableCurve, 36, 0.015, 12, false),
    [usbCableCurve]
  );

  // Rear power cord exiting the wireless charging cradle
  const dockCordGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.03, -0.45),
      new THREE.Vector3(0.08, 0.024, -0.72),
      new THREE.Vector3(0.3, 0.02, -0.98),
      new THREE.Vector3(0.58, 0.02, -1.12),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.013, 10, false);
  }, []);

  useEffect(() => {
    return () => {
      copperBump.dispose();
      usbCableGeo.dispose();
      dockCordGeo.dispose();
    };
  }, [copperBump, usbCableGeo, dockCordGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (ledRingMatRef.current) {
      if (chargingMode === 'wireless') {
        const pulse = 1.05 + Math.sin(t * 2.4) * 0.45;
        ledRingMatRef.current.emissiveIntensity = pulse;
        ledRingMatRef.current.emissive.set(
          batteryPercent >= 99 ? '#34d399' : MOMO_PALETTE.cyanLed
        );
      } else {
        ledRingMatRef.current.emissiveIntensity = 0.25;
        ledRingMatRef.current.emissive.set(MOMO_PALETTE.violetLed);
      }
    }

    if (chargingMode === 'wireless') {
      if (fluxRing1Ref.current) {
        const p1 = (t * 0.55) % 1;
        fluxRing1Ref.current.position.y = 0.092 + p1 * 0.12;
        const s1 = 0.72 + p1 * 0.28;
        fluxRing1Ref.current.scale.set(s1, s1, 1);
      }
      if (fluxRing2Ref.current) {
        const p2 = (t * 0.55 + 0.5) % 1;
        fluxRing2Ref.current.position.y = 0.092 + p2 * 0.12;
        const s2 = 0.72 + p2 * 0.28;
        fluxRing2Ref.current.scale.set(s2, s2, 1);
      }
    }

    if (chargingMode === 'wired' && cablePulseRef.current) {
      const u = 1 - ((t * 0.65) % 1);
      const pt = usbCableCurve.getPoint(u);
      cablePulseRef.current.position.copy(pt);
    }
  });

  const showWirelessDock = chargingMode === 'wireless' || showDockAlways;
  const dockPosition: [number, number, number] =
    chargingMode === 'wireless' ? [0, 0, 0] : [1.18, 0, -0.16];

  return (
    <group name="momo-dual-charging-system">
      {/* 1. COMPACT CONSUMER WIRELESS CHARGING CRADLE */}
      {showWirelessDock && (
        <group name="momo-compact-charging-dock" position={dockPosition}>
          {/* Anti-slip matte charcoal elastomer base ring flush at Y = 0 */}
          <mesh position={[0, 0.01, 0]} receiveShadow>
            <cylinderGeometry args={[0.47, 0.49, 0.02, 48]} />
            <meshStandardMaterial color={MOMO_PALETTE.softPad} roughness={0.85} metalness={0.05} />
          </mesh>

          {/* Main sculpted pearl-white circular cradle body */}
          <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.44, 0.475, 0.068, 48]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.22}
              metalness={0.04}
              clearcoat={0.75}
              clearcoatRoughness={0.18}
            />
          </mesh>

          {/* Warm brushed copper bevel trim around cradle perimeter */}
          <mesh position={[0, 0.082, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.438, 0.012, 16, 56]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.24}
              metalness={0.88}
              bumpMap={copperBump}
              bumpScale={0.004}
            />
          </mesh>

          {/* Glowing cyan / emerald LED charging ring */}
          <mesh position={[0, 0.086, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.395, 0.009, 14, 56]} />
            <meshStandardMaterial
              ref={ledRingMatRef}
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={1.2}
              roughness={0.2}
            />
          </mesh>

          {/* Recessed ferrite + visible multi-turn copper Qi transmitter coil */}
          <mesh position={[0, 0.082, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.006, 36]} />
            <meshStandardMaterial color="#121622" roughness={0.6} metalness={0.3} />
          </mesh>
          {[0.1, 0.14, 0.18, 0.22, 0.255].map((r, idx) => (
            <mesh key={idx} position={[0, 0.085, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r, 0.011, 10, 42]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.warmCopper}
                roughness={0.22}
                metalness={0.92}
                emissive={chargingMode === 'wireless' ? '#d97706' : '#000000'}
                emissiveIntensity={chargingMode === 'wireless' ? 0.25 : 0}
              />
            </mesh>
          ))}

          {/* Translucent glossy obsidian top charging glass lens (Y = 0.088) */}
          <mesh position={[0, 0.088, 0]} receiveShadow>
            <cylinderGeometry args={[0.385, 0.385, 0.006, 44]} />
            <meshPhysicalMaterial
              color="#0b101b"
              roughness={0.08}
              metalness={0.12}
              transparent
              opacity={0.46}
              clearcoat={1}
              clearcoatRoughness={0.06}
            />
          </mesh>

          {/* Minimalist front alignment status dot */}
          <mesh position={[0, 0.09, 0.34]}>
            <cylinderGeometry args={[0.018, 0.018, 0.005, 16]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={chargingMode === 'wireless' ? 1.4 : 0.4}
            />
          </mesh>

          {/* Animated Inductive Flux Rings when docked */}
          {chargingMode === 'wireless' && (
            <>
              <mesh ref={fluxRing1Ref} position={[0, 0.105, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.28, 0.005, 10, 42]} />
                <meshStandardMaterial
                  color={MOMO_PALETTE.cyanLed}
                  emissive={MOMO_PALETTE.cyanLed}
                  emissiveIntensity={1.6}
                  transparent
                  opacity={0.62}
                />
              </mesh>
              <mesh ref={fluxRing2Ref} position={[0, 0.145, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.28, 0.005, 10, 42]} />
                <meshStandardMaterial
                  color={MOMO_PALETTE.violetLed}
                  emissive={MOMO_PALETTE.violetLed}
                  emissiveIntensity={1.3}
                  transparent
                  opacity={0.48}
                />
              </mesh>
            </>
          )}

          {/* Rear Dock Power Inlet & Braided Cord */}
          <mesh position={[0, 0.032, -0.45]}>
            <boxGeometry args={[0.078, 0.038, 0.056]} />
            <meshStandardMaterial color="#1f2937" roughness={0.45} metalness={0.4} />
          </mesh>
          <mesh geometry={dockCordGeo}>
            <meshStandardMaterial color="#1e2433" roughness={0.65} metalness={0.15} />
          </mesh>
        </group>
      )}

      {/* 2. WIRED USB-C CHARGING CABLE & 5V ADAPTER */}
      {chargingMode === 'wired' && (
        <group name="momo-wired-usbc-assembly">
          {/* Metallic USB-C male plug tip inserted cleanly into rear panel port */}
          <mesh position={[0, 0.278, -0.308]}>
            <boxGeometry args={[0.066, 0.024, 0.042]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.9} />
          </mesh>
          {/* Sculpted pearl-white & copper USB-C connector housing */}
          <mesh position={[0, 0.278, -0.345]} castShadow>
            <boxGeometry args={[0.082, 0.04, 0.064]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.25}
              metalness={0.05}
              clearcoat={0.6}
            />
          </mesh>
          {/* Copper collar & LED dot on plug */}
          <mesh position={[0, 0.278, -0.38]}>
            <boxGeometry args={[0.048, 0.03, 0.02]} />
            <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.28} metalness={0.86} />
          </mesh>
          <mesh position={[0, 0.3, -0.345]}>
            <sphereGeometry args={[0.008, 10, 10]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={1.8}
            />
          </mesh>

          {/* Braided USB-C Power Cable */}
          <mesh geometry={usbCableGeo} castShadow>
            <meshStandardMaterial color="#1e2433" roughness={0.62} metalness={0.15} />
          </mesh>

          {/* Traveling cyan current pulse bead along cable */}
          <mesh ref={cablePulseRef} position={[-0.16, 0.16, -0.74]}>
            <sphereGeometry args={[0.02, 14, 14]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={2.0}
            />
          </mesh>

          {/* Compact 5V/2A USB-C Power Adapter Block resting flush on floor (Y = 0) */}
          <group position={[-0.64, 0.085, -1.06]} rotation={[0, 0.42, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.22, 0.17, 0.15]} />
              <meshPhysicalMaterial
                color={MOMO_PALETTE.pearlWhite}
                roughness={0.25}
                metalness={0.05}
                clearcoat={0.65}
              />
            </mesh>
            <mesh position={[0, 0, 0.078]}>
              <boxGeometry args={[0.18, 0.12, 0.01]} />
              <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.28} metalness={0.85} />
            </mesh>
            <mesh position={[0.055, 0.048, 0.086]}>
              <sphereGeometry args={[0.01, 10, 10]} />
              <meshStandardMaterial
                color="#34d399"
                emissive="#34d399"
                emissiveIntensity={1.6}
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};

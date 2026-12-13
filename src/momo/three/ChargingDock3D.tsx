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
 * 1. Cute Monkey-Shaped Wireless Inductive Charging Dock:
 *    - Sculpted pearl-white circular charging pad with twin large circular monkey-ear alignment lobes
 *    - Warm brushed copper accents & translucent obsidian top revealing the multi-turn copper Qi coil
 *    - Glowing cyan/violet LED charging ring & subtle upward inductive flux rings when active
 * 2. Wired USB-C Charging Assembly:
 *    - Aluminum USB-C male plug aligned cleanly into Momo's rear maintenance panel USB-C port ([0, 0.31, -0.43])
 *    - Smooth braided power cable curving onto the studio plinth into a warm-copper & white 5V power block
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

  // Wired USB-C cable path from Momo's rear USB-C port ([0, 0.31, -0.48]) smoothly to 5V adapter on floor
  const usbCableCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.27, -0.468),
        new THREE.Vector3(-0.04, 0.25, -0.66),
        new THREE.Vector3(-0.18, 0.13, -0.82),
        new THREE.Vector3(-0.36, 0.032, -0.95),
        new THREE.Vector3(-0.56, 0.032, -1.06),
      ]),
    []
  );

  const usbCableGeo = useMemo(
    () => new THREE.TubeGeometry(usbCableCurve, 36, 0.017, 12, false),
    [usbCableCurve]
  );

  // Rear power cord exiting the wireless charging dock
  const dockCordGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.038, -0.61),
      new THREE.Vector3(0.08, 0.028, -0.88),
      new THREE.Vector3(0.32, 0.022, -1.12),
      new THREE.Vector3(0.62, 0.022, -1.24),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.015, 10, false);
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

    // Animated inductive energy transfer rings when wireless charging
    if (chargingMode === 'wireless') {
      if (fluxRing1Ref.current) {
        const p1 = (t * 0.55) % 1;
        fluxRing1Ref.current.position.y = 0.115 + p1 * 0.14;
        const s1 = 0.72 + p1 * 0.28;
        fluxRing1Ref.current.scale.set(s1, s1, 1);
      }
      if (fluxRing2Ref.current) {
        const p2 = (t * 0.55 + 0.5) % 1;
        fluxRing2Ref.current.position.y = 0.115 + p2 * 0.14;
        const s2 = 0.72 + p2 * 0.28;
        fluxRing2Ref.current.scale.set(s2, s2, 1);
      }
    }

    // Animated energy pulse bead traveling along wired USB-C cable into Momo's rear port
    if (chargingMode === 'wired' && cablePulseRef.current) {
      const u = 1 - ((t * 0.65) % 1); // flows from adapter (u=1) into robot port (u=0)
      const pt = usbCableCurve.getPoint(u);
      cablePulseRef.current.position.copy(pt);
    }
  });

  const showWirelessDock = chargingMode === 'wireless' || showDockAlways;
  const dockPosition: [number, number, number] =
    chargingMode === 'wireless' ? [0, 0, 0] : [1.38, 0, -0.22];

  return (
    <group name="momo-dual-charging-system">
      {/* 1. CUTE MONKEY-SHAPED WIRELESS CHARGING DOCK */}
      {showWirelessDock && (
        <group name="momo-monkey-charging-dock" position={dockPosition}>
          {/* Anti-slip matte charcoal rubber base ring flush at Y = 0 */}
          <mesh position={[0, 0.012, 0]} receiveShadow>
            <cylinderGeometry args={[0.65, 0.67, 0.024, 48]} />
            <meshStandardMaterial color={MOMO_PALETTE.softPad} roughness={0.85} metalness={0.05} />
          </mesh>

          {/* Main sculpted pearl-white circular dock body */}
          <mesh position={[0, 0.064, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.61, 0.655, 0.088, 48]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.22}
              metalness={0.04}
              clearcoat={0.75}
              clearcoatRoughness={0.18}
            />
          </mesh>

          {/* Warm brushed copper bevel trim around dock perimeter */}
          <mesh position={[0, 0.104, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.605, 0.016, 16, 56]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.26}
              metalness={0.88}
              bumpMap={copperBump}
              bumpScale={0.004}
            />
          </mesh>

          {/* Glowing cyan / emerald LED charging ring */}
          <mesh position={[0, 0.109, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.545, 0.012, 14, 56]} />
            <meshStandardMaterial
              ref={ledRingMatRef}
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={1.2}
              roughness={0.2}
            />
          </mesh>

          {/* Signature Cute Twin Circular Monkey-Ear Alignment Lobes */}
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.54, 0.055, -0.34]}>
              {/* Outer pearl-white circular ear lobe */}
              <mesh castShadow receiveShadow>
                <cylinderGeometry args={[0.23, 0.25, 0.095, 32]} />
                <meshPhysicalMaterial
                  color={MOMO_PALETTE.pearlWhite}
                  roughness={0.22}
                  metalness={0.04}
                  clearcoat={0.72}
                />
              </mesh>
              {/* Warm brushed copper inner ear dish */}
              <mesh position={[0, 0.046, 0]}>
                <cylinderGeometry args={[0.165, 0.175, 0.012, 28]} />
                <meshStandardMaterial
                  color={MOMO_PALETTE.warmCopper}
                  roughness={0.28}
                  metalness={0.86}
                  bumpMap={copperBump}
                  bumpScale={0.004}
                />
              </mesh>
              {/* Glowing LED accent ring inside each monkey ear lobe */}
              <mesh position={[0, 0.054, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.175, 0.007, 10, 28]} />
                <meshStandardMaterial
                  color={MOMO_PALETTE.cyanLed}
                  emissive={MOMO_PALETTE.cyanLed}
                  emissiveIntensity={chargingMode === 'wireless' ? 1.15 : 0.35}
                />
              </mesh>
            </group>
          ))}

          {/* Recessed ferrite + visible multi-turn copper Qi transmitter coil */}
          <mesh position={[0, 0.104, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.008, 36]} />
            <meshStandardMaterial color="#121622" roughness={0.6} metalness={0.3} />
          </mesh>
          {[0.14, 0.185, 0.23, 0.275, 0.32].map((r, idx) => (
            <mesh key={idx} position={[0, 0.109, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r, 0.014, 10, 42]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.warmCopper}
                roughness={0.22}
                metalness={0.92}
                emissive={chargingMode === 'wireless' ? '#d97706' : '#000000'}
                emissiveIntensity={chargingMode === 'wireless' ? 0.25 : 0}
              />
            </mesh>
          ))}

          {/* Translucent glossy obsidian top charging glass lens */}
          <mesh position={[0, 0.112, 0]} receiveShadow>
            <cylinderGeometry args={[0.53, 0.53, 0.008, 44]} />
            <meshPhysicalMaterial
              color="#0b101b"
              roughness={0.08}
              metalness={0.12}
              transparent
              opacity={0.44}
              clearcoat={1}
              clearcoatRoughness={0.06}
            />
          </mesh>

          {/* Subtle cute monkey-paw alignment mark on front rim */}
          <mesh position={[0, 0.114, 0.45]}>
            <cylinderGeometry args={[0.025, 0.025, 0.006, 16]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={chargingMode === 'wireless' ? 1.4 : 0.4}
            />
          </mesh>

          {/* Animated Inductive Flux Rings when docked */}
          {chargingMode === 'wireless' && (
            <>
              <mesh ref={fluxRing1Ref} position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.38, 0.006, 10, 42]} />
                <meshStandardMaterial
                  color={MOMO_PALETTE.cyanLed}
                  emissive={MOMO_PALETTE.cyanLed}
                  emissiveIntensity={1.6}
                  transparent
                  opacity={0.62}
                />
              </mesh>
              <mesh ref={fluxRing2Ref} position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.38, 0.006, 10, 42]} />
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
          <mesh position={[0, 0.042, -0.61]}>
            <boxGeometry args={[0.09, 0.045, 0.07]} />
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
          <mesh position={[0, 0.27, -0.415]}>
            <boxGeometry args={[0.072, 0.026, 0.045]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.9} />
          </mesh>
          {/* Sculpted pearl-white & copper USB-C connector housing */}
          <mesh position={[0, 0.27, -0.458]} castShadow>
            <boxGeometry args={[0.09, 0.044, 0.072]} />
            <meshPhysicalMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.25}
              metalness={0.05}
              clearcoat={0.6}
            />
          </mesh>
          {/* Copper collar & LED dot on plug */}
          <mesh position={[0, 0.27, -0.498]}>
            <boxGeometry args={[0.054, 0.034, 0.024]} />
            <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.28} metalness={0.86} />
          </mesh>
          <mesh position={[0, 0.294, -0.458]}>
            <sphereGeometry args={[0.009, 10, 10]} />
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
          <mesh ref={cablePulseRef} position={[-0.18, 0.14, -0.84]}>
            <sphereGeometry args={[0.024, 14, 14]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={2.0}
            />
          </mesh>

          {/* Compact 5V/2A USB-C Power Adapter Block resting flush on floor (Y = 0) */}
          <group position={[-0.66, 0.095, -1.08]} rotation={[0, 0.42, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.24, 0.19, 0.17]} />
              <meshPhysicalMaterial
                color={MOMO_PALETTE.pearlWhite}
                roughness={0.25}
                metalness={0.05}
                clearcoat={0.65}
              />
            </mesh>
            <mesh position={[0, 0, 0.088]}>
              <boxGeometry args={[0.2, 0.14, 0.012]} />
              <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.28} metalness={0.85} />
            </mesh>
            <mesh position={[0.06, 0.055, 0.096]}>
              <sphereGeometry args={[0.011, 10, 10]} />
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

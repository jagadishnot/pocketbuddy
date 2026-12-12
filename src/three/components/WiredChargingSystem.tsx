import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getChargingExplodedOffset } from '../../engine/ChargingSystemEngine';
import type { ChargingComponentId, ChargingState, ChargingViewMode } from '../../types/robot';
import { getPcbTexture } from '../proceduralTextures';

interface WiredChargingSystemProps {
  chargingMode: ChargingViewMode;
  chargingState: ChargingState;
  chargingExplodeRef: React.MutableRefObject<number>;
  selectedChargingId: ChargingComponentId | null;
  showInternalDetails: boolean;
  onSelectChargingComponent: (id: ChargingComponentId) => void;
}

/**
 * Robot-Side Wired USB-C Charging System + Detachable Animated Male USB-C Cable & Power Adapter:
 * - chg-battery-cover: Removable lower battery bay service hatch & Kapton barrier
 * - chg-wired-pcb: USB-C input & single-cell charger/power-path controller PCB + status LED
 * - chg-usbc-port: Rear reinforced stainless USB-C female receptacle & bracket
 * - chg-usbc-cable: Animated male USB-C plug + braided power cable + 5V/2A adapter
 */
export const WiredChargingSystem: React.FC<WiredChargingSystemProps> = ({
  chargingMode,
  chargingState,
  chargingExplodeRef,
  selectedChargingId,
  showInternalDetails,
  onSelectChargingComponent,
}) => {
  const batteryCoverRef = useRef<THREE.Group>(null);
  const wiredPcbRef = useRef<THREE.Group>(null);
  const usbcPortRef = useRef<THREE.Group>(null);
  const cableGroupRef = useRef<THREE.Group>(null);
  const plugProgressRef = useRef(0);

  const pcbTex = useMemo(() => getPcbTexture('blue-carrier'), []);

  // Curved braided USB-C cable from male plug back down to the external power adapter
  const cableGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.09),
      new THREE.Vector3(0, -0.01, -0.24),
      new THREE.Vector3(0, -0.09, -0.44),
      new THREE.Vector3(0, -0.165, -0.64),
      new THREE.Vector3(0, -0.17, -0.76),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.019, 10, false);
  }, []);

  useEffect(() => {
    return () => {
      cableGeo.dispose();
    };
  }, [cableGeo]);

  const showCable =
    chargingMode === 'wired' ||
    chargingMode === 'power-flow' ||
    chargingMode === 'exploded-charging';

  const isCableInserted =
    chargingMode === 'wired' &&
    chargingState !== 'disconnected';

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.08);
    const exp = chargingExplodeRef.current;

    if (batteryCoverRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-battery-cover', exp);
      batteryCoverRef.current.position.set(ox, 0.112 + oy, 0.05 + oz);
    }

    if (wiredPcbRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-wired-pcb', exp);
      wiredPcbRef.current.position.set(-0.03 + ox, 0.225 + oy, -0.255 + oz);
    }

    if (usbcPortRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-usbc-port', exp);
      usbcPortRef.current.position.set(-0.03 + ox, 0.23 + oy, -0.375 + oz);
    }

    // Smoothly slide male USB-C plug into the robot's rear receptacle when connected
    const targetPlug = isCableInserted && exp < 0.15 ? 1 : 0;
    plugProgressRef.current = THREE.MathUtils.damp(plugProgressRef.current, targetPlug, 7.5, dt);

    if (cableGroupRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-usbc-cable', exp);
      const slideZ = THREE.MathUtils.lerp(-0.68, -0.408, plugProgressRef.current);
      cableGroupRef.current.position.set(-0.03 + ox, 0.23 + oy, slideZ + oz);
    }
  });

  const ledColor =
    chargingState === 'error'
      ? '#ef4444'
      : chargingState === 'fully-charged'
        ? '#22c55e'
        : chargingState === 'charging'
          ? '#f59e0b'
          : chargingState === 'connected'
            ? '#38bdf8'
            : '#334155';

  const ledEmissiveIntensity =
    chargingState === 'disconnected' ? 0.05 : 1.5;

  const isSelected = (id: ChargingComponentId) => selectedChargingId === id;

  return (
    <group name="wired-charging-system">
      {/* Layer 2 (Charging): Battery Compartment Cover & Kapton Thermal Barrier */}
      {showInternalDetails && (
        <group
          ref={batteryCoverRef}
          position={[0, 0.112, 0.05]}
          name="chg-battery-cover"
          onClick={(e) => {
            e.stopPropagation();
            onSelectChargingComponent('chg-battery-cover');
          }}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.58, 0.016, 0.38]} />
            <meshStandardMaterial
              color="#334155"
              roughness={0.55}
              metalness={0.28}
              emissive={isSelected('chg-battery-cover') ? '#38bdf8' : '#000000'}
              emissiveIntensity={isSelected('chg-battery-cover') ? 0.45 : 0}
            />
          </mesh>
          {/* Amber Kapton insulation strip */}
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.50, 0.004, 0.32]} />
            <meshStandardMaterial color="#d97706" roughness={0.32} metalness={0.2} />
          </mesh>
        </group>
      )}

      {/* Layer 5 (Charging): Internal USB-C Input & Single-Cell Charger Controller PCB */}
      {showInternalDetails && (
        <group
          ref={wiredPcbRef}
          position={[-0.03, 0.225, -0.255]}
          name="chg-wired-pcb"
          onClick={(e) => {
            e.stopPropagation();
            onSelectChargingComponent('chg-wired-pcb');
          }}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.26, 0.022, 0.18]} />
            <meshStandardMaterial
              map={pcbTex}
              color="#ffffff"
              roughness={0.42}
              metalness={0.22}
              emissive={isSelected('chg-wired-pcb') ? '#38bdf8' : '#000000'}
              emissiveIntensity={isSelected('chg-wired-pcb') ? 0.45 : 0}
            />
          </mesh>
          {/* Single-Cell Charger / Power-Path Controller IC (QFN-24 conceptual reference) */}
          <mesh position={[0, 0.018, 0.01]} castShadow>
            <boxGeometry args={[0.075, 0.016, 0.075]} />
            <meshStandardMaterial color="#0f172a" roughness={0.38} metalness={0.45} />
          </mesh>
          {/* Input Current-Limit Shunt + Inductor */}
          <mesh position={[-0.075, 0.02, -0.02]}>
            <boxGeometry args={[0.048, 0.024, 0.048]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.62} />
          </mesh>
          {/* CC1/CC2 5.1kΩ Pull-Down Resistors & ESD Clamp */}
          {[-0.04, 0.04].map((rx, idx) => (
            <mesh key={idx} position={[rx, 0.014, -0.06]}>
              <boxGeometry args={[0.022, 0.008, 0.014]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
            </mesh>
          ))}
          {/* Illuminated Charging Status SMD LED */}
          <mesh position={[0.085, 0.018, -0.055]}>
            <boxGeometry args={[0.026, 0.014, 0.02]} />
            <meshStandardMaterial
              color={ledColor}
              emissive={ledColor}
              emissiveIntensity={ledEmissiveIntensity}
            />
          </mesh>
        </group>
      )}

      {/* Layer 6 (Charging): Robot USB-C Female Port & CNC Mounting Bracket */}
      <group
        ref={usbcPortRef}
        position={[-0.03, 0.23, -0.375]}
        name="chg-usbc-port"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-usbc-port');
        }}
      >
        {/* Reinforced Stainless Steel USB-C Female Shell */}
        <mesh castShadow>
          <boxGeometry args={[0.098, 0.04, 0.068]} />
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.22}
            metalness={0.92}
            emissive={isSelected('chg-usbc-port') ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected('chg-usbc-port') ? 0.5 : 0}
          />
        </mesh>
        {/* Recessed Inner Connector Tongue */}
        <mesh position={[0, 0, -0.028]}>
          <boxGeometry args={[0.072, 0.012, 0.028]} />
          <meshStandardMaterial color="#020617" roughness={0.65} />
        </mesh>
        {/* CNC Mounting Collar Bracket */}
        <mesh position={[0, 0, 0.024]}>
          <boxGeometry args={[0.14, 0.068, 0.016]} />
          <meshStandardMaterial color="#64748b" roughness={0.32} metalness={0.82} />
        </mesh>
        {/* External Charge Status LED beside Port */}
        <mesh position={[0.082, 0, -0.02]}>
          <sphereGeometry args={[0.011, 10, 10]} />
          <meshStandardMaterial
            color={ledColor}
            emissive={ledColor}
            emissiveIntensity={ledEmissiveIntensity}
          />
        </mesh>
      </group>

      {/* External USB-C Male Charging Cable & 5V/2A Wall Adapter */}
      {showCable && (
        <group
          ref={cableGroupRef}
          position={[-0.03, 0.23, -0.68]}
          name="chg-usbc-cable"
          onClick={(e) => {
            e.stopPropagation();
            onSelectChargingComponent('chg-usbc-cable');
          }}
        >
          {/* Metallic USB-C Male Plug Tongue */}
          <mesh position={[0, 0, 0.032]} castShadow>
            <boxGeometry args={[0.076, 0.024, 0.056]} />
            <meshStandardMaterial
              color="#e2e8f0"
              roughness={0.2}
              metalness={0.94}
              emissive={isSelected('chg-usbc-cable') ? '#38bdf8' : '#000000'}
              emissiveIntensity={isSelected('chg-usbc-cable') ? 0.45 : 0}
            />
          </mesh>
          {/* Matte-Graphite Overmolded Ergonomic Plug Housing */}
          <mesh position={[0, 0, -0.035]} castShadow>
            <boxGeometry args={[0.105, 0.052, 0.095]} />
            <meshStandardMaterial
              color="#1e293b"
              roughness={0.48}
              metalness={0.18}
              emissive={isSelected('chg-usbc-cable') ? '#0ea5e9' : '#000000'}
              emissiveIntensity={isSelected('chg-usbc-cable') ? 0.35 : 0}
            />
          </mesh>
          {/* Cyan Accent Collar Ring on Plug */}
          <mesh position={[0, 0, 0.008]}>
            <boxGeometry args={[0.108, 0.054, 0.01]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={isCableInserted ? 0.95 : 0.25}
              roughness={0.3}
            />
          </mesh>
          {/* Flexible Strain Relief Boot */}
          <mesh position={[0, 0, -0.095]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.03, 0.048, 12]} />
            <meshStandardMaterial color="#334155" roughness={0.72} />
          </mesh>
          {/* Braided Curved USB-C Power Cable */}
          <mesh geometry={cableGeo} castShadow>
            <meshStandardMaterial color="#0f172a" roughness={0.78} metalness={0.12} />
          </mesh>
          {/* Compact 5V/2A USB-C Power Adapter Block grounded on workbench */}
          <group position={[0, -0.17, -0.86]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.24, 0.12, 0.22]} />
              <meshPhysicalMaterial
                color="#e2e8f0"
                roughness={0.38}
                metalness={0.05}
                clearcoat={0.25}
              />
            </mesh>
            <mesh position={[0, 0.045, 0.08]}>
              <boxGeometry args={[0.06, 0.01, 0.012]} />
              <meshStandardMaterial
                color={ledColor}
                emissive={ledColor}
                emissiveIntensity={isCableInserted ? 1.2 : 0.3}
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};

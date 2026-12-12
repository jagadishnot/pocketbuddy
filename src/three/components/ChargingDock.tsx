import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getChargingExplodedOffset } from '../../engine/ChargingSystemEngine';
import type { ChargingComponentId, ChargingState } from '../../types/robot';
import { createRoundedBoxGeometry } from '../geometryUtils';
import { getPcbTexture } from '../proceduralTextures';

interface ChargingDockProps {
  visible: boolean;
  dockPositionX: number;
  chargingState: ChargingState;
  isWirelessTransferActive: boolean;
  transparentShell: boolean;
  chargingExplodeRef: React.MutableRefObject<number>;
  selectedChargingId: ChargingComponentId | null;
  onSelectChargingComponent: (id: ChargingComponentId) => void;
}

/**
 * Dedicated Premium Futuristic Wireless Charging Dock for PocketBuddy AI.
 * Independently selectable across 7 physical engineering sub-assemblies:
 * - chg-dock-shell: Matte-white & dark-graphite base enclosure, non-slip pad, cyan LED halo
 * - chg-dock-alignment: Sculpted alignment guides, subtle backrest stop & 4x alignment magnets
 * - chg-dock-tx-coil: Qi A11-class multi-turn copper Litz-wire transmitter coil
 * - chg-dock-ferrite: Sintered Mn-Zn ferrite backing shield
 * - chg-dock-tx-pcb: Qi transmitter PCB, MOSFET full-bridge & 5V power regulation
 * - chg-dock-usbc: Rear recessed dock USB-C female power port
 * - chg-dock-cable: Braided dock power cable routed through rear cable management channel + adapter
 */
export const ChargingDock: React.FC<ChargingDockProps> = ({
  visible,
  dockPositionX,
  chargingState,
  isWirelessTransferActive,
  transparentShell,
  chargingExplodeRef,
  selectedChargingId,
  onSelectChargingComponent,
}) => {
  const dockShellRef = useRef<THREE.Group>(null);
  const alignmentRef = useRef<THREE.Group>(null);
  const txCoilRef = useRef<THREE.Group>(null);
  const txFerriteRef = useRef<THREE.Group>(null);
  const txPcbRef = useRef<THREE.Group>(null);
  const dockUsbcRef = useRef<THREE.Group>(null);
  const dockCableRef = useRef<THREE.Group>(null);
  const haloMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const transferRingsRef = useRef<THREE.Group>(null);

  const pcbTex = useMemo(() => getPcbTexture('green-pi'), []);
  const txCoilRadii = useMemo(() => [0.095, 0.12, 0.145, 0.17, 0.195, 0.22, 0.242], []);

  const outerShellGeo = useMemo(
    () => createRoundedBoxGeometry(1.16, 0.115, 1.02, 0.22, 0.022, 0.022, 4),
    []
  );
  const nonSlipBaseGeo = useMemo(
    () => createRoundedBoxGeometry(1.08, 0.022, 0.94, 0.2, 0.008, 0.008, 3),
    []
  );
  const backrestGeo = useMemo(
    () => createRoundedBoxGeometry(0.84, 0.26, 0.09, 0.14, 0.018, 0.018, 3),
    []
  );
  const dockCableGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.055, -0.56),
      new THREE.Vector3(0, 0.042, -0.74),
      new THREE.Vector3(0, 0.032, -0.94),
      new THREE.Vector3(0, 0.05, -1.08),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.019, 10, false);
  }, []);

  useEffect(() => {
    return () => {
      outerShellGeo.dispose();
      nonSlipBaseGeo.dispose();
      backrestGeo.dispose();
      dockCableGeo.dispose();
    };
  }, [outerShellGeo, nonSlipBaseGeo, backrestGeo, dockCableGeo]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const exp = chargingExplodeRef.current;

    if (dockShellRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-dock-shell', exp);
      dockShellRef.current.position.set(ox, oy, oz);
    }
    if (alignmentRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-dock-alignment', exp);
      alignmentRef.current.position.set(ox, oy, oz);
    }
    if (txCoilRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-dock-tx-coil', exp);
      txCoilRef.current.position.set(ox, 0.106 + oy, oz);
    }
    if (txFerriteRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-dock-ferrite', exp);
      txFerriteRef.current.position.set(ox, 0.088 + oy, oz);
    }
    if (txPcbRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-dock-tx-pcb', exp);
      txPcbRef.current.position.set(ox, 0.052 + oy, oz);
    }
    if (dockUsbcRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-dock-usbc', exp);
      dockUsbcRef.current.position.set(ox, 0.055 + oy, -0.495 + oz);
    }
    if (dockCableRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-dock-cable', exp);
      dockCableRef.current.position.set(ox, oy, oz);
    }

    // Softly illuminate the cyan halo LED ring during wireless charging
    if (haloMatRef.current) {
      if (chargingState === 'error') {
        haloMatRef.current.color.set('#ef4444');
        haloMatRef.current.emissive.set('#ef4444');
        haloMatRef.current.emissiveIntensity = 1.4;
      } else if (chargingState === 'fully-charged') {
        haloMatRef.current.color.set('#22c55e');
        haloMatRef.current.emissive.set('#22c55e');
        haloMatRef.current.emissiveIntensity = 1.35;
      } else if (isWirelessTransferActive) {
        haloMatRef.current.color.set('#22d3ee');
        haloMatRef.current.emissive.set('#22d3ee');
        haloMatRef.current.emissiveIntensity = 1.2 + Math.sin(t * 3.4) * 0.45;
      } else {
        haloMatRef.current.color.set('#38bdf8');
        haloMatRef.current.emissive.set('#38bdf8');
        haloMatRef.current.emissiveIntensity = 0.55;
      }
    }

    // Animate inductive power transfer visualization rings rising between Tx and Rx coils
    if (transferRingsRef.current && isWirelessTransferActive) {
      transferRingsRef.current.children.forEach((child, idx) => {
        const phase = (t * 0.95 + idx * 0.33) % 1;
        child.position.y = 0.112 + phase * 0.11;
        const scale = 0.85 + Math.sin(phase * Math.PI) * 0.22;
        child.scale.set(scale, scale, 1);
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(phase * Math.PI) * 0.72;
      });
    }
  });

  if (!visible) return null;

  const isSelected = (id: ChargingComponentId) => selectedChargingId === id;
  const shellOpacity = transparentShell ? 0.24 : 1;

  return (
    <group position={[dockPositionX, 0, 0]} name="pocketbuddy-charging-dock">
      {/* Layer 11: Dock Outer Shell, Recessed Charging Pad, Non-Slip Base & Cyan Accent Halo */}
      <group
        ref={dockShellRef}
        name="chg-dock-shell"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-dock-shell');
        }}
      >
        {/* Non-slip elastomer base grounded flush at Y = 0 */}
        <mesh geometry={nonSlipBaseGeo} position={[0, 0.011, 0]} receiveShadow>
          <meshStandardMaterial color="#0f172a" roughness={0.88} metalness={0.05} />
        </mesh>

        {/* Sculpted Matte-White Futuristic Dock Outer Shroud */}
        <mesh geometry={outerShellGeo} position={[0, 0.072, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial
            key={`dock-shell-${transparentShell ? 't' : 'o'}`}
            color="#f1f5f9"
            roughness={0.38}
            metalness={0.06}
            clearcoat={0.32}
            clearcoatRoughness={0.3}
            emissive={isSelected('chg-dock-shell') ? '#0ea5e9' : '#000000'}
            emissiveIntensity={isSelected('chg-dock-shell') ? 0.3 : 0}
            transparent={transparentShell}
            opacity={shellOpacity}
            depthWrite={!transparentShell}
          />
        </mesh>

        {/* Dark-Graphite Integrated Wireless Charging Surface Pad */}
        <mesh position={[0, 0.129, 0.02]} receiveShadow>
          <cylinderGeometry args={[0.37, 0.39, 0.01, 40]} />
          <meshStandardMaterial
            color="#1e293b"
            roughness={0.44}
            metalness={0.22}
            transparent={transparentShell}
            opacity={transparentShell ? 0.14 : 1}
            depthWrite={!transparentShell}
          />
        </mesh>

        {/* Glowing Cyan Accent LED Halo Ring around Charging Surface */}
        <mesh position={[0, 0.132, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.395, 0.012, 12, 48]} />
          <meshStandardMaterial
            ref={haloMatRef}
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={0.65}
            roughness={0.2}
          />
        </mesh>

        {/* Front Subtle Status Light Bar */}
        <mesh position={[0, 0.062, 0.512]}>
          <boxGeometry args={[0.32, 0.016, 0.01]} />
          <meshStandardMaterial
            color={chargingState === 'fully-charged' ? '#22c55e' : '#38bdf8'}
            emissive={chargingState === 'fully-charged' ? '#22c55e' : '#38bdf8'}
            emissiveIntensity={isWirelessTransferActive ? 1.5 : 0.7}
          />
        </mesh>

        {/* Side Ventilation Micro-Louvers for Thermal Dissipation */}
        {[-0.58, 0.58].map((sideX, sIdx) =>
          [-0.22, -0.08, 0.06, 0.2].map((vz, vIdx) => (
            <mesh key={`${sIdx}-${vIdx}`} position={[sideX, 0.055, vz]}>
              <boxGeometry args={[0.01, 0.024, 0.075]} />
              <meshStandardMaterial color="#334155" roughness={0.75} />
            </mesh>
          ))
        )}
      </group>

      {/* Layer 17: Robot Alignment Guides, Ergonomic Backrest Cradle & Optional Magnetic Elements */}
      <group
        ref={alignmentRef}
        name="chg-dock-alignment"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-dock-alignment');
        }}
      >
        {/* Sculpted Rear Backrest Support Lip (slightly tilted 8° to cradle robot lower torso) */}
        <mesh
          geometry={backrestGeo}
          position={[0, 0.225, -0.41]}
          rotation={[-0.14, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#e2e8f0"
            roughness={0.42}
            metalness={0.08}
            clearcoat={0.24}
            emissive={isSelected('chg-dock-alignment') ? '#0ea5e9' : '#000000'}
            emissiveIntensity={isSelected('chg-dock-alignment') ? 0.35 : 0}
          />
        </mesh>
        {/* Soft Graphite Contact Cushion on Backrest */}
        <mesh position={[0, 0.225, -0.362]} rotation={[-0.14, 0, 0]}>
          <boxGeometry args={[0.68, 0.18, 0.018]} />
          <meshStandardMaterial color="#1e293b" roughness={0.76} />
        </mesh>

        {/* Left & Right Mechanical Robot Alignment Guide Rails */}
        {[-0.46, 0.46].map((xRail, idx) => (
          <mesh key={idx} position={[xRail, 0.148, -0.02]} castShadow>
            <boxGeometry args={[0.048, 0.046, 0.66]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.32}
              metalness={0.62}
              emissive={isSelected('chg-dock-alignment') ? '#0ea5e9' : '#000000'}
              emissiveIntensity={isSelected('chg-dock-alignment') ? 0.4 : 0}
            />
          </mesh>
        ))}

        {/* 4x Optional Neodymium Magnetic Alignment Elements (outside coil flux aperture) */}
        {[
          [-0.31, -0.26],
          [0.31, -0.26],
          [-0.31, 0.3],
          [0.31, 0.3],
        ].map(([mx, mz], idx) => (
          <mesh key={idx} position={[mx, 0.124, mz]}>
            <cylinderGeometry args={[0.028, 0.028, 0.012, 16]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.18} metalness={0.95} />
          </mesh>
        ))}
      </group>

      {/* Layer 12: Dock Wireless Transmitter Coil (Qi A11-Class Litz Copper Winding) */}
      <group
        ref={txCoilRef}
        position={[0, 0.106, 0]}
        name="chg-dock-tx-coil"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-dock-tx-coil');
        }}
      >
        {/* Coil Support Tray */}
        <mesh>
          <cylinderGeometry args={[0.265, 0.265, 0.008, 36]} />
          <meshStandardMaterial
            color="#334155"
            roughness={0.5}
            emissive={isSelected('chg-dock-tx-coil') ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected('chg-dock-tx-coil') ? 0.45 : 0}
          />
        </mesh>
        {txCoilRadii.map((r, i) => (
          <mesh key={i} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
            <torusGeometry args={[r, 0.0095, 10, 40]} />
            <meshStandardMaterial
              color="#ea580c"
              roughness={0.22}
              metalness={0.92}
              emissive={
                isSelected('chg-dock-tx-coil')
                  ? '#38bdf8'
                  : isWirelessTransferActive
                    ? '#f97316'
                    : '#000000'
              }
              emissiveIntensity={
                isSelected('chg-dock-tx-coil') ? 0.55 : isWirelessTransferActive ? 0.4 : 0
              }
            />
          </mesh>
        ))}
      </group>

      {/* Layer 13: Dock Transmitter Ferrite Shielding Layer */}
      <group
        ref={txFerriteRef}
        position={[0, 0.088, 0]}
        name="chg-dock-ferrite"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-dock-ferrite');
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.52, 0.012, 0.52]} />
          <meshStandardMaterial
            color="#111827"
            roughness={0.62}
            metalness={0.36}
            emissive={isSelected('chg-dock-ferrite') ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected('chg-dock-ferrite') ? 0.45 : 0}
          />
        </mesh>
      </group>

      {/* Layer 14: Wireless Transmitter PCB, Qi Tx IC & Power Regulation Circuit */}
      <group
        ref={txPcbRef}
        position={[0, 0.052, 0]}
        name="chg-dock-tx-pcb"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-dock-tx-pcb');
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.64, 0.018, 0.48]} />
          <meshStandardMaterial
            map={pcbTex}
            color="#ffffff"
            roughness={0.42}
            metalness={0.22}
            emissive={isSelected('chg-dock-tx-pcb') ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected('chg-dock-tx-pcb') ? 0.45 : 0}
          />
        </mesh>
        {/* Qi Transmitter Controller IC */}
        <mesh position={[0, 0.016, 0]}>
          <boxGeometry args={[0.10, 0.016, 0.10]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.45} />
        </mesh>
        {/* Full-Bridge MOSFET Power Stage */}
        {[-0.14, 0.14].map((mx, i) => (
          <mesh key={i} position={[mx, 0.014, 0.06]}>
            <boxGeometry args={[0.065, 0.014, 0.065]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
          </mesh>
        ))}
        {/* Power Regulation Inductor & Electrolytic Cap */}
        <mesh position={[-0.18, 0.02, -0.11]}>
          <boxGeometry args={[0.075, 0.03, 0.075]} />
          <meshStandardMaterial color="#475569" roughness={0.42} metalness={0.62} />
        </mesh>
        <mesh position={[0.18, 0.024, -0.11]}>
          <cylinderGeometry args={[0.032, 0.032, 0.042, 16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.4} />
        </mesh>
      </group>

      {/* Layer 15: Dock Rear USB-C Input Connector */}
      <group
        ref={dockUsbcRef}
        position={[0, 0.055, -0.495]}
        name="chg-dock-usbc"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-dock-usbc');
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.10, 0.04, 0.065]} />
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.22}
            metalness={0.92}
            emissive={isSelected('chg-dock-usbc') ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected('chg-dock-usbc') ? 0.5 : 0}
          />
        </mesh>
        <mesh position={[0, 0, -0.03]}>
          <boxGeometry args={[0.074, 0.016, 0.01]} />
          <meshStandardMaterial color="#020617" roughness={0.8} />
        </mesh>
      </group>

      {/* Layer 16: External Dock USB-C Power Cable & Desktop Adapter */}
      <group
        ref={dockCableRef}
        name="chg-dock-cable"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-dock-cable');
        }}
      >
        {/* Male Plug Seated into Dock Rear Cable Channel */}
        <mesh position={[0, 0.055, -0.56]} castShadow>
          <boxGeometry args={[0.098, 0.048, 0.088]} />
          <meshStandardMaterial
            color="#1e293b"
            roughness={0.46}
            metalness={0.2}
            emissive={isSelected('chg-dock-cable') ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected('chg-dock-cable') ? 0.45 : 0}
          />
        </mesh>
        {/* Braided Dock Power Cable */}
        <mesh geometry={dockCableGeo} castShadow>
          <meshStandardMaterial color="#0f172a" roughness={0.78} metalness={0.12} />
        </mesh>
        {/* External 5V/2A Dock Power Adapter Block */}
        <mesh position={[0, 0.055, -1.16]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.11, 0.22]} />
          <meshPhysicalMaterial
            color="#e2e8f0"
            roughness={0.38}
            metalness={0.05}
            clearcoat={0.25}
          />
        </mesh>
      </group>

      {/* Conceptual Inductive Coupling Visualization Rings (Visualization Only — Not Visible Radiation) */}
      {isWirelessTransferActive && (
        <group ref={transferRingsRef} name="wireless-transfer-visualization">
          {[0, 1, 2].map((idx) => (
            <mesh key={idx} position={[0, 0.14 + idx * 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.24, 0.008, 10, 36]} />
              <meshBasicMaterial color="#22d3ee" transparent opacity={0.55} depthWrite={false} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

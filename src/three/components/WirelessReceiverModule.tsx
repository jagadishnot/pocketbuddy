import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getChargingExplodedOffset } from '../../engine/ChargingSystemEngine';
import type { ChargingComponentId } from '../../types/robot';
import { getPcbTexture } from '../proceduralTextures';

interface WirelessReceiverModuleProps {
  visible: boolean;
  chargingExplodeRef: React.MutableRefObject<number>;
  selectedChargingId: ChargingComponentId | null;
  isWirelessCharging: boolean;
  onSelectChargingComponent: (id: ChargingComponentId) => void;
}

/**
 * Robot-Side Qi-Compatible Inductive Receiver Assembly housed in PocketBuddy AI's lower base:
 * - chg-rx-coil: Multi-turn flat copper Litz-wire spiral + ABS/aluminum mounting frame
 * - chg-rx-ferrite: Sintered Mn-Zn ferrite magnetic flux shield protecting the Li-Po battery above
 * - chg-rx-pcb: Qi wireless power receiver IC + synchronous rectifier PCB -> Charger IC (never direct to battery)
 */
export const WirelessReceiverModule: React.FC<WirelessReceiverModuleProps> = ({
  visible,
  chargingExplodeRef,
  selectedChargingId,
  isWirelessCharging,
  onSelectChargingComponent,
}) => {
  const rxCoilRef = useRef<THREE.Group>(null);
  const rxFerriteRef = useRef<THREE.Group>(null);
  const rxPcbRef = useRef<THREE.Group>(null);

  const pcbTex = useMemo(() => getPcbTexture('teal-power'), []);
  const coilRadii = useMemo(() => [0.095, 0.118, 0.141, 0.164, 0.187, 0.21], []);

  useFrame(() => {
    const exp = chargingExplodeRef.current;

    if (rxCoilRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-rx-coil', exp);
      rxCoilRef.current.position.set(ox, 0.088 + oy, oz);
    }

    if (rxFerriteRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-rx-ferrite', exp);
      rxFerriteRef.current.position.set(ox, 0.104 + oy, oz);
    }

    if (rxPcbRef.current) {
      const [ox, oy, oz] = getChargingExplodedOffset('chg-rx-pcb', exp);
      rxPcbRef.current.position.set(0.24 + ox, 0.105 + oy, -0.14 + oz);
    }
  });

  if (!visible) return null;

  const isSelected = (id: ChargingComponentId) => selectedChargingId === id;

  return (
    <group name="wireless-receiver-module">
      {/* Layer 7 (Charging): Robot Qi-Compatible Copper Receiver Coil & Mounting Frame */}
      <group
        ref={rxCoilRef}
        position={[0, 0.088, 0]}
        name="chg-rx-coil"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-rx-coil');
        }}
      >
        {/* Thin insulating Kapton & ABS coil mounting frame */}
        <mesh>
          <cylinderGeometry args={[0.235, 0.235, 0.008, 32]} />
          <meshStandardMaterial
            color="#1e293b"
            roughness={0.55}
            metalness={0.2}
            emissive={isSelected('chg-rx-coil') ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected('chg-rx-coil') ? 0.4 : 0}
          />
        </mesh>

        {/* Concentric wound copper Litz-wire turns */}
        {coilRadii.map((radius, idx) => (
          <mesh key={idx} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.004, 0]}>
            <torusGeometry args={[radius, 0.0085, 10, 36]} />
            <meshStandardMaterial
              color="#d97706"
              roughness={0.24}
              metalness={0.92}
              emissive={
                isSelected('chg-rx-coil')
                  ? '#38bdf8'
                  : isWirelessCharging
                    ? '#f59e0b'
                    : '#000000'
              }
              emissiveIntensity={
                isSelected('chg-rx-coil') ? 0.55 : isWirelessCharging ? 0.32 : 0
              }
            />
          </mesh>
        ))}

        {/* Insulated coil exit leads routing toward Receiver PCB */}
        <mesh position={[0.16, 0.002, -0.09]} rotation={[0, 0.45, 0]}>
          <boxGeometry args={[0.14, 0.008, 0.022]} />
          <meshStandardMaterial color="#b45309" roughness={0.35} metalness={0.85} />
        </mesh>
      </group>

      {/* Layer 8 (Charging): Robot Sintered Mn-Zn Ferrite Shielding Layer */}
      <group
        ref={rxFerriteRef}
        position={[0, 0.104, 0]}
        name="chg-rx-ferrite"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-rx-ferrite');
        }}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.011, 0.46]} />
          <meshStandardMaterial
            color="#1f2937"
            roughness={0.62}
            metalness={0.38}
            emissive={isSelected('chg-rx-ferrite') ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected('chg-rx-ferrite') ? 0.45 : 0}
          />
        </mesh>
        {/* Subtle thermal interface foil border */}
        <mesh position={[0, 0.006, 0]}>
          <boxGeometry args={[0.44, 0.002, 0.44]} />
          <meshStandardMaterial color="#374151" roughness={0.48} metalness={0.55} />
        </mesh>
      </group>

      {/* Layer 9 (Charging): Wireless Receiver PCB & Synchronous Rectifier */}
      <group
        ref={rxPcbRef}
        position={[0.24, 0.105, -0.14]}
        name="chg-rx-pcb"
        onClick={(e) => {
          e.stopPropagation();
          onSelectChargingComponent('chg-rx-pcb');
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.22, 0.018, 0.15]} />
          <meshStandardMaterial
            map={pcbTex}
            color="#ffffff"
            roughness={0.42}
            metalness={0.22}
            emissive={isSelected('chg-rx-pcb') ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected('chg-rx-pcb') ? 0.45 : 0}
          />
        </mesh>
        {/* Qi Receiver Controller IC */}
        <mesh position={[-0.02, 0.015, 0]}>
          <boxGeometry args={[0.068, 0.014, 0.068]} />
          <meshStandardMaterial color="#0f172a" roughness={0.36} metalness={0.45} />
        </mesh>
        {/* Synchronous Bridge Rectifier MOSFET Array */}
        <mesh position={[0.065, 0.014, 0.02]}>
          <boxGeometry args={[0.044, 0.012, 0.052]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
        </mesh>
        {/* Resonant Tuning MLCC Capacitors */}
        {[-0.075, -0.055].map((cx, i) => (
          <mesh key={i} position={[cx, 0.013, -0.035]}>
            <boxGeometry args={[0.015, 0.012, 0.028]} />
            <meshStandardMaterial color="#a16207" roughness={0.35} metalness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

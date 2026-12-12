import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getChargingExplodedOffset } from '../../engine/ChargingSystemEngine';
import {
  getExplodedOffset,
  type ComponentRenderStyle,
} from '../../engine/explodedLayout';
import { getPcbTexture } from '../proceduralTextures';

interface PowerDistributionBoardProps {
  explodeCurrentRef: React.MutableRefObject<number>;
  chargingExplodeRef?: React.MutableRefObject<number>;
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Layer 14: Power Distribution & Isolated Dual-Rail Regulator PCB
 * - 5.0V DC-DC Buck/Boost Logic Rail (for Raspberry Pi & Audio)
 * - 3.3V Low-Noise LDO Rail (for ESP32-S3, Display & Sensors)
 * - Isolated High-Current 5V-6V Servo Power Rail with Twin Bulk Electrolytic Filter Capacitors
 * - INA219 I2C Battery Voltage & Current Monitoring IC
 */
export const PowerDistributionBoard: React.FC<PowerDistributionBoardProps> = ({
  explodeCurrentRef,
  chargingExplodeRef,
  style,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const pcbTex = useMemo(() => getPcbTexture('teal-power'), []);

  useFrame(() => {
    if (groupRef.current) {
      const [ox, oy, oz] = getExplodedOffset(
        'power-distribution-board',
        explodeCurrentRef.current
      );
      const [cx, cy, cz] = chargingExplodeRef
        ? getChargingExplodedOffset('chg-pdb', chargingExplodeRef.current)
        : [0, 0, 0];
      groupRef.current.position.set(0.04 + ox + cx, 0.285 + oy + cy, -0.02 + oz + cz);
    }
  });

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#f59e0b' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.38 : 0;

  return (
    <group
      ref={groupRef}
      position={[0.04, 0.285, -0.02]}
      name="power-distribution-board"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Power Distribution Horizontal Deck PCB (62 mm x 34 mm) */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.58, 0.018, 0.30]} />
        <meshStandardMaterial
          map={pcbTex}
          color="#ffffff"
          roughness={0.42}
          metalness={0.24}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Dual Shielded Power Inductors (5V Logic Buck & Isolated Servo Buck) */}
      {[-0.18, 0.04].map((xPos, idx) => (
        <group key={idx} position={[xPos, 0.036, -0.04]}>
          <mesh castShadow>
            <boxGeometry args={[0.095, 0.055, 0.095]} />
            <meshStandardMaterial
              color="#334155"
              roughness={0.44}
              metalness={0.55}
              transparent={style.transparent}
              opacity={style.opacity}
            />
          </mesh>
          <mesh position={[0, 0.028, 0]}>
            <cylinderGeometry args={[0.036, 0.036, 0.008, 16]} />
            <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Twin High-Capacitance Bulk Electrolytic Capacitors (Servo Brownout Protection) */}
      {[0.17, 0.24].map((xPos, idx) => (
        <group key={idx} position={[xPos, 0.052, 0.02]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.032, 0.032, 0.088, 18]} />
            <meshStandardMaterial
              color="#0f172a"
              roughness={0.35}
              metalness={0.35}
              transparent={style.transparent}
              opacity={style.opacity}
            />
          </mesh>
          {/* Aluminum top safety vent cap */}
          <mesh position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.004, 18]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.95} />
          </mesh>
        </group>
      ))}

      {/* 3.3V Low-Noise LDO Regulator + Copper Thermal Pad */}
      <mesh position={[-0.06, 0.02, 0.08]}>
        <boxGeometry args={[0.065, 0.022, 0.048]} />
        <meshStandardMaterial color="#111827" roughness={0.45} metalness={0.35} />
      </mesh>

      {/* INA219 Battery Voltage & Current Sense Shunt Resistor (R100) + IC */}
      <group position={[0.04, 0.018, 0.09]}>
        <mesh>
          <boxGeometry args={[0.048, 0.016, 0.026]} />
          <meshStandardMaterial color="#020617" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[-0.02, 0, 0]}>
          <boxGeometry args={[0.012, 0.017, 0.027]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.9} />
        </mesh>
        <mesh position={[0.02, 0, 0]}>
          <boxGeometry args={[0.012, 0.017, 0.027]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.9} />
        </mesh>
      </group>

      {/* Color-Coded Output Rail Distribution Terminal Block */}
      <mesh position={[-0.22, 0.026, 0.09]}>
        <boxGeometry args={[0.10, 0.036, 0.055]} />
        <meshStandardMaterial color="#15803d" roughness={0.48} />
      </mesh>
    </group>
  );
};

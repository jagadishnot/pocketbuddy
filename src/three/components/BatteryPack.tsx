import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getChargingExplodedOffset } from '../../engine/ChargingSystemEngine';
import {
  getExplodedOffset,
  type ComponentRenderStyle,
} from '../../engine/explodedLayout';
import { BMSModule } from './BMSModule';

interface BatteryPackProps {
  explodeCurrentRef: React.MutableRefObject<number>;
  chargingExplodeRef?: React.MutableRefObject<number>;
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Layer 13: Rechargeable 2000 mAh Li-Po Pouch Battery Pack inside Protective Bolted Cradle
 * paired directly with dedicated BMSModule (no unsafe direct cell-to-electronics connection).
 */
export const BatteryPack: React.FC<BatteryPackProps> = ({
  explodeCurrentRef,
  chargingExplodeRef,
  style,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (groupRef.current) {
      const [ox, oy, oz] = getExplodedOffset('battery-bms-pack', explodeCurrentRef.current);
      const [cx, cy, cz] = chargingExplodeRef
        ? getChargingExplodedOffset('chg-battery-pack', chargingExplodeRef.current)
        : [0, 0, 0];
      groupRef.current.position.set(ox + cx, 0.165 + oy + cy, 0.05 + oz + cz);
    }
  });

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#f59e0b' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.35 : 0;

  return (
    <group
      ref={groupRef}
      position={[0, 0.165, 0.05]}
      name="battery-bms-pack"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Protective ABS/Aluminum Battery Retention Cradle (bottom & side bumpers) */}
      <mesh position={[-0.04, -0.055, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.018, 0.36]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.55}
          metalness={0.35}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>
      {[-0.175, 0.175].map((zOff, idx) => (
        <mesh key={idx} position={[-0.04, -0.015, zOff]} castShadow>
          <boxGeometry args={[0.56, 0.07, 0.016]} />
          <meshStandardMaterial
            color="#334155"
            roughness={0.48}
            metalness={0.4}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
      ))}

      {/* 2000 mAh 3.7V Li-Po Brushed Aluminum Pouch Cell (54 mm x 34 mm x 10 mm) */}
      <mesh position={[-0.05, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.50, 0.095, 0.32]} />
        <meshPhysicalMaterial
          color="#cbd5e1"
          roughness={0.28}
          metalness={0.86}
          clearcoat={0.25}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Amber Kapton Thermal/Electrical Insulation Tape at Terminal Edge */}
      <mesh position={[0.185, 0, 0]}>
        <boxGeometry args={[0.048, 0.098, 0.324]} />
        <meshStandardMaterial
          color="#d97706"
          roughness={0.34}
          metalness={0.22}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* White JST-PH 2-Pin Polarized Battery Safety Connector */}
      <mesh position={[0.225, 0.01, 0.06]}>
        <boxGeometry args={[0.045, 0.048, 0.065]} />
        <meshStandardMaterial
          color="#f8fafc"
          roughness={0.42}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Retention aluminum strap across top of battery pouch */}
      <mesh position={[-0.05, 0.054, 0]}>
        <boxGeometry args={[0.11, 0.012, 0.355]} />
        <meshStandardMaterial
          color="#64748b"
          roughness={0.32}
          metalness={0.82}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Dedicated BMS Protection & Charge Control Module adjacent to cell */}
      <group position={[0.26, 0.015, -0.04]}>
        <BMSModule style={style} onSelect={onSelect} />
      </group>
    </group>
  );
};

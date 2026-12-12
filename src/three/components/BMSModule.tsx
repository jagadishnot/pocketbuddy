import React, { useMemo } from 'react';
import type { ComponentRenderStyle } from '../../engine/explodedLayout';
import { getPcbTexture } from '../proceduralTextures';

interface BMSModuleProps {
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Dedicated Battery Management System (BMS) & Protection Circuit Module:
 * - Over-voltage / under-voltage / over-current protection MOSFETs (DW01A + FS8205A class)
 * - Resettable PTC Polyfuse for overcurrent protection
 * - USB-C Li-Po Charge Controller IC
 */
export const BMSModule: React.FC<BMSModuleProps> = ({ style, onSelect }) => {
  const pcbTex = useMemo(() => getPcbTexture('teal-power'), []);

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#f59e0b' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.4 : 0;

  return (
    <group
      name="bms-module"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* BMS Protection PCB */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.02, 0.12, 0.25]} />
        <meshStandardMaterial
          map={pcbTex}
          color="#ffffff"
          roughness={0.44}
          metalness={0.25}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Charge Controller IC & Dual Protection MOSFETs */}
      <mesh position={[0.018, 0.02, -0.05]}>
        <boxGeometry args={[0.018, 0.045, 0.055]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.35} />
      </mesh>
      <mesh position={[0.018, -0.025, 0.03]}>
        <boxGeometry args={[0.016, 0.036, 0.04]} />
        <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.35} />
      </mesh>

      {/* Resettable PTC Overcurrent Polyfuse (amber/gold SMD) */}
      <mesh position={[0.02, 0.03, 0.06]}>
        <boxGeometry args={[0.02, 0.035, 0.048]} />
        <meshStandardMaterial
          color="#f59e0b"
          roughness={0.32}
          metalness={0.65}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>
    </group>
  );
};

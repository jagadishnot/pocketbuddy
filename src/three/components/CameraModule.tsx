import React, { useMemo } from 'react';
import type { ComponentRenderStyle } from '../../engine/explodedLayout';
import { getPcbTexture } from '../proceduralTextures';

interface CameraModuleProps {
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Forehead OV2640-class miniature optical camera module with multi-element dark lens,
 * brushed aluminum bezel ring, and compact sensor PCB.
 */
export const CameraModule: React.FC<CameraModuleProps> = ({ style, onSelect }) => {
  const pcbTex = useMemo(() => getPcbTexture('dark-esp'), []);

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#0ea5e9' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.45 : 0;

  return (
    <group
      name="camera-module"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Camera breakout PCB */}
      <mesh position={[0, 0, -0.024]} castShadow>
        <boxGeometry args={[0.15, 0.11, 0.018]} />
        <meshStandardMaterial
          map={pcbTex}
          color="#ffffff"
          roughness={0.48}
          metalness={0.2}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Outer machined aluminum camera barrel */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.044, 0.048, 0.042, 24]} />
        <meshStandardMaterial
          color="#cbd5e1"
          roughness={0.22}
          metalness={0.9}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Inner matte black baffle */}
      <mesh position={[0, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.024, 20]} />
        <meshStandardMaterial color="#090d16" roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Optical dark blue-coated glass lens element */}
      <mesh position={[0, 0, 0.021]}>
        <sphereGeometry args={[0.024, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
        <meshPhysicalMaterial
          color="#1e3a8a"
          roughness={0.05}
          metalness={0.25}
          clearcoat={1.0}
          clearcoatRoughness={0.05}
        />
      </mesh>

      {/* Subtle cyan camera active indicator ring */}
      <mesh position={[0, 0, 0.0215]}>
        <ringGeometry args={[0.036, 0.041, 24]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={0.85}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
};

import React, { useMemo } from 'react';
import type { ComponentRenderStyle } from '../../engine/explodedLayout';
import { getPcbTexture } from '../proceduralTextures';

interface MicrophoneModuleProps {
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * INMP441 I2S Digital MEMS Microphone breakout module mounted behind forehead acoustic apertures.
 */
export const MicrophoneModule: React.FC<MicrophoneModuleProps> = ({ style, onSelect }) => {
  const pcbTex = useMemo(() => getPcbTexture('dark-esp'), []);

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#0ea5e9' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.45 : 0;

  return (
    <group
      name="microphone-module"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Circular INMP441 breakout PCB */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.056, 0.056, 0.016, 20]} />
        <meshStandardMaterial
          map={pcbTex}
          color="#ffffff"
          roughness={0.45}
          metalness={0.22}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Gold-plated MEMS acoustic sensor package */}
      <mesh position={[0, 0, 0.012]}>
        <boxGeometry args={[0.042, 0.032, 0.012]} />
        <meshStandardMaterial
          color="#eab308"
          roughness={0.26}
          metalness={0.92}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Acoustic pinhole aperture */}
      <mesh position={[0, 0, 0.019]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.004, 12]} />
        <meshStandardMaterial color="#020617" roughness={0.9} />
      </mesh>
    </group>
  );
};

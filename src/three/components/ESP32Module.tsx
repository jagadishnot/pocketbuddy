import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getExplodedOffset,
  type ComponentRenderStyle,
} from '../../engine/explodedLayout';
import { getPcbTexture } from '../proceduralTextures';

interface ESP32ModuleProps {
  explodeCurrentRef: React.MutableRefObject<number>;
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Layer 9: ESP32-S3 Real-Time Embedded Controller Dev Board
 * Features metallic RF shield can, gold PCB meander Wi-Fi/Bluetooth antenna,
 * dual GPIO pin header rows, USB-C debug port, and BOOT/RST micro-buttons.
 */
export const ESP32Module: React.FC<ESP32ModuleProps> = ({
  explodeCurrentRef,
  style,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const pcbTex = useMemo(() => getPcbTexture('dark-esp'), []);

  useFrame(() => {
    if (groupRef.current) {
      const [ox, oy, oz] = getExplodedOffset('esp32-s3-board', explodeCurrentRef.current);
      groupRef.current.position.set(-0.08 + ox, 0.56 + oy, 0.12 + oz);
    }
  });

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#0ea5e9' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.42 : 0;

  return (
    <group
      ref={groupRef}
      position={[-0.08, 0.56, 0.12]}
      name="esp32-s3-board"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Matte-black ESP32-S3 Dev PCB (52 mm x 26 mm) */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.24, 0.016]} />
        <meshStandardMaterial
          map={pcbTex}
          color="#ffffff"
          roughness={0.46}
          metalness={0.24}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Brushed Aluminum ESP32-S3-WROOM-1 RF Shield Can */}
      <mesh position={[-0.08, 0, 0.022]} castShadow>
        <boxGeometry args={[0.17, 0.155, 0.028]} />
        <meshStandardMaterial
          color="#cbd5e1"
          roughness={0.24}
          metalness={0.92}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Gold-plated Meander PCB Wi-Fi / BLE 2.4 GHz Antenna */}
      <mesh position={[-0.20, 0, 0.012]}>
        <boxGeometry args={[0.055, 0.145, 0.008]} />
        <meshStandardMaterial
          color="#eab308"
          roughness={0.28}
          metalness={0.92}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Dual GPIO Header Pin Rows (top & bottom) */}
      {[-0.10, 0.10].map((yPos, rowIdx) => (
        <group key={rowIdx} position={[0.04, yPos, 0.016]}>
          <mesh>
            <boxGeometry args={[0.36, 0.024, 0.022]} />
            <meshStandardMaterial
              color="#0f172a"
              roughness={0.6}
              transparent={style.transparent}
              opacity={style.opacity}
            />
          </mesh>
          {Array.from({ length: 12 }).map((_, pIdx) => (
            <mesh key={pIdx} position={[-0.165 + pIdx * 0.03, 0, 0.018]}>
              <boxGeometry args={[0.008, 0.008, 0.02]} />
              <meshStandardMaterial color="#facc15" roughness={0.25} metalness={0.95} />
            </mesh>
          ))}
        </group>
      ))}

      {/* On-board USB-C Debug Port */}
      <mesh position={[0.215, 0, 0.022]} castShadow>
        <boxGeometry args={[0.068, 0.082, 0.028]} />
        <meshStandardMaterial
          color="#e2e8f0"
          roughness={0.22}
          metalness={0.92}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* BOOT & RST Tactile Switches */}
      {[-0.04, 0.04].map((yOff, idx) => (
        <mesh key={idx} position={[0.13, yOff, 0.018]}>
          <boxGeometry args={[0.032, 0.026, 0.016]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.85} />
        </mesh>
      ))}

      {/* Subtle static wireless status LED */}
      <mesh position={[0.07, 0.055, 0.014]}>
        <boxGeometry args={[0.016, 0.012, 0.01]} />
        <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
};

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getExplodedOffset,
  type ComponentRenderStyle,
} from '../../engine/explodedLayout';
import { getPcbTexture } from '../proceduralTextures';

interface RaspberryPiModuleProps {
  explodeCurrentRef: React.MutableRefObject<number>;
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Layer 10: Raspberry Pi Zero 2 W AI & Speech Host SBC
 * Features signature green solder mask, RP3A0-AU SiP with finned black aluminum heatsink,
 * 40-pin gold GPIO header, MicroSD card slot + card, dual Micro-USB ports, Mini-HDMI, and CSI connector.
 */
export const RaspberryPiModule: React.FC<RaspberryPiModuleProps> = ({
  explodeCurrentRef,
  style,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const pcbTex = useMemo(() => getPcbTexture('green-pi'), []);

  useFrame(() => {
    if (groupRef.current) {
      const [ox, oy, oz] = getExplodedOffset('raspberry-pi-board', explodeCurrentRef.current);
      groupRef.current.position.set(0.02 + ox, 0.56 + oy, -0.12 + oz);
    }
  });

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#0ea5e9' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.42 : 0;

  return (
    <group
      ref={groupRef}
      position={[0.02, 0.56, -0.12]}
      name="raspberry-pi-board"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Raspberry Pi Zero 2 W Green PCB (65 mm x 30 mm) */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.62, 0.29, 0.016]} />
        <meshStandardMaterial
          map={pcbTex}
          color="#ffffff"
          roughness={0.44}
          metalness={0.22}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* RP3A0-AU SiP + Finned Black Anodized Aluminum Heatsink facing rear cooling louvers */}
      <group position={[-0.02, -0.02, -0.026]}>
        <mesh castShadow>
          <boxGeometry args={[0.16, 0.15, 0.016]} />
          <meshStandardMaterial
            color="#0f172a"
            roughness={0.32}
            metalness={0.82}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
        {/* Heatsink cooling fins */}
        {[-0.06, -0.036, -0.012, 0.012, 0.036, 0.06].map((xFin, idx) => (
          <mesh key={idx} position={[xFin, 0, -0.018]} castShadow>
            <boxGeometry args={[0.012, 0.145, 0.026]} />
            <meshStandardMaterial
              color="#1e293b"
              roughness={0.28}
              metalness={0.88}
              transparent={style.transparent}
              opacity={style.opacity}
            />
          </mesh>
        ))}
      </group>

      {/* 40-Pin Dual-Row Gold GPIO Header */}
      <group position={[0, 0.115, -0.022]}>
        <mesh>
          <boxGeometry args={[0.50, 0.044, 0.028]} />
          <meshStandardMaterial
            color="#090d16"
            roughness={0.55}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
        {Array.from({ length: 16 }).map((_, idx) => (
          <mesh key={idx} position={[-0.225 + idx * 0.03, 0, -0.02]}>
            <boxGeometry args={[0.009, 0.024, 0.022]} />
            <meshStandardMaterial color="#facc15" roughness={0.24} metalness={0.95} />
          </mesh>
        ))}
      </group>

      {/* Metallic Wi-Fi / BT RF Shield */}
      <mesh position={[-0.20, 0.01, -0.018]}>
        <boxGeometry args={[0.09, 0.085, 0.02]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.92} />
      </mesh>

      {/* MicroSD Card Slot + Inserted SD Card */}
      <group position={[0.25, 0.02, -0.018]}>
        <mesh>
          <boxGeometry args={[0.11, 0.11, 0.02]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.26} metalness={0.9} />
        </mesh>
        <mesh position={[0.055, 0, 0]}>
          <boxGeometry args={[0.035, 0.088, 0.01]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </mesh>
      </group>

      {/* Mini-HDMI + Dual Micro-USB Ports along bottom edge */}
      {[-0.18, 0.04, 0.16].map((xPos, idx) => (
        <mesh key={idx} position={[xPos, -0.128, -0.02]}>
          <boxGeometry args={[idx === 0 ? 0.095 : 0.068, 0.038, 0.026]} />
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.24}
            metalness={0.9}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
      ))}
    </group>
  );
};

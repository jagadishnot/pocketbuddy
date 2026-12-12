import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getExplodedOffset,
  type ComponentRenderStyle,
} from '../../engine/explodedLayout';
import { getPcbTexture } from '../proceduralTextures';

interface MainControllerProps {
  explodeCurrentRef: React.MutableRefObject<number>;
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Layer 8: Custom 4-Layer Main Controller Carrier PCB
 * Interconnects Raspberry Pi Zero 2 W, ESP32-S3, 8-channel 3-pin servo header bank,
 * level shifters, and JST-SH sensor bus connectors.
 */
export const MainController: React.FC<MainControllerProps> = ({
  explodeCurrentRef,
  style,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const pcbTex = useMemo(() => getPcbTexture('blue-carrier'), []);

  useFrame(() => {
    if (groupRef.current) {
      const [ox, oy, oz] = getExplodedOffset('main-controller-pcb', explodeCurrentRef.current);
      groupRef.current.position.set(ox, 0.55 + oy, 0.02 + oz);
    }
  });

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#0ea5e9' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.4 : 0;

  return (
    <group
      ref={groupRef}
      position={[0, 0.55, 0.02]}
      name="main-controller-pcb"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Main 4-layer FR-4 carrier PCB (72 mm x 56 mm x 1.6 mm) */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.66, 0.40, 0.018]} />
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

      {/* 8-Channel 3-Pin Servo Header Bank along top edge */}
      <mesh position={[0, 0.155, 0.022]} castShadow>
        <boxGeometry args={[0.46, 0.044, 0.032]} />
        <meshStandardMaterial
          color="#0f172a"
          roughness={0.55}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>
      {Array.from({ length: 8 }).map((_, idx) => (
        <mesh key={idx} position={[-0.196 + idx * 0.056, 0.155, 0.046]}>
          <boxGeometry args={[0.016, 0.028, 0.028]} />
          <meshStandardMaterial
            color="#facc15"
            roughness={0.25}
            metalness={0.92}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
      ))}

      {/* Logic Level Shifter & PCA9685 PWM Buffer ICs */}
      <mesh position={[0.18, 0.02, 0.018]}>
        <boxGeometry args={[0.09, 0.09, 0.016]} />
        <meshStandardMaterial
          color="#111827"
          roughness={0.42}
          metalness={0.35}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>
      <mesh position={[0.18, -0.10, 0.018]}>
        <boxGeometry args={[0.07, 0.055, 0.014]} />
        <meshStandardMaterial
          color="#111827"
          roughness={0.42}
          metalness={0.35}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* White JST-SH 4-Pin Sensor Bus & Power Interconnect Sockets */}
      {[-0.22, -0.06, 0.10].map((xPos, idx) => (
        <mesh key={idx} position={[xPos, -0.155, 0.024]}>
          <boxGeometry args={[0.085, 0.042, 0.036]} />
          <meshStandardMaterial
            color="#f8fafc"
            roughness={0.45}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
      ))}

      {/* Corner M2.5 stainless mounting screw heads */}
      {[
        [-0.29, 0.165],
        [0.29, 0.165],
        [-0.29, -0.165],
        [0.29, -0.165],
      ].map(([sx, sy], idx) => (
        <mesh key={idx} position={[sx, sy, 0.014]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.01, 10]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.92} />
        </mesh>
      ))}
    </group>
  );
};

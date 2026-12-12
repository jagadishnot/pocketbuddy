import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getExplodedOffset,
  type ComponentRenderStyle,
} from '../../engine/explodedLayout';
import { getPcbTexture } from '../proceduralTextures';

interface SensorsProps {
  explodeCurrentRef: React.MutableRefObject<number>;
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Layer 12: Multi-Modal Sensor Suite placed in realistic anatomical positions:
 * 1. VL53L1X Time-of-Flight (ToF) Laser Distance Sensor (front chest optical window)
 * 2. MPU6050 6-Axis IMU (center of mass near Main Controller PCB)
 * 3. BH1750 Ambient Light Sensor (visor edge)
 * 4. TTP223 Capacitive Touch Copper Pad (inside head crown)
 * 5. Mini PIR Presence Dome Sensor (lower front chest)
 */
export const Sensors: React.FC<SensorsProps> = ({
  explodeCurrentRef,
  style,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const sensorPcbTex = useMemo(() => getPcbTexture('purple-amp'), []);

  useFrame(() => {
    if (groupRef.current) {
      const [ox, oy, oz] = getExplodedOffset('sensor-suite', explodeCurrentRef.current);
      groupRef.current.position.set(ox, oy, oz);
    }
  });

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#22c55e' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.45 : 0;

  return (
    <group
      ref={groupRef}
      name="sensor-suite"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* 1. VL53L1X Time-of-Flight (ToF) Laser Distance Sensor (Front Torso Optical Window) */}
      <group position={[0.14, 0.49, 0.22]}>
        <mesh castShadow>
          <boxGeometry args={[0.13, 0.085, 0.016]} />
          <meshStandardMaterial
            map={sensorPcbTex}
            color="#ffffff"
            roughness={0.45}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
        {/* Dual optical IR emitter & SPAD receiver package */}
        <mesh position={[0, 0, 0.014]}>
          <boxGeometry args={[0.055, 0.032, 0.014]} />
          <meshStandardMaterial color="#0f172a" roughness={0.25} metalness={0.4} />
        </mesh>
        {[-0.014, 0.014].map((xOff, idx) => (
          <mesh key={idx} position={[xOff, 0, 0.022]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.004, 12]} />
            <meshStandardMaterial
              color="#7f1d1d"
              emissive="#ef4444"
              emissiveIntensity={0.65}
              roughness={0.15}
            />
          </mesh>
        ))}
      </group>

      {/* 2. MPU6050 6-Axis IMU (Accelerometer + Gyroscope near Center of Mass) */}
      <group position={[0.18, 0.44, 0.08]}>
        <mesh castShadow>
          <boxGeometry args={[0.12, 0.10, 0.015]} />
          <meshStandardMaterial
            color="#1d4ed8"
            roughness={0.45}
            metalness={0.22}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
        <mesh position={[0, 0, 0.012]}>
          <boxGeometry args={[0.042, 0.042, 0.01]} />
          <meshStandardMaterial color="#090d16" roughness={0.4} />
        </mesh>
      </group>

      {/* 3. BH1750 Ambient Light Sensor (Upper Visor Edge) */}
      <group position={[-0.18, 0.50, 0.21]}>
        <mesh castShadow>
          <boxGeometry args={[0.10, 0.08, 0.014]} />
          <meshStandardMaterial
            color="#0e7490"
            roughness={0.46}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
        <mesh position={[0, 0, 0.012]}>
          <boxGeometry args={[0.036, 0.024, 0.012]} />
          <meshPhysicalMaterial color="#e0f2fe" roughness={0.1} metalness={0.1} clearcoat={1} />
        </mesh>
      </group>

      {/* 4. TTP223 Capacitive Touch Sensor Copper Pad (Inside Head Crown for Petting Detection) */}
      <group position={[0, 1.43, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.082, 0.082, 0.01, 24]} />
          <meshStandardMaterial
            color="#d97706"
            roughness={0.28}
            metalness={0.88}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
        <mesh position={[0, 0.007, 0]}>
          <cylinderGeometry args={[0.058, 0.058, 0.005, 20]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.22} metalness={0.94} />
        </mesh>
      </group>

      {/* 5. Mini PIR Presence Sensor Fresnel Dome (Front Chest) */}
      <group position={[-0.14, 0.36, 0.22]}>
        <mesh castShadow>
          <boxGeometry args={[0.095, 0.095, 0.016]} />
          <meshStandardMaterial
            color="#15803d"
            roughness={0.48}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
        {/* Translucent white Fresnel lens dome */}
        <mesh position={[0, 0, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
          <sphereGeometry args={[0.036, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          <meshStandardMaterial
            color="#f8fafc"
            roughness={0.35}
            metalness={0.05}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
      </group>
    </group>
  );
};

import React from 'react';

interface ServoMotorProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  highlighted?: boolean;
  dimmed?: boolean;
  opacity?: number;
  transparent?: boolean;
}

/**
 * Detailed MG90S-class metal-geared micro servo 3D assembly:
 * stepped translucent-navy/graphite housing, mounting tabs with M2 screw heads,
 * gear housing cap, brass splined output shaft, anodized aluminum servo horn, and 3-wire pigtail.
 */
export const ServoMotor: React.FC<ServoMotorProps> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  highlighted = false,
  dimmed = false,
  opacity = 1,
  transparent = false,
}) => {
  const emissive = highlighted ? '#0ea5e9' : '#000000';
  const emissiveIntensity = highlighted ? 0.35 : 0;
  const effOpacity = dimmed ? Math.min(opacity, 0.32) : opacity;
  const effTransparent = transparent || effOpacity < 0.99;

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Main lower servo housing */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.125, 0.225, 0.22]} />
        <meshStandardMaterial
          color="#1e3a5f"
          roughness={0.35}
          metalness={0.18}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={effTransparent}
          opacity={effOpacity}
        />
      </mesh>

      {/* Mid mounting flange tabs */}
      <mesh position={[0, 0.052, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.128, 0.022, 0.32]} />
        <meshStandardMaterial
          color="#172d4a"
          roughness={0.42}
          metalness={0.15}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={effTransparent}
          opacity={effOpacity}
        />
      </mesh>

      {/* Mounting M2 stainless bolts */}
      {[-0.135, 0.135].map((zOff, idx) => (
        <mesh key={idx} position={[0, 0.068, zOff]} rotation={[0, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.018, 12]} />
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.25}
            metalness={0.88}
            transparent={effTransparent}
            opacity={effOpacity}
          />
        </mesh>
      ))}

      {/* Upper gearbox cap */}
      <mesh position={[0, 0.12, 0.035]} castShadow>
        <cylinderGeometry args={[0.058, 0.058, 0.036, 18]} />
        <meshStandardMaterial
          color="#254978"
          roughness={0.32}
          metalness={0.22}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={effTransparent}
          opacity={effOpacity}
        />
      </mesh>

      {/* Brass metal output spline shaft */}
      <mesh position={[0, 0.152, 0.035]}>
        <cylinderGeometry args={[0.022, 0.022, 0.034, 14]} />
        <meshStandardMaterial
          color="#d4a74a"
          roughness={0.24}
          metalness={0.92}
          transparent={effTransparent}
          opacity={effOpacity}
        />
      </mesh>

      {/* Anodized aluminum servo horn */}
      <mesh position={[0, 0.17, 0.01]} castShadow>
        <boxGeometry args={[0.036, 0.016, 0.115]} />
        <meshStandardMaterial
          color="#e2e8f0"
          roughness={0.26}
          metalness={0.82}
          transparent={effTransparent}
          opacity={effOpacity}
        />
      </mesh>
      <mesh position={[0, 0.172, 0.035]}>
        <cylinderGeometry args={[0.028, 0.028, 0.02, 16]} />
        <meshStandardMaterial
          color="#94a3b8"
          roughness={0.28}
          metalness={0.86}
          transparent={effTransparent}
          opacity={effOpacity}
        />
      </mesh>

      {/* 3-Wire Servo Pigtail Stub (Yellow Signal, Red +5V, Dark GND) */}
      {[
        { z: -0.118, y: -0.072, color: '#facc15' },
        { z: -0.118, y: -0.082, color: '#ef4444' },
        { z: -0.118, y: -0.092, color: '#1e293b' },
      ].map((w, idx) => (
        <mesh key={idx} position={[0, w.y, w.z - 0.025]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0045, 0.0045, 0.055, 8]} />
          <meshStandardMaterial
            color={w.color}
            roughness={0.6}
            transparent={effTransparent}
            opacity={effOpacity}
          />
        </mesh>
      ))}
    </group>
  );
};

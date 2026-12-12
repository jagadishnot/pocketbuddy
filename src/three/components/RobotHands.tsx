import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ComponentRenderStyle } from '../../engine/explodedLayout';
import type { HandPose } from '../../types/robot';
import { ServoMotor } from './ServoMotors';

interface RobotHandProps {
  side: 'left' | 'right';
  handPoseRef: React.MutableRefObject<HandPose>;
  style: ComponentRenderStyle;
  onSelect: () => void;
}

/**
 * Layer 7: Compact Mechanical 3-Finger + Articulated Thumb Robotic Hand
 * Realistic gripper scale suited for a 150 mm companion robot:
 * - Anodized aluminum palm plate & wrist mounting flange
 * - Miniature linkage gripper servo embedded in palm dorsal housing
 * - Hinged thumb + 3 articulated fingers (index, middle, ring) with metal pivot pins
 */
export const RobotHand: React.FC<RobotHandProps> = ({
  side,
  handPoseRef,
  style,
  onSelect,
}) => {
  const thumbRef = useRef<THREE.Group>(null);
  const indexRef = useRef<THREE.Group>(null);
  const middleRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Group>(null);

  const mirror = side === 'left' ? -1 : 1;

  useFrame(() => {
    const pose = handPoseRef.current;
    if (thumbRef.current) {
      thumbRef.current.rotation.z = mirror * (0.45 - pose.thumbCurl * 0.95);
      thumbRef.current.rotation.x = pose.thumbCurl * 0.55;
    }
    if (indexRef.current) {
      indexRef.current.rotation.x = pose.indexCurl * 1.35;
    }
    if (middleRef.current) {
      middleRef.current.rotation.x = pose.middleCurl * 1.38;
    }
    if (ringRef.current) {
      ringRef.current.rotation.x = pose.ringCurl * 1.4;
    }
  });

  if (!style.visible) return null;

  const emissive = style.highlighted ? '#0ea5e9' : '#000000';
  const emissiveIntensity = style.highlighted ? 0.35 : 0;

  return (
    <group
      name={`robot-hand-${side}`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Wrist mounting flange collar */}
      <mesh position={[0, -0.015, 0]} castShadow>
        <cylinderGeometry args={[0.044, 0.048, 0.032, 16]} />
        <meshStandardMaterial
          color="#94a3b8"
          roughness={0.28}
          metalness={0.86}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Machined palm structure */}
      <mesh position={[0, -0.075, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.11, 0.115, 0.046]} />
        <meshStandardMaterial
          color="#e2e8f0"
          roughness={0.34}
          metalness={0.62}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>

      {/* Dorsal matte-graphite gripper linkage cover & embedded miniature micro-servo */}
      <mesh position={[0, -0.072, -0.022]} castShadow>
        <boxGeometry args={[0.088, 0.086, 0.028]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.48}
          metalness={0.28}
          transparent={style.transparent}
          opacity={style.opacity}
        />
      </mesh>
      <ServoMotor
        position={[0, -0.068, -0.015]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={0.34}
        highlighted={style.highlighted}
        dimmed={style.dimmed}
        opacity={style.opacity}
        transparent={style.transparent}
      />

      {/* Articulated Thumb (medial side facing torso/front) */}
      <group
        ref={thumbRef}
        position={[-mirror * 0.062, -0.065, 0.018]}
        rotation={[0, 0, mirror * 0.45]}
      >
        {/* Thumb knuckle hinge pin */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.026, 10]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.24} metalness={0.9} />
        </mesh>
        {/* Thumb proximal & distal segment */}
        <mesh position={[-mirror * 0.012, -0.036, 0.01]} castShadow>
          <boxGeometry args={[0.026, 0.068, 0.024]} />
          <meshStandardMaterial
            color="#f8fafc"
            roughness={0.42}
            metalness={0.12}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            transparent={style.transparent}
            opacity={style.opacity}
          />
        </mesh>
        {/* Rubberized grip pad tip */}
        <mesh position={[-mirror * 0.012, -0.068, 0.014]}>
          <sphereGeometry args={[0.014, 10, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.82} />
        </mesh>
      </group>

      {/* 3 Articulated Mechanical Fingers (Index, Middle, Ring) */}
      {[
        { ref: indexRef, x: -mirror * 0.036, len: 0.088 },
        { ref: middleRef, x: 0, len: 0.096 },
        { ref: ringRef, x: mirror * 0.036, len: 0.084 },
      ].map((finger, idx) => (
        <group key={idx} ref={finger.ref} position={[finger.x, -0.132, 0.008]}>
          {/* Metal knuckle hinge pin */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.011, 0.011, 0.028, 10]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.24} metalness={0.9} />
          </mesh>
          {/* Proximal phalanx */}
          <mesh position={[0, -finger.len * 0.34, 0]} castShadow>
            <boxGeometry args={[0.024, finger.len * 0.62, 0.022]} />
            <meshStandardMaterial
              color="#f8fafc"
              roughness={0.4}
              metalness={0.14}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
              transparent={style.transparent}
              opacity={style.opacity}
            />
          </mesh>
          {/* Mid finger joint */}
          <mesh position={[0, -finger.len * 0.64, 0.004]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.009, 0.009, 0.024, 8]} />
            <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.85} />
          </mesh>
          {/* Distal fingertip */}
          <mesh position={[0, -finger.len * 0.85, 0.01]} rotation={[0.25, 0, 0]} castShadow>
            <boxGeometry args={[0.021, finger.len * 0.42, 0.02]} />
            <meshStandardMaterial
              color="#1e293b"
              roughness={0.55}
              metalness={0.22}
              transparent={style.transparent}
              opacity={style.opacity}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

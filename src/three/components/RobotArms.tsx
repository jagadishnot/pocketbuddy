import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getExplodedOffset,
  type ComponentRenderStyle,
} from '../../engine/explodedLayout';
import type { ComponentId, HandPose, RobotKinematicPose } from '../../types/robot';
import { RobotHand } from './RobotHands';
import { ServoMotor } from './ServoMotors';

interface SingleArmProps {
  side: 'left' | 'right';
  poseRef: React.MutableRefObject<RobotKinematicPose>;
  explodeCurrentRef: React.MutableRefObject<number>;
  armStyle: ComponentRenderStyle;
  handStyle: ComponentRenderStyle;
  onSelect: (id: ComponentId) => void;
}

const SingleRoboticArm: React.FC<SingleArmProps> = ({
  side,
  poseRef,
  explodeCurrentRef,
  armStyle,
  handStyle,
  onSelect,
}) => {
  const armRootRef = useRef<THREE.Group>(null);
  const shoulderJointRef = useRef<THREE.Group>(null);
  const elbowJointRef = useRef<THREE.Group>(null);
  const wristJointRef = useRef<THREE.Group>(null);
  const handExplodeRef = useRef<THREE.Group>(null);
  const handPoseRef = useRef<HandPose>({
    thumbCurl: 0.3,
    indexCurl: 0.3,
    middleCurl: 0.3,
    ringCurl: 0.3,
  });

  const sign: -1 | 1 = side === 'left' ? -1 : 1;

  // Realistic flexible braided servo cable loop spanning the elbow joint
  const elbowCableGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sign * 0.04, -0.06, -0.03),
      new THREE.Vector3(sign * 0.08, -0.17, -0.075),
      new THREE.Vector3(sign * 0.045, -0.28, -0.04),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.011, 8, false);
  }, [sign]);

  useEffect(() => {
    return () => {
      elbowCableGeo.dispose();
    };
  }, [elbowCableGeo]);

  useFrame(() => {
    const exp = explodeCurrentRef.current;
    const armPose = side === 'left' ? poseRef.current.leftArm : poseRef.current.rightArm;
    handPoseRef.current = armPose.hand;

    if (armRootRef.current) {
      const [ox, oy, oz] = getExplodedOffset('robotic-arms', exp, sign);
      armRootRef.current.position.set(sign * 0.54 + ox, 0.66 + oy, oz);
    }

    if (shoulderJointRef.current) {
      shoulderJointRef.current.rotation.x = armPose.shoulderPitch;
      shoulderJointRef.current.rotation.z = sign * armPose.shoulderRoll;
    }

    if (elbowJointRef.current) {
      elbowJointRef.current.rotation.x = armPose.elbowFlex;
    }

    if (wristJointRef.current) {
      wristJointRef.current.rotation.y = armPose.wristRoll;
    }

    if (handExplodeRef.current) {
      const [hox, hoy, hoz] = getExplodedOffset('hand-assemblies', exp, sign);
      const [aox, aoy, aoz] = getExplodedOffset('robotic-arms', exp, sign);
      // Relative additional explosion offset from wrist flange
      handExplodeRef.current.position.set(hox - aox, -0.25 + (hoy - aoy), hoz - aoz);
    }
  });

  const emissive = armStyle.highlighted ? '#0ea5e9' : '#000000';
  const emissiveIntensity = armStyle.highlighted ? 0.35 : 0;

  return (
    <group ref={armRootRef} position={[sign * 0.54, 0.66, 0]} name={`arm-${side}`}>
      {/* Shoulder Servo & Torso Mount Plate (Layer 6) */}
      {armStyle.visible && (
        <group
          onClick={(e) => {
            e.stopPropagation();
            onSelect('robotic-arms');
          }}
        >
          {/* Shoulder servo mounting bracket */}
          <mesh position={[-sign * 0.03, 0, 0]} castShadow>
            <boxGeometry args={[0.04, 0.16, 0.16]} />
            <meshStandardMaterial
              color="#94a3b8"
              roughness={0.28}
              metalness={0.86}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
              transparent={armStyle.transparent}
              opacity={armStyle.opacity}
            />
          </mesh>

          {/* Shoulder MG90S Metal-Gear Servo */}
          <ServoMotor
            position={[0, 0, 0]}
            rotation={[0, 0, -sign * (Math.PI / 2)]}
            scale={0.72}
            highlighted={armStyle.highlighted}
            dimmed={armStyle.dimmed}
            opacity={armStyle.opacity}
            transparent={armStyle.transparent}
          />
        </group>
      )}

      {/* Articulated Shoulder Joint */}
      <group ref={shoulderJointRef}>
        {armStyle.visible && (
          <group
            onClick={(e) => {
              e.stopPropagation();
              onSelect('robotic-arms');
            }}
          >
            {/* Shoulder anodized aluminum U-bracket yoke & hex joint axle */}
            <mesh position={[sign * 0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.056, 0.056, 0.065, 20]} />
              <meshStandardMaterial
                color="#1e293b"
                roughness={0.42}
                metalness={0.45}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
                transparent={armStyle.transparent}
                opacity={armStyle.opacity}
              />
            </mesh>
            {/* Visible cyan joint axis cap */}
            <mesh position={[sign * 0.095, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.028, 0.028, 0.012, 16]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#38bdf8"
                emissiveIntensity={0.65}
                roughness={0.25}
              />
            </mesh>

            {/* Upper Arm Matte-White Sculpted Structural Shroud + Aluminum Core */}
            <mesh position={[sign * 0.06, -0.145, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.095, 0.24, 0.115]} />
              <meshPhysicalMaterial
                color="#f1f5f9"
                roughness={0.42}
                metalness={0.08}
                clearcoat={0.25}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
                transparent={armStyle.transparent}
                opacity={armStyle.opacity}
              />
            </mesh>
            {/* Anodized aluminum structural side spar */}
            <mesh position={[sign * 0.11, -0.145, 0]} castShadow>
              <boxGeometry args={[0.018, 0.25, 0.065]} />
              <meshStandardMaterial
                color="#cbd5e1"
                roughness={0.26}
                metalness={0.88}
                transparent={armStyle.transparent}
                opacity={armStyle.opacity}
              />
            </mesh>

            {/* Flexible Braided Servo Cable Loop over Elbow */}
            <mesh geometry={elbowCableGeo}>
              <meshStandardMaterial
                color="#0f172a"
                roughness={0.75}
                metalness={0.15}
                transparent={armStyle.transparent}
                opacity={armStyle.opacity}
              />
            </mesh>

            {/* Elbow MG90S Servo */}
            <ServoMotor
              position={[sign * 0.055, -0.27, 0]}
              rotation={[0, 0, sign * (Math.PI / 2)]}
              scale={0.66}
              highlighted={armStyle.highlighted}
              dimmed={armStyle.dimmed}
              opacity={armStyle.opacity}
              transparent={armStyle.transparent}
            />
          </group>
        )}

        {/* Articulated Elbow Joint */}
        <group ref={elbowJointRef} position={[sign * 0.06, -0.27, 0]}>
          {armStyle.visible && (
            <group
              onClick={(e) => {
                e.stopPropagation();
                onSelect('robotic-arms');
              }}
            >
              {/* Elbow aluminum clevis & visible pivot bolt */}
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.048, 0.048, 0.095, 18]} />
                <meshStandardMaterial
                  color="#334155"
                  roughness={0.38}
                  metalness={0.65}
                  emissive={emissive}
                  emissiveIntensity={emissiveIntensity}
                  transparent={armStyle.transparent}
                  opacity={armStyle.opacity}
                />
              </mesh>
              <mesh position={[sign * 0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.02, 0.02, 0.014, 6]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.92} />
              </mesh>

              {/* Forearm Structural Link */}
              <mesh position={[0, -0.125, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.088, 0.21, 0.102]} />
                <meshPhysicalMaterial
                  color="#f1f5f9"
                  roughness={0.44}
                  metalness={0.08}
                  clearcoat={0.25}
                  emissive={emissive}
                  emissiveIntensity={emissiveIntensity}
                  transparent={armStyle.transparent}
                  opacity={armStyle.opacity}
                />
              </mesh>
              {/* Forearm dark graphite trim stripe */}
              <mesh position={[0, -0.125, 0.052]}>
                <boxGeometry args={[0.045, 0.15, 0.008]} />
                <meshStandardMaterial
                  color="#1e293b"
                  roughness={0.48}
                  transparent={armStyle.transparent}
                  opacity={armStyle.opacity}
                />
              </mesh>

              {/* Wrist Rotation Micro Servo */}
              <ServoMotor
                position={[0, -0.22, 0]}
                rotation={[Math.PI, 0, 0]}
                scale={0.54}
                highlighted={armStyle.highlighted}
                dimmed={armStyle.dimmed}
                opacity={armStyle.opacity}
                transparent={armStyle.transparent}
              />
            </group>
          )}

          {/* Articulated Wrist Joint & Layer 7 Hand Assembly */}
          <group ref={wristJointRef}>
            <group ref={handExplodeRef} position={[0, -0.25, 0]}>
              <RobotHand
                side={side}
                handPoseRef={handPoseRef}
                style={handStyle}
                onSelect={() => onSelect('hand-assemblies')}
              />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

interface RobotArmsProps {
  poseRef: React.MutableRefObject<RobotKinematicPose>;
  explodeCurrentRef: React.MutableRefObject<number>;
  getStyle: (id: ComponentId) => ComponentRenderStyle;
  onSelect: (id: ComponentId) => void;
}

/**
 * Bilateral Articulated Robotic Arms (Layer 6) & Mechanical Hand Assemblies (Layer 7)
 * Total 8 micro servos across Left/Right: 2 Shoulder, 2 Elbow, 2 Wrist, 2 Hand Gripper.
 */
export const RobotArms: React.FC<RobotArmsProps> = ({
  poseRef,
  explodeCurrentRef,
  getStyle,
  onSelect,
}) => {
  const armStyle = getStyle('robotic-arms');
  const handStyle = getStyle('hand-assemblies');

  return (
    <group name="robot-arms-bilateral">
      <SingleRoboticArm
        side="left"
        poseRef={poseRef}
        explodeCurrentRef={explodeCurrentRef}
        armStyle={armStyle}
        handStyle={handStyle}
        onSelect={onSelect}
      />
      <SingleRoboticArm
        side="right"
        poseRef={poseRef}
        explodeCurrentRef={explodeCurrentRef}
        armStyle={armStyle}
        handStyle={handStyle}
        onSelect={onSelect}
      />
    </group>
  );
};

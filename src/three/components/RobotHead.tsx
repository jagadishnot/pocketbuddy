import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getExplodedOffset,
  type ComponentRenderStyle,
} from '../../engine/explodedLayout';
import type { ComponentId, RobotKinematicPose } from '../../types/robot';
import { CUTAWAY_CLIP_PLANE, createRoundedBoxGeometry } from '../geometryUtils';
import { CameraModule } from './CameraModule';
import { DisplayModule } from './DisplayModule';
import { MicrophoneModule } from './MicrophoneModule';
import { ServoMotor } from './ServoMotors';

interface RobotHeadProps {
  poseRef: React.MutableRefObject<RobotKinematicPose>;
  elapsedRef: React.MutableRefObject<number>;
  explodeCurrentRef: React.MutableRefObject<number>;
  getStyle: (id: ComponentId) => ComponentRenderStyle;
  onSelect: (id: ComponentId) => void;
}

/**
 * Complete Head Assembly containing:
 * - Layer 5: Head Pan/Tilt Gimbal & Neck Servo Assembly (head-servo-assembly)
 * - Layer 3: Sculpted Matte White ABS Head Chassis & Dark Graphite Ear Caps (head-chassis)
 * - Layer 2: 2.6" TFT IPS Face Display & Screen Frame (display-module)
 * - Layer 4: Forehead OV2640 Camera & INMP441 MEMS Mic Array (camera-mic-module)
 */
export const RobotHead: React.FC<RobotHeadProps> = ({
  poseRef,
  elapsedRef,
  explodeCurrentRef,
  getStyle,
  onSelect,
}) => {
  const headPivotRef = useRef<THREE.Group>(null);
  const headChassisGroupRef = useRef<THREE.Group>(null);
  const displayGroupRef = useRef<THREE.Group>(null);
  const camMicGroupRef = useRef<THREE.Group>(null);
  const neckServoGroupRef = useRef<THREE.Group>(null);

  const headShellGeo = useMemo(
    () => createRoundedBoxGeometry(0.88, 0.56, 0.64, 0.14, 0.032, 0.032, 4),
    []
  );
  const earCapGeo = useMemo(
    () => createRoundedBoxGeometry(0.08, 0.24, 0.24, 0.08, 0.015, 0.015, 3),
    []
  );

  useEffect(() => {
    return () => {
      headShellGeo.dispose();
      earCapGeo.dispose();
    };
  }, [headShellGeo, earCapGeo]);

  useFrame(() => {
    const pose = poseRef.current;
    const exp = explodeCurrentRef.current;

    if (headPivotRef.current) {
      headPivotRef.current.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);
    }

    if (neckServoGroupRef.current) {
      const [ox, oy, oz] = getExplodedOffset('head-servo-assembly', exp);
      neckServoGroupRef.current.position.set(ox, 0.87 + oy, oz);
    }

    if (headChassisGroupRef.current) {
      const [ox, oy, oz] = getExplodedOffset('head-chassis', exp);
      headChassisGroupRef.current.position.set(ox, 0.30 + oy, oz);
    }

    if (displayGroupRef.current) {
      const [ox, oy, oz] = getExplodedOffset('display-module', exp);
      displayGroupRef.current.position.set(ox, 0.28 + oy, 0.315 + oz);
    }

    if (camMicGroupRef.current) {
      const [ox, oy, oz] = getExplodedOffset('camera-mic-module', exp);
      camMicGroupRef.current.position.set(ox, 0.53 + oy, 0.295 + oz);
    }
  });

  const headStyle = getStyle('head-chassis');
  const displayStyle = getStyle('display-module');
  const camMicStyle = getStyle('camera-mic-module');
  const neckStyle = getStyle('head-servo-assembly');

  const headClipPlanes = headStyle.useCutawayClip ? [CUTAWAY_CLIP_PLANE] : [];

  return (
    <group name="robot-head-assembly">
      {/* Layer 5: Neck Pan/Tilt Gimbal & MG90S Servo */}
      <group
        ref={neckServoGroupRef}
        position={[0, 0.87, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect('head-servo-assembly');
        }}
      >
        {neckStyle.visible && (
          <group>
            {/* Collar bearing ring seated on top of torso */}
            <mesh position={[0, -0.025, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.20, 0.22, 0.045, 28]} />
              <meshStandardMaterial
                color="#1e293b"
                roughness={0.42}
                metalness={0.45}
                emissive={neckStyle.highlighted ? '#0ea5e9' : '#000000'}
                emissiveIntensity={neckStyle.highlighted ? 0.35 : 0}
                transparent={neckStyle.transparent}
                opacity={neckStyle.opacity}
              />
            </mesh>

            {/* Cyan accent neck status collar ring */}
            <mesh position={[0, -0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.195, 0.009, 10, 32]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#38bdf8"
                emissiveIntensity={0.8}
                roughness={0.2}
                transparent={neckStyle.transparent}
                opacity={neckStyle.opacity}
              />
            </mesh>

            {/* Anodized aluminum CNC U-yoke bracket */}
            <mesh position={[0, 0.035, 0]} castShadow>
              <boxGeometry args={[0.24, 0.022, 0.14]} />
              <meshStandardMaterial
                color="#cbd5e1"
                roughness={0.26}
                metalness={0.86}
                emissive={neckStyle.highlighted ? '#0ea5e9' : '#000000'}
                emissiveIntensity={neckStyle.highlighted ? 0.3 : 0}
                transparent={neckStyle.transparent}
                opacity={neckStyle.opacity}
              />
            </mesh>
            {[-0.11, 0.11].map((xPos, idx) => (
              <mesh key={idx} position={[xPos, 0.095, 0]} castShadow>
                <boxGeometry args={[0.022, 0.12, 0.12]} />
                <meshStandardMaterial
                  color="#cbd5e1"
                  roughness={0.26}
                  metalness={0.86}
                  transparent={neckStyle.transparent}
                  opacity={neckStyle.opacity}
                />
              </mesh>
            ))}

            {/* MG90S Pan/Tilt Neck Servo */}
            <ServoMotor
              position={[0, 0.03, 0]}
              rotation={[0, 0, Math.PI / 2]}
              scale={0.78}
              highlighted={neckStyle.highlighted}
              dimmed={neckStyle.dimmed}
              opacity={neckStyle.opacity}
              transparent={neckStyle.transparent}
            />
          </group>
        )}
      </group>

      {/* Articulated Head Pivot centered at neck gimbal */}
      <group ref={headPivotRef} position={[0, 0.94, 0]}>
        {/* Layer 3: Matte White ABS Head Chassis & Graphite Side Ear Pods */}
        <group
          ref={headChassisGroupRef}
          position={[0, 0.30, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect('head-chassis');
          }}
        >
          {headStyle.visible && (
            <group>
              {/* Primary sculpted matte-white ABS head enclosure */}
              <mesh geometry={headShellGeo} castShadow receiveShadow>
                <meshPhysicalMaterial
                  key={`head-shell-${headStyle.transparent ? 't' : 'o'}-${headStyle.useCutawayClip ? 'c' : 'n'}`}
                  color="#f1f5f9"
                  roughness={0.44}
                  metalness={0.04}
                  clearcoat={0.28}
                  clearcoatRoughness={0.38}
                  emissive={headStyle.highlighted ? '#0ea5e9' : '#000000'}
                  emissiveIntensity={headStyle.highlighted ? 0.25 : 0}
                  transparent={headStyle.transparent}
                  opacity={headStyle.opacity}
                  depthWrite={!headStyle.transparent}
                  clippingPlanes={headClipPlanes}
                  clipShadows
                  side={headStyle.useCutawayClip ? THREE.DoubleSide : THREE.FrontSide}
                />
              </mesh>

              {/* Recessed front visor surround trim */}
              <mesh position={[0, -0.02, 0.302]}>
                <boxGeometry args={[0.76, 0.45, 0.03]} />
                <meshStandardMaterial
                  color="#0f172a"
                  roughness={0.35}
                  metalness={0.3}
                  transparent={headStyle.transparent}
                  opacity={headStyle.opacity}
                  clippingPlanes={headClipPlanes}
                />
              </mesh>

              {/* Left & Right Dark Graphite Ear Caps with Cyan Accent Rings & Acoustic Louvers */}
              {[-0.45, 0.45].map((xPos, idx) => (
                <group key={idx} position={[xPos, 0.0, 0.0]}>
                  <mesh geometry={earCapGeo} castShadow receiveShadow>
                    <meshStandardMaterial
                      color="#1e293b"
                      roughness={0.48}
                      metalness={0.28}
                      emissive={headStyle.highlighted ? '#0ea5e9' : '#000000'}
                      emissiveIntensity={headStyle.highlighted ? 0.3 : 0}
                      transparent={headStyle.transparent}
                      opacity={headStyle.opacity}
                      clippingPlanes={headClipPlanes}
                    />
                  </mesh>
                  {/* Machined aluminum accent bezel on ear pod */}
                  <mesh
                    position={[xPos > 0 ? 0.042 : -0.042, 0, 0]}
                    rotation={[0, Math.PI / 2, 0]}
                  >
                    <torusGeometry args={[0.072, 0.008, 10, 24]} />
                    <meshStandardMaterial
                      color="#38bdf8"
                      emissive="#38bdf8"
                      emissiveIntensity={0.65}
                      roughness={0.2}
                      transparent={headStyle.transparent}
                      opacity={headStyle.opacity}
                      clippingPlanes={headClipPlanes}
                    />
                  </mesh>
                  {/* Side acoustic speaker grille slots */}
                  {[-0.035, 0, 0.035].map((zOff, sIdx) => (
                    <mesh
                      key={sIdx}
                      position={[xPos > 0 ? 0.041 : -0.041, -0.01, zOff]}
                    >
                      <boxGeometry args={[0.008, 0.085, 0.012]} />
                      <meshStandardMaterial
                        color="#020617"
                        roughness={0.8}
                        transparent={headStyle.transparent}
                        opacity={headStyle.opacity}
                        clippingPlanes={headClipPlanes}
                      />
                    </mesh>
                  ))}
                </group>
              ))}

              {/* Subtle Top Capacitive Touch Zone Trim Ring */}
              <mesh position={[0, 0.282, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.11, 0.128, 32]} />
                <meshStandardMaterial
                  color="#94a3b8"
                  roughness={0.35}
                  metalness={0.75}
                  transparent={headStyle.transparent}
                  opacity={headStyle.opacity}
                  clippingPlanes={headClipPlanes}
                />
              </mesh>
            </group>
          )}
        </group>

        {/* Layer 2: 2.6" TFT IPS Display & Animated Face */}
        <group ref={displayGroupRef} position={[0, 0.28, 0.315]}>
          <DisplayModule
            poseRef={poseRef}
            elapsedRef={elapsedRef}
            style={displayStyle}
            onSelect={() => onSelect('display-module')}
          />
        </group>

        {/* Layer 4: Forehead Camera & Dual Acoustic MEMS Mic Array */}
        <group ref={camMicGroupRef} position={[0, 0.53, 0.295]}>
          <CameraModule
            style={camMicStyle}
            onSelect={() => onSelect('camera-mic-module')}
          />
          <group position={[-0.19, 0.0, -0.01]}>
            <MicrophoneModule
              style={camMicStyle}
              onSelect={() => onSelect('camera-mic-module')}
            />
          </group>
          <group position={[0.19, 0.0, -0.01]}>
            <MicrophoneModule
              style={camMicStyle}
              onSelect={() => onSelect('camera-mic-module')}
            />
          </group>
        </group>
      </group>
    </group>
  );
};

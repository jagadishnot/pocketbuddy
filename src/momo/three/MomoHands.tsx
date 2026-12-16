import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MomoAnimationState } from '../types';
import { MOMO_PALETTE } from './MomoMaterials';

interface MomoHandsProps {
  side: 'left' | 'right';
  animStateRef: React.MutableRefObject<MomoAnimationState>;
}

interface FingerConfig {
  id: 'index' | 'middle' | 'ring' | 'pinky';
  xBase: number;
  yBase: number;
  zBase: number;
  splayBase: number;
  radius: number;
  proxLen: number;
  distLen: number;
}

const FINGER_CONFIGS: FingerConfig[] = [
  {
    id: 'index',
    xBase: -0.044,
    yBase: -0.092,
    zBase: 0.014,
    splayBase: -0.22,
    radius: 0.0225,
    proxLen: 0.011,
    distLen: 0.01,
  },
  {
    id: 'middle',
    xBase: -0.015,
    yBase: -0.098,
    zBase: 0.016,
    splayBase: -0.07,
    radius: 0.0235,
    proxLen: 0.013,
    distLen: 0.011,
  },
  {
    id: 'ring',
    xBase: 0.016,
    yBase: -0.096,
    zBase: 0.014,
    splayBase: 0.08,
    radius: 0.0225,
    proxLen: 0.012,
    distLen: 0.01,
  },
  {
    id: 'pinky',
    xBase: 0.043,
    yBase: -0.086,
    zBase: 0.008,
    splayBase: 0.24,
    radius: 0.02,
    proxLen: 0.009,
    distLen: 0.0085,
  },
];

/**
 * Cute Monkey-Inspired Companion Mitten Paws:
 * - Rounded dark-charcoal mitten shell tucking seamlessly into white forearm cuff (concealed mechanical joint)
 * - Plump rounded palm + 4 short rounded stubby fingers + 1 small rounded thumb
 * - Soft tactile pink palm, thumb, and fingertip pads clearly visible from the front
 */
export const MomoHands: React.FC<MomoHandsProps> = ({ side, animStateRef }) => {
  const thumbBaseRef = useRef<THREE.Group>(null);
  const thumbTipRef = useRef<THREE.Group>(null);

  const fingerBaseRefs = useRef<(THREE.Group | null)[]>([null, null, null, null]);
  const fingerTipRefs = useRef<(THREE.Group | null)[]>([null, null, null, null]);

  const heldOrbRef = useRef<THREE.Group>(null);
  const heldOrbScaleRef = useRef(0);

  const mirror = side === 'right' ? 1 : -1;

  const materials = useMemo(() => {
    const darkPawShell = new THREE.MeshPhysicalMaterial({
      color: MOMO_PALETTE.pawDarkShell,
      roughness: 0.4,
      metalness: 0.05,
      clearcoat: 0.28,
      clearcoatRoughness: 0.32,
    });
    const wristSeal = new THREE.MeshPhysicalMaterial({
      color: MOMO_PALETTE.pawDarkShell,
      roughness: 0.46,
      metalness: 0.04,
      clearcoat: 0.22,
    });
    const padCushion = new THREE.MeshPhysicalMaterial({
      color: MOMO_PALETTE.pawPadPink,
      roughness: 0.48,
      metalness: 0.02,
      clearcoat: 0.16,
      sheen: 0.38,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(MOMO_PALETTE.pawPadCoral),
    });
    return { darkPawShell, wristSeal, padCushion };
  }, []);

  useEffect(() => {
    return () => {
      materials.darkPawShell.dispose();
      materials.wristSeal.dispose();
      materials.padCushion.dispose();
    };
  }, [materials]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const arm = side === 'right' ? animStateRef.current.rightArm : animStateRef.current.leftArm;
    const hand = arm.hand;
    const activeGesture = animStateRef.current.activeGesture;

    const thumbOppose = hand.thumbOppose ?? 0.45;
    const curls = [
      hand.indexCurl,
      hand.middleCurl,
      hand.ringCurl ?? hand.middleCurl,
      hand.pinkyCurl ?? Math.min(1, (hand.ringCurl ?? hand.middleCurl) + 0.04),
    ];

    if (thumbBaseRef.current) {
      const abductAngle = 0.78 - thumbOppose * 0.72;
      thumbBaseRef.current.rotation.z = -mirror * abductAngle;
      thumbBaseRef.current.rotation.x = -(0.12 + hand.thumbCurl * 0.58);
      thumbBaseRef.current.rotation.y = mirror * (0.24 + thumbOppose * 0.42);
    }
    if (thumbTipRef.current) {
      thumbTipRef.current.rotation.x = -(0.1 + hand.thumbCurl * 0.54);
    }

    for (let i = 0; i < FINGER_CONFIGS.length; i++) {
      const cfg = FINGER_CONFIGS[i];
      const curl = curls[i];
      const base = fingerBaseRefs.current[i];
      const tip = fingerTipRefs.current[i];

      if (base) {
        base.rotation.x = -(0.14 + curl * 0.88);
        base.rotation.z = mirror * (cfg.splayBase * (0.7 + hand.spread * 0.85));
      }
      if (tip) {
        tip.rotation.x = -(0.14 + curl * 0.74);
      }
    }

    if (heldOrbRef.current) {
      const shouldHold = side === 'right' && activeGesture === 'holding_object';
      const targetScale = shouldHold ? 1 : 0;
      heldOrbScaleRef.current = THREE.MathUtils.damp(heldOrbScaleRef.current, targetScale, 9, dt);
      const s = heldOrbScaleRef.current;
      heldOrbRef.current.visible = s > 0.02;
      heldOrbRef.current.scale.setScalar(s);
      if (s > 0.02) {
        heldOrbRef.current.rotation.y = state.clock.elapsedTime * 1.8;
      }
    }
  });

  return (
    <group name={`momo-paw-${side}`}>
      {/* Concealed Smooth Wrist Transition Seating Cleanly Inside Forearm Cuff */}
      <mesh position={[0, -0.008, 0]} scale={[1.02, 0.78, 0.94]} material={materials.wristSeal}>
        <sphereGeometry args={[0.052, 22, 16]} />
      </mesh>

      {/* Smooth Dark-Charcoal Wrist-to-Palm Cushion */}
      <mesh position={[0, -0.024, 0.002]} scale={[1.14, 0.86, 0.92]} castShadow material={materials.darkPawShell}>
        <sphereGeometry args={[0.056, 22, 18]} />
      </mesh>

      {/* Plump Chubby Rounded Paw Palm */}
      <mesh
        position={[0, -0.06, 0.004]}
        scale={[1.26, 0.98, 0.88]}
        castShadow
        receiveShadow
        material={materials.darkPawShell}
      >
        <sphereGeometry args={[0.069, 28, 22]} />
      </mesh>

      {/* Smooth Rounded Back-of-Paw Cushion */}
      <mesh
        position={[0, -0.062, -0.012]}
        scale={[1.16, 0.92, 0.68]}
        castShadow
        material={materials.darkPawShell}
      >
        <sphereGeometry args={[0.067, 24, 18]} />
      </mesh>

      {/* Concealed Knuckle & Thumb-Base Bridges */}
      <mesh
        position={[0, -0.09, 0.008]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[0.86, 1.0, 0.86]}
        castShadow
        material={materials.darkPawShell}
      >
        <capsuleGeometry args={[0.032, 0.072, 10, 20]} />
      </mesh>
      <mesh
        position={[-mirror * 0.06, -0.054, 0.015]}
        scale={[0.96, 1.0, 0.88]}
        castShadow
        material={materials.darkPawShell}
      >
        <sphereGeometry args={[0.034, 18, 16]} />
      </mesh>

      {/* Soft Pink Tactile Bean-Shaped Palm Pad */}
      <group position={[0, -0.061, 0.054]}>
        <mesh scale={[1.08, 0.9, 0.4]} material={materials.padCushion}>
          <sphereGeometry args={[0.045, 24, 18]} />
        </mesh>
        <mesh position={[-0.018, 0.014, -0.001]} scale={[0.94, 0.86, 0.4]} material={materials.padCushion}>
          <sphereGeometry args={[0.022, 16, 14]} />
        </mesh>
        <mesh position={[0.018, 0.014, -0.001]} scale={[0.94, 0.86, 0.4]} material={materials.padCushion}>
          <sphereGeometry args={[0.022, 16, 14]} />
        </mesh>
      </group>

      {/* Chubby Small Thumb + Soft Pink Thumb Pad */}
      <group
        ref={thumbBaseRef}
        position={[-mirror * 0.067, -0.05, 0.022]}
        name={`momo-paw-${side}-thumb`}
      >
        <mesh castShadow material={materials.darkPawShell}>
          <sphereGeometry args={[0.024, 16, 14]} />
        </mesh>
        <mesh position={[0, -0.014, 0]} castShadow material={materials.darkPawShell}>
          <capsuleGeometry args={[0.022, 0.011, 10, 16]} />
        </mesh>
        <group ref={thumbTipRef} position={[0, -0.024, 0]}>
          <mesh position={[0, -0.01, 0]} castShadow material={materials.darkPawShell}>
            <capsuleGeometry args={[0.02, 0.009, 10, 16]} />
          </mesh>
          <mesh
            position={[0, -0.013, 0.015]}
            scale={[1.06, 1.1, 0.48]}
            material={materials.padCushion}
          >
            <sphereGeometry args={[0.0155, 16, 14]} />
          </mesh>
        </group>
      </group>

      {/* Four Short Plump Stubby Rounded Toe-Bean Fingers */}
      {FINGER_CONFIGS.map((cfg, idx) => (
        <group
          key={cfg.id}
          ref={(el) => {
            fingerBaseRefs.current[idx] = el;
          }}
          position={[mirror * cfg.xBase, cfg.yBase, cfg.zBase]}
          name={`momo-paw-${side}-${cfg.id}`}
        >
          <mesh castShadow material={materials.darkPawShell}>
            <sphereGeometry args={[cfg.radius * 1.05, 16, 14]} />
          </mesh>
          <mesh position={[0, -cfg.proxLen * 0.65, 0]} castShadow material={materials.darkPawShell}>
            <capsuleGeometry args={[cfg.radius, cfg.proxLen, 10, 16]} />
          </mesh>

          <group
            ref={(el) => {
              fingerTipRefs.current[idx] = el;
            }}
            position={[0, -cfg.proxLen * 1.25, 0]}
          >
            <mesh position={[0, -cfg.distLen * 0.58, 0]} castShadow material={materials.darkPawShell}>
              <capsuleGeometry args={[cfg.radius * 0.94, cfg.distLen, 10, 16]} />
            </mesh>
            <mesh
              position={[0, -cfg.distLen * 0.88, cfg.radius * 0.78]}
              scale={[1.04, 1.04, 0.45]}
              material={materials.padCushion}
            >
              <sphereGeometry args={[cfg.radius * 0.72, 16, 14]} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Glowing Mini Star-Orb Prop (Visible Only During "Holding a Small Object") */}
      {side === 'right' && (
        <group ref={heldOrbRef} position={[0, -0.078, 0.088]} visible={false}>
          <mesh castShadow>
            <icosahedronGeometry args={[0.044, 2]} />
            <meshPhysicalMaterial
              color="#fde68a"
              emissive="#f59e0b"
              emissiveIntensity={0.65}
              roughness={0.2}
              metalness={0.15}
              clearcoat={0.9}
            />
          </mesh>
          <mesh rotation={[Math.PI / 3, 0.4, 0]}>
            <torusGeometry args={[0.056, 0.0055, 10, 28]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={1.25}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};

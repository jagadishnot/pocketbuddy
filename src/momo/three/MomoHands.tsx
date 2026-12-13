import React, { useMemo, useRef } from 'react';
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
  /** Horizontal offset along the curved knuckle arch (in right-paw local X; mirrored for left) */
  xBase: number;
  yBase: number;
  zBase: number;
  /** Slight outward fan splay angle */
  splayBase: number;
  radius: number;
  proxLen: number;
  distLen: number;
}

const FINGER_CONFIGS: FingerConfig[] = [
  {
    id: 'index',
    xBase: -0.044,
    yBase: -0.109,
    zBase: 0.015,
    splayBase: -0.14,
    radius: 0.0195,
    proxLen: 0.018,
    distLen: 0.014,
  },
  {
    id: 'middle',
    xBase: -0.015,
    yBase: -0.115,
    zBase: 0.018,
    splayBase: -0.04,
    radius: 0.0205,
    proxLen: 0.021,
    distLen: 0.015,
  },
  {
    id: 'ring',
    xBase: 0.015,
    yBase: -0.113,
    zBase: 0.015,
    splayBase: 0.05,
    radius: 0.0195,
    proxLen: 0.019,
    distLen: 0.014,
  },
  {
    id: 'pinky',
    xBase: 0.043,
    yBase: -0.103,
    zBase: 0.009,
    splayBase: 0.16,
    radius: 0.0175,
    proxLen: 0.015,
    distLen: 0.012,
  },
];

const FINGER_GROOVE_X = [-0.0295, 0.0, 0.0295] as const;

/**
 * Extremely cute baby-monkey robotic paws:
 * - Soft, slightly oversized plush mitten-like pearl-white outer shell
 * - Rounded warm-copper wrist cuff with soft bead collars
 * - Four short, stubby 2-segment articulated fingers + one short opposable thumb
 * - Concealed servo joints hidden smoothly inside rounded pearl-white surfaces
 * - Soft coral-pink silicone central oval palm pad, 4 circular fingertip pads, and thumb pad
 * - Subtle sculpted dorsal/knuckle grooves between fingers
 * - Gentle natural inward curve when idle, plus optional glowing mini-orb during holding_object
 */
export const MomoHands: React.FC<MomoHandsProps> = ({ side, animStateRef }) => {
  const thumbBaseRef = useRef<THREE.Group>(null);
  const thumbTipRef = useRef<THREE.Group>(null);

  const fingerBaseRefs = useRef<(THREE.Group | null)[]>([null, null, null, null]);
  const fingerTipRefs = useRef<(THREE.Group | null)[]>([null, null, null, null]);

  const heldOrbRef = useRef<THREE.Group>(null);
  const heldOrbScaleRef = useRef(0);

  const mirror = side === 'right' ? 1 : -1;

  // Shared memoized PBR materials for crisp roughness contrast & zero per-frame allocations
  const materials = useMemo(() => {
    const pearlShell = new THREE.MeshPhysicalMaterial({
      color: MOMO_PALETTE.pearlWhite,
      roughness: 0.25,
      metalness: 0.02,
      clearcoat: 0.56,
      clearcoatRoughness: 0.22,
    });
    const grooveContour = new THREE.MeshStandardMaterial({
      color: MOMO_PALETTE.pawGroove,
      roughness: 0.48,
      metalness: 0.02,
    });
    const pinkSilicone = new THREE.MeshPhysicalMaterial({
      color: MOMO_PALETTE.pawPadPink,
      roughness: 0.64,
      metalness: 0.0,
      clearcoat: 0.08,
      sheen: 0.45,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color('#ffe0ea'),
    });
    const coralPadRim = new THREE.MeshStandardMaterial({
      color: MOMO_PALETTE.pawPadCoral,
      roughness: 0.68,
      metalness: 0.0,
    });
    const copperCuff = new THREE.MeshStandardMaterial({
      color: MOMO_PALETTE.warmCopper,
      roughness: 0.24,
      metalness: 0.88,
    });
    return { pearlShell, grooveContour, pinkSilicone, coralPadRim, copperCuff };
  }, []);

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

    // Opposable thumb: negative X curls forward (+Z) over pink palm pad; Z abducts/opposes cleanly
    if (thumbBaseRef.current) {
      const abductAngle = 0.72 - thumbOppose * 0.78;
      thumbBaseRef.current.rotation.z = -mirror * abductAngle;
      thumbBaseRef.current.rotation.x = -(0.14 + hand.thumbCurl * 0.62);
      thumbBaseRef.current.rotation.y = mirror * (0.28 + thumbOppose * 0.48);
    }
    if (thumbTipRef.current) {
      thumbTipRef.current.rotation.x = -(0.12 + hand.thumbCurl * 0.58);
    }

    // 4 short stubby articulated fingers: negative X curls inward toward the +Z pink palm pad
    for (let i = 0; i < FINGER_CONFIGS.length; i++) {
      const cfg = FINGER_CONFIGS[i];
      const curl = curls[i];
      const base = fingerBaseRefs.current[i];
      const tip = fingerTipRefs.current[i];

      if (base) {
        base.rotation.x = -(0.14 + curl * 0.92);
        base.rotation.z = mirror * (cfg.splayBase * (0.65 + hand.spread * 0.95));
      }
      if (tip) {
        tip.rotation.x = -(0.16 + curl * 0.78);
      }
    }

    // Cute miniature glowing companion orb appears only during holding_object on the right paw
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
      {/* Smooth Warm-Copper Wrist Cuff with Rounded Bead Collars (Concealed Wrist Joint) */}
      <group position={[0, -0.006, 0]}>
        <mesh castShadow material={materials.copperCuff}>
          <cylinderGeometry args={[0.052, 0.05, 0.028, 24]} />
        </mesh>
        <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.copperCuff}>
          <torusGeometry args={[0.051, 0.0065, 12, 24]} />
        </mesh>
        <mesh position={[0, -0.012, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.copperCuff}>
          <torusGeometry args={[0.05, 0.0065, 12, 24]} />
        </mesh>
      </group>

      {/* Smooth Pearl-White Wrist-to-Palm Cushion Bridge */}
      <mesh position={[0, -0.032, 0.002]} scale={[1.1, 0.85, 0.88]} castShadow material={materials.pearlShell}>
        <sphereGeometry args={[0.056, 22, 18]} />
      </mesh>

      {/* Slightly Oversized Plush Mitten-Like Palm (Pearl-White Shell) */}
      <mesh
        position={[0, -0.072, 0.004]}
        scale={[1.28, 1.04, 0.78]}
        castShadow
        receiveShadow
        material={materials.pearlShell}
      >
        <sphereGeometry args={[0.07, 28, 22]} />
      </mesh>

      {/* Rounded Dorsal Back-of-Paw Dome (Soft Plush Silhouette from Side & Rear Views) */}
      <mesh
        position={[0, -0.076, -0.012]}
        scale={[1.18, 0.96, 0.62]}
        castShadow
        material={materials.pearlShell}
      >
        <sphereGeometry args={[0.068, 24, 18]} />
      </mesh>

      {/* Rounded Knuckle Cushion Ridge (Visually Conceals All 4 Finger Servo Pivots) */}
      <mesh
        position={[0, -0.106, 0.008]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[0.85, 1.0, 0.82]}
        castShadow
        material={materials.pearlShell}
      >
        <capsuleGeometry args={[0.032, 0.074, 10, 20]} />
      </mesh>

      {/* Soft Medial Thumb-Base Cushion (Conceals Thumb Servo Pivot Smoothly) */}
      <mesh
        position={[-mirror * 0.06, -0.066, 0.016]}
        scale={[0.92, 1.0, 0.86]}
        castShadow
        material={materials.pearlShell}
      >
        <sphereGeometry args={[0.034, 18, 16]} />
      </mesh>

      {/* Subtle Sculpted Finger-Divider Grooves (Visible from Front, Side & Rear) */}
      {FINGER_GROOVE_X.map((gx, idx) => (
        <mesh
          key={`groove-${idx}`}
          position={[mirror * gx, -0.106, -0.012]}
          rotation={[0.24, 0, 0]}
          material={materials.grooveContour}
        >
          <capsuleGeometry args={[0.0038, 0.024, 6, 10]} />
        </mesh>
      ))}

      {/* Large Central Oval Soft Pink Silicone Palm Pad + Subtle Bean Cushion Lobes */}
      <group position={[0, -0.072, 0.049]}>
        {/* Subtle coral edge backing for soft plush depth */}
        <mesh position={[0, 0, -0.003]} scale={[1.12, 0.96, 0.34]} material={materials.coralPadRim}>
          <sphereGeometry args={[0.052, 22, 18]} />
        </mesh>
        {/* Main central oval pink silicone palm pad */}
        <mesh scale={[1.06, 0.91, 0.36]} material={materials.pinkSilicone}>
          <sphereGeometry args={[0.05, 24, 18]} />
        </mesh>
        {/* Cute plush upper cheek lobes giving soft baby-paw silhouette */}
        <mesh position={[-0.022, 0.016, -0.001]} scale={[0.95, 0.85, 0.36]} material={materials.pinkSilicone}>
          <sphereGeometry args={[0.024, 16, 14]} />
        </mesh>
        <mesh position={[0.022, 0.016, -0.001]} scale={[0.95, 0.85, 0.36]} material={materials.pinkSilicone}>
          <sphereGeometry args={[0.024, 16, 14]} />
        </mesh>
      </group>

      {/* Short Opposable Baby-Monkey Thumb (2-Segment Concealed Joint + Separate Pink Thumb Pad) */}
      <group
        ref={thumbBaseRef}
        position={[-mirror * 0.068, -0.062, 0.024]}
        name={`momo-paw-${side}-thumb`}
      >
        {/* Concealed rounded base dome (matches pearl shell, zero exposed hardware) */}
        <mesh castShadow material={materials.pearlShell}>
          <sphereGeometry args={[0.023, 16, 14]} />
        </mesh>
        {/* Short chubby proximal thumb segment */}
        <mesh position={[0, -0.018, 0]} castShadow material={materials.pearlShell}>
          <capsuleGeometry args={[0.021, 0.016, 10, 16]} />
        </mesh>

        {/* Articulated Distal Thumb Tip (Concealed Joint + Separate Pink Silicone Thumb Pad) */}
        <group ref={thumbTipRef} position={[0, -0.032, 0]}>
          <mesh position={[0, -0.012, 0]} castShadow material={materials.pearlShell}>
            <capsuleGeometry args={[0.0195, 0.012, 10, 16]} />
          </mesh>
          {/* Separate Pink Silicone Thumb Pad */}
          <mesh
            position={[0, -0.016, 0.015]}
            scale={[0.95, 1.1, 0.42]}
            material={materials.pinkSilicone}
          >
            <sphereGeometry args={[0.0155, 16, 14]} />
          </mesh>
        </group>
      </group>

      {/* Four Short, Stubby Rounded Fingers (Articulated 2-Segment, Concealed Joints, Circular Pink Tip Pads) */}
      {FINGER_CONFIGS.map((cfg, idx) => (
        <group
          key={cfg.id}
          ref={(el) => {
            fingerBaseRefs.current[idx] = el;
          }}
          position={[mirror * cfg.xBase, cfg.yBase, cfg.zBase]}
          name={`momo-paw-${side}-${cfg.id}`}
        >
          {/* Concealed spherical knuckle sleeve (smooth pearl-white, zero exposed servos) */}
          <mesh castShadow material={materials.pearlShell}>
            <sphereGeometry args={[cfg.radius * 1.04, 16, 14]} />
          </mesh>
          {/* Short stubby proximal segment */}
          <mesh position={[0, -cfg.proxLen * 0.72, 0]} castShadow material={materials.pearlShell}>
            <capsuleGeometry args={[cfg.radius, cfg.proxLen, 10, 16]} />
          </mesh>

          {/* Articulated Distal Rounded Fingertip + Circular Pink Silicone Pad */}
          <group
            ref={(el) => {
              fingerTipRefs.current[idx] = el;
            }}
            position={[0, -cfg.proxLen * 1.35, 0]}
          >
            <mesh position={[0, -cfg.distLen * 0.65, 0]} castShadow material={materials.pearlShell}>
              <capsuleGeometry args={[cfg.radius * 0.94, cfg.distLen, 10, 16]} />
            </mesh>
            {/* Tiny Rounded Circular Pink Silicone Fingertip Pad */}
            <mesh
              position={[0, -cfg.distLen * 0.95, cfg.radius * 0.74]}
              scale={[1.0, 1.0, 0.44]}
              material={materials.pinkSilicone}
            >
              <sphereGeometry args={[cfg.radius * 0.72, 16, 14]} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Cute Miniature Glowing Star-Orb Prop (Visible Only During "Holding a Small Object" Gesture) */}
      {side === 'right' && (
        <group ref={heldOrbRef} position={[0, -0.09, 0.088]} visible={false}>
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

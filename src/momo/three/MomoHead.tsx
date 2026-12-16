import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MomoAnimationState } from '../types';
import { MomoFace } from './MomoFace';
import { createBrushedCopperTexture, MOMO_PALETTE } from './MomoMaterials';

interface MomoHeadProps {
  animStateRef: React.MutableRefObject<MomoAnimationState>;
  elapsedRef: React.MutableRefObject<number>;
  explodeRef: React.MutableRefObject<number>;
  transparentShell: boolean;
  onHeadPat: () => void;
  onPatCheek?: () => void;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createRoundedRectPath(width: number, height: number, radius: number): THREE.Path {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const p = new THREE.Path();
  p.moveTo(-hw + r, -hh);
  p.lineTo(hw - r, -hh);
  p.quadraticCurveTo(hw, -hh, hw, -hh + r);
  p.lineTo(hw, hh - r);
  p.quadraticCurveTo(hw, hh, hw - r, hh);
  p.lineTo(-hw + r, hh);
  p.quadraticCurveTo(-hw, hh, -hw, hh - r);
  p.lineTo(-hw, -hh + r);
  p.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return p;
}

/**
 * Reference-Matched Compact Companion Head (~55 mm H × ~90 mm W, Y = 0.87..1.58):
 * - Large, plump rounded-rectangular pearl-white shell (~1.37:1 wider than torso belly)
 * - Glossy black OLED face framed by thin metallic copper inner bezel
 * - Large circular headphone-style side ear modules (pearl-white cap + copper trim ring)
 * - Sculpted dual-lobe top decorative hair tuft (plump pearl-white curl + warm-copper bud)
 * - Sleek matte dark-charcoal neck collar tucking head close to torso
 */
export const MomoHead: React.FC<MomoHeadProps> = ({
  animStateRef,
  elapsedRef,
  explodeRef,
  transparentShell,
  onHeadPat,
  onPatCheek,
}) => {
  const headPivotRef = useRef<THREE.Group>(null);
  const neckCollarRef = useRef<THREE.Mesh>(null);
  const hairGroupRef = useRef<THREE.Group>(null);
  const leftModuleRef = useRef<THREE.Group>(null);
  const rightModuleRef = useRef<THREE.Group>(null);
  const shellGroupRef = useRef<THREE.Group>(null);

  const copperBump = useMemo(() => createBrushedCopperTexture(), []);

  // Plump rounded-rectangular cranium shell (~1.05 W × 0.71 H × 0.80 D)
  const headShellGeo = useMemo(() => {
    const shape = createRoundedRectShape(0.73, 0.39, 0.13);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.16,
      bevelSegments: 12,
      curveSegments: 24,
    });
    geo.center();
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Thin metallic brushed-copper bezel framing the oversized glossy OLED screen
  const faceBezelGeo = useMemo(() => {
    const outer = createRoundedRectShape(0.905, 0.575, 0.145);
    const inner = createRoundedRectPath(0.845, 0.515, 0.122);
    outer.holes.push(inner);
    const geo = new THREE.ExtrudeGeometry(outer, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 4,
      curveSegments: 24,
    });
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Glossy obsidian backing frame behind bezel/screen
  const backingGeo = useMemo(() => {
    const shape = createRoundedRectShape(0.86, 0.53, 0.125);
    return new THREE.ShapeGeometry(shape, 20);
  }, []);

  // Smooth matte dark-charcoal neck collar seamlessly uniting torso shoulders & head base
  const neckCollarGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.228, 0.0),
      new THREE.Vector2(0.226, 0.032),
      new THREE.Vector2(0.205, 0.072),
      new THREE.Vector2(0.194, 0.105),
      new THREE.Vector2(0.0, 0.105),
    ];
    const geo = new THREE.LatheGeometry(pts, 36);
    geo.scale(1.0, 1.0, 0.84);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Procedural signature 5-strand rounded-tip hair tuft: soft central tuft + 2 smaller side tufts + layered silver shading
  const hairStrands = useMemo(() => {
    const buildFeatherStrand = (
      pts: THREE.Vector3[],
      radiusX: number,
      radiusZ: number,
      tubularSegs = 28,
      radialSegs = 20
    ): THREE.BufferGeometry => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const positions: number[] = [];
      const indices: number[] = [];
      const refAxis = new THREE.Vector3(0, 0, 1);
      const tangent = new THREE.Vector3();
      const right = new THREE.Vector3();
      const forward = new THREE.Vector3();
      const vertex = new THREE.Vector3();

      for (let i = 0; i <= tubularSegs; i++) {
        const u = i / tubularSegs;
        const center = curve.getPointAt(u);
        curve.getTangentAt(u, tangent).normalize();

        if (Math.abs(tangent.dot(refAxis)) > 0.94) {
          right.set(1, 0, 0).cross(tangent).normalize();
        } else {
          right.copy(refAxis).cross(tangent).normalize();
        }
        forward.copy(tangent).cross(right).normalize();

        // Fluffy rounded organic profile with strictly rounded hemispherical dome tip (never sharp/pointed)
        let profile: number;
        if (u <= 0.22) {
          profile = 0.78 + 0.22 * Math.sin((u / 0.22) * (Math.PI / 2));
        } else if (u <= 0.78) {
          profile = 1.0 - 0.34 * ((u - 0.22) / 0.56);
        } else {
          const tipU = (u - 0.78) / 0.22;
          profile = 0.66 * Math.sqrt(Math.max(0.0001, 1 - tipU * tipU));
        }

        const rx = radiusX * profile;
        const rz = radiusZ * profile;

        for (let j = 0; j <= radialSegs; j++) {
          const theta = (j / radialSegs) * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);
          vertex
            .copy(center)
            .addScaledVector(right, cosT * rx)
            .addScaledVector(forward, sinT * rz);
          positions.push(vertex.x, vertex.y, vertex.z);
        }
      }

      const stride = radialSegs + 1;
      for (let i = 0; i < tubularSegs; i++) {
        for (let j = 0; j < radialSegs; j++) {
          const a = i * stride + j;
          const b = (i + 1) * stride + j;
          const c = (i + 1) * stride + (j + 1);
          const d = i * stride + (j + 1);
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }

      // Close rounded root and dome tip caps cleanly
      const rootCenterIdx = positions.length / 3;
      const p0 = curve.getPointAt(0);
      positions.push(p0.x, p0.y, p0.z);
      for (let j = 0; j < radialSegs; j++) {
        indices.push(rootCenterIdx, j + 1, j);
      }

      const tipCenterIdx = positions.length / 3;
      const p1 = curve.getPointAt(1);
      positions.push(p1.x, p1.y, p1.z);
      const lastRing = tubularSegs * stride;
      for (let j = 0; j < radialSegs; j++) {
        indices.push(tipCenterIdx, lastRing + j, lastRing + j + 1);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    // 1. Soft central primary tuft (plump upward + backward sweep with slight playful right lean)
    const centralMain = buildFeatherStrand(
      [
        new THREE.Vector3(0.0, -0.018, 0.01),
        new THREE.Vector3(0.008, 0.05, -0.01),
        new THREE.Vector3(0.026, 0.108, -0.044),
        new THREE.Vector3(0.044, 0.132, -0.072),
      ],
      0.044,
      0.03
    );

    // 2. Layered subtle silver-shaded inner central curl for soft fluffy depth
    const centralLayer = buildFeatherStrand(
      [
        new THREE.Vector3(-0.014, -0.018, -0.002),
        new THREE.Vector3(-0.018, 0.04, -0.024),
        new THREE.Vector3(-0.026, 0.088, -0.058),
        new THREE.Vector3(-0.03, 0.106, -0.086),
      ],
      0.035,
      0.024
    );

    // 3. Smaller left side tuft (gently swept up-left-back)
    const leftTuft = buildFeatherStrand(
      [
        new THREE.Vector3(-0.026, -0.018, 0.01),
        new THREE.Vector3(-0.06, 0.028, -0.008),
        new THREE.Vector3(-0.096, 0.064, -0.036),
        new THREE.Vector3(-0.114, 0.074, -0.06),
      ],
      0.031,
      0.021
    );

    // 4. Smaller right side tuft (asymmetrical playful curl sweeping up-right-back)
    const rightTuft = buildFeatherStrand(
      [
        new THREE.Vector3(0.026, -0.016, 0.018),
        new THREE.Vector3(0.064, 0.028, 0.004),
        new THREE.Vector3(0.102, 0.06, -0.022),
        new THREE.Vector3(0.12, 0.068, -0.048),
      ],
      0.03,
      0.02
    );

    // 5. Compact rear balance strand for cohesive 360-degree silhouette
    const rearAccent = buildFeatherStrand(
      [
        new THREE.Vector3(0.004, -0.018, -0.012),
        new THREE.Vector3(0.01, 0.022, -0.044),
        new THREE.Vector3(0.016, 0.048, -0.078),
        new THREE.Vector3(0.02, 0.056, -0.102),
      ],
      0.026,
      0.019
    );

    return { centralMain, centralLayer, leftTuft, rightTuft, rearAccent };
  }, []);

  useEffect(() => {
    return () => {
      copperBump.dispose();
      headShellGeo.dispose();
      faceBezelGeo.dispose();
      backingGeo.dispose();
      neckCollarGeo.dispose();
      hairStrands.centralMain.dispose();
      hairStrands.centralLayer.dispose();
      hairStrands.leftTuft.dispose();
      hairStrands.rightTuft.dispose();
      hairStrands.rearAccent.dispose();
    };
  }, [
    copperBump,
    headShellGeo,
    faceBezelGeo,
    backingGeo,
    neckCollarGeo,
    hairStrands,
  ]);

  useFrame(() => {
    const s = animStateRef.current;
    const exp = explodeRef.current;
    const breathLift = (s.chestLift ?? 0) * 0.55;

    if (neckCollarRef.current) {
      neckCollarRef.current.position.set(0, 0.675 + breathLift, 0);
    }

    if (headPivotRef.current) {
      headPivotRef.current.position.set(0, 1.11 + breathLift + exp * 0.42, 0);
      headPivotRef.current.rotation.set(s.headPitch, s.headYaw, s.headRoll);
    }

    if (hairGroupRef.current) {
      hairGroupRef.current.position.set(0.004, 0.358 + (s.hairBounceY ?? 0), -0.008);
      hairGroupRef.current.rotation.set(s.hairPitchX ?? 0, 0, s.hairTiltZ ?? 0);
    }

    if (shellGroupRef.current) {
      shellGroupRef.current.position.set(0, 0, -exp * 0.2);
    }

    if (leftModuleRef.current) {
      leftModuleRef.current.position.set(-0.535 - exp * 0.22, -0.005, -0.025);
      leftModuleRef.current.rotation.z = s.earWiggle * 0.25;
    }
    if (rightModuleRef.current) {
      rightModuleRef.current.position.set(0.535 + exp * 0.22, -0.005, -0.025);
      rightModuleRef.current.rotation.z = -s.earWiggle * 0.25;
    }
  });

  const shellOpacity = transparentShell ? 0.24 : 1;

  return (
    <group name="momo-head-assembly">
      {/* Sleek Matte Dark-Charcoal Neck Collar uniting Head & Compact Pear Torso */}
      <mesh
        ref={neckCollarRef}
        geometry={neckCollarGeo}
        position={[0, 0.675, 0]}
        castShadow
        receiveShadow
        name="momo-neck-collar"
      >
        <meshStandardMaterial
          color={MOMO_PALETTE.graphiteBody}
          roughness={0.58}
          metalness={0.14}
          transparent={transparentShell}
          opacity={transparentShell ? 0.45 : 1}
        />
      </mesh>

      {/* Movable Compact Rounded-Rectangular Head (~55 mm H × ~90 mm W) */}
      <group
        ref={headPivotRef}
        position={[0, 1.11, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onHeadPat();
        }}
      >
        <group ref={shellGroupRef}>
          {/* Smooth Pearl-White Rounded-Rectangular Outer Shell */}
          <mesh geometry={headShellGeo} position={[0, 0, -0.02]} castShadow receiveShadow>
            <meshPhysicalMaterial
              key={`head-shell-${transparentShell ? 't' : 'o'}`}
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.22}
              metalness={0.03}
              clearcoat={0.72}
              clearcoatRoughness={0.18}
              transparent={transparentShell}
              opacity={shellOpacity}
              depthWrite={!transparentShell}
            />
          </mesh>

          {/* Subtle Interactive Lower-Cheek Touch Zones */}
          {[-1, 1].map((side) => (
            <mesh
              key={`cheek-zone-${side}`}
              position={[side * 0.42, -0.18, 0.3]}
              onClick={(e) => {
                e.stopPropagation();
                onPatCheek?.();
              }}
            >
              <sphereGeometry args={[0.075, 16, 14]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          ))}

          {/* Signature Cute Layered Hair Tuft (5 Rounded-Tip Pearl-White & Silver-Shaded Strands + Copper Root Accent) */}
          <group ref={hairGroupRef} position={[0.004, 0.358, -0.008]} name="momo-hair-tuft">
            {/* Tiny decorative brushed-copper collar/accent nestled visibly at the hair root */}
            <mesh position={[0, 0.004, 0.002]} rotation={[Math.PI / 2, 0, 0]} scale={[1.22, 0.9, 0.85]} castShadow>
              <torusGeometry args={[0.048, 0.0072, 12, 32]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.warmCopper}
                roughness={0.23}
                metalness={0.88}
                bumpMap={copperBump}
                bumpScale={0.003}
              />
            </mesh>
            <mesh position={[-0.036, 0.015, 0.014]} rotation={[0.1, 0, 0.38]} scale={[1.25, 0.88, 0.92]} castShadow>
              <sphereGeometry args={[0.016, 18, 16]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.warmCopper}
                roughness={0.22}
                metalness={0.88}
                bumpMap={copperBump}
                bumpScale={0.003}
              />
            </mesh>

            {/* 1. Soft Central Primary Pearl-White Strand */}
            <mesh geometry={hairStrands.centralMain} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={MOMO_PALETTE.pearlWhite}
                roughness={0.18}
                metalness={0.03}
                clearcoat={0.78}
                clearcoatRoughness={0.14}
                sheen={0.32}
                sheenRoughness={0.42}
                sheenColor="#f1f5f9"
              />
            </mesh>
            {/* 2. Layered Central Strand with Subtle Silver Shading */}
            <mesh geometry={hairStrands.centralLayer} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#e3e9f2"
                roughness={0.22}
                metalness={0.06}
                clearcoat={0.72}
                clearcoatRoughness={0.18}
                sheen={0.34}
                sheenRoughness={0.45}
                sheenColor="#cbd5e1"
              />
            </mesh>
            {/* 3. Smaller Left Side Tuft */}
            <mesh geometry={hairStrands.leftTuft} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#eef2f7"
                roughness={0.2}
                metalness={0.04}
                clearcoat={0.74}
                clearcoatRoughness={0.16}
                sheen={0.3}
                sheenRoughness={0.44}
                sheenColor="#e2e8f0"
              />
            </mesh>
            {/* 4. Smaller Right Side Tuft */}
            <mesh geometry={hairStrands.rightTuft} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={MOMO_PALETTE.pearlWhite}
                roughness={0.19}
                metalness={0.03}
                clearcoat={0.76}
                clearcoatRoughness={0.15}
                sheen={0.28}
                sheenRoughness={0.44}
                sheenColor="#f1f5f9"
              />
            </mesh>
            {/* 5. Compact Rear Balance Curl with Silver Contour Shading */}
            <mesh geometry={hairStrands.rearAccent} castShadow receiveShadow>
              <meshPhysicalMaterial
                color="#dbe3ef"
                roughness={0.24}
                metalness={0.06}
                clearcoat={0.68}
                clearcoatRoughness={0.2}
                sheen={0.32}
                sheenRoughness={0.48}
                sheenColor="#cbd5e1"
              />
            </mesh>
          </group>

          {/* Thin Metallic Brushed-Copper Rounded-Rectangular Display Bezel */}
          <mesh geometry={faceBezelGeo} position={[0, -0.01, 0.365]} castShadow>
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.22}
              metalness={0.9}
              bumpMap={copperBump}
              bumpScale={0.004}
            />
          </mesh>

          {/* Glossy Obsidian Backing Plate inside Bezel */}
          <mesh geometry={backingGeo} position={[0, -0.01, 0.376]}>
            <meshPhysicalMaterial
              color={MOMO_PALETTE.obsidianGlass}
              roughness={0.08}
              metalness={0.14}
              clearcoat={1.0}
              clearcoatRoughness={0.06}
            />
          </mesh>
        </group>

        {/* Oversized Glossy Black Rounded-Rectangular OLED Face Display */}
        <MomoFace animStateRef={animStateRef} elapsedRef={elapsedRef} />

        {/* Two Large Circular Side Ear Modules (Clean White Dome + Copper Trim Ring) */}
        {[
          { side: -1, ref: leftModuleRef, x: -0.535 },
          { side: 1, ref: rightModuleRef, x: 0.535 },
        ].map(({ side, ref, x }) => (
          <group
            key={side}
            ref={ref}
            position={[x, -0.005, -0.025]}
            name={`momo-side-module-${side < 0 ? 'left' : 'right'}`}
          >
            {/* Inner pearl-white collar seating smoothly against head side */}
            <mesh position={[-side * 0.012, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.195, 0.21, 0.04, 36]} />
              <meshPhysicalMaterial
                color={MOMO_PALETTE.pearlWhite}
                roughness={0.24}
                metalness={0.02}
                clearcoat={0.64}
              />
            </mesh>
            {/* Metallic copper circular ear trim ring */}
            <mesh position={[side * 0.008, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.185, 0.192, 0.032, 36]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.warmCopper}
                roughness={0.24}
                metalness={0.88}
                bumpMap={copperBump}
                bumpScale={0.004}
              />
            </mesh>
            {/* Smooth pearl-white circular outer cap */}
            <mesh position={[side * 0.026, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.142, 0.165, 0.03, 36]} />
              <meshPhysicalMaterial
                color={MOMO_PALETTE.pearlWhite}
                roughness={0.22}
                metalness={0.03}
                clearcoat={0.7}
                clearcoatRoughness={0.18}
              />
            </mesh>
            {/* Subtle recessed circular contour groove inside ear cap */}
            <mesh position={[side * 0.042, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.112, 0.0045, 8, 36]} />
              <meshStandardMaterial color={MOMO_PALETTE.pearlCream} roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

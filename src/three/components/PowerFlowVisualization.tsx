import React, { useEffect, useMemo, useRef } from 'react';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getPowerFlowStages } from '../../engine/ChargingSystemEngine';

interface PowerFlowVisualizationProps {
  visible: boolean;
  pathType: 'wired' | 'wireless';
  robotOffsetX: number;
  robotOffsetY: number;
  showStageLabels: boolean;
}

const _pos = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();

/**
 * Dynamic 3D Power Flow Visualization:
 * Renders the complete color-coded Wired (8-stage) or Wireless (12-stage) energy path
 * with animated directional 3D cone arrows gliding from source adapter to robot electronics.
 */
export const PowerFlowVisualization: React.FC<PowerFlowVisualizationProps> = ({
  visible,
  pathType,
  robotOffsetX,
  robotOffsetY,
  showStageLabels,
}) => {
  const arrowsGroupRef = useRef<THREE.Group>(null);

  const stages = useMemo(
    () => getPowerFlowStages(pathType, robotOffsetX, robotOffsetY),
    [pathType, robotOffsetX, robotOffsetY]
  );

  const { curve, tubeGeo, linePoints } = useMemo(() => {
    const pts = stages.map((s) => new THREE.Vector3(...s.point3D));
    const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25);
    const geo = new THREE.TubeGeometry(c, 56, 0.011, 8, false);
    const sampled = c.getPoints(56).map((p) => [p.x, p.y, p.z] as [number, number, number]);
    return { curve: c, tubeGeo: geo, linePoints: sampled };
  }, [stages]);

  useEffect(() => {
    return () => {
      tubeGeo.dispose();
    };
  }, [tubeGeo]);

  useFrame((state) => {
    if (!visible || !arrowsGroupRef.current) return;
    const t = state.clock.getElapsedTime();
    const count = arrowsGroupRef.current.children.length;
    for (let i = 0; i < count; i++) {
      const u = (t * 0.24 + i / count) % 1;
      curve.getPointAt(u, _pos);
      curve.getTangentAt(u, _tan).normalize();
      _quat.setFromUnitVectors(_up, _tan);
      const arrow = arrowsGroupRef.current.children[i];
      arrow.position.copy(_pos);
      arrow.quaternion.copy(_quat);
    }
  });

  if (!visible) return null;

  const primaryColor = pathType === 'wired' ? '#f59e0b' : '#22d3ee';

  return (
    <group name="charging-power-flow-3d">
      {/* Translucent Glowing Power Flow Conduit */}
      <mesh geometry={tubeGeo}>
        <meshBasicMaterial color={primaryColor} transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <Line points={linePoints} color={primaryColor} lineWidth={1.6} transparent opacity={0.85} />

      {/* Animated Directional 3D Current Flow Cones */}
      <group ref={arrowsGroupRef}>
        {Array.from({ length: 8 }).map((_, idx) => (
          <mesh key={idx}>
            <coneGeometry args={[0.026, 0.068, 10]} />
            <meshBasicMaterial color={idx % 2 === 0 ? '#fde047' : primaryColor} />
          </mesh>
        ))}
      </group>

      {/* Stage Nodes & Optional Crisp Screen-Space Engineering Labels */}
      {stages.map((stage, idx) => (
        <group key={stage.id} position={stage.point3D}>
          <mesh>
            <sphereGeometry args={[0.022, 12, 12]} />
            <meshBasicMaterial color={stage.color} />
          </mesh>
          {showStageLabels && (idx % 2 === 0 || idx === stages.length - 1) && (
            <Html
              position={[idx % 4 === 0 ? -0.34 : 0.34, 0.06, 0]}
              center
              style={{ pointerEvents: 'none' }}
            >
              <div className="px-1.5 py-0.5 rounded bg-[#0f1420]/95 border border-slate-700/90 text-[10px] font-mono-tech text-slate-100 whitespace-nowrap shadow">
                <span style={{ color: stage.color }} className="font-bold mr-1">
                  {idx + 1}.
                </span>
                {stage.label}
              </div>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
};

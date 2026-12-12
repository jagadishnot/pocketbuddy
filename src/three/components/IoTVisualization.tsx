import React, { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { IOT_LINKS, IOT_NODES } from '../../data/componentsCatalog';

interface IoTVisualizationProps {
  visible: boolean;
  elapsedRef: React.MutableRefObject<number>;
  onOpenDiagram: () => void;
}

/**
 * Interactive 3D Spatial IoT Connectivity Overlay orbiting PocketBuddy AI:
 * Visualizes conceptual wireless paths (ESP32-S3 -> Wi-Fi -> Cloud AI -> Voice Assistant ->
 * Reminder DB -> Smartphone App -> Smart Home Devices) with travelling data packet beads.
 */
export const IoTVisualization: React.FC<IoTVisualizationProps> = ({
  visible,
  elapsedRef,
  onOpenDiagram,
}) => {
  const packetRefs = useRef<(THREE.Mesh | null)[]>([]);

  const { curves, tubeGeometries } = useMemo(() => {
    const nodeMap = new Map(IOT_NODES.map((n) => [n.id, n]));
    const builtCurves: THREE.CatmullRomCurve3[] = [];
    const builtGeoms: THREE.TubeGeometry[] = [];

    for (const link of IOT_LINKS) {
      const a = nodeMap.get(link.from);
      const b = nodeMap.get(link.to);
      if (!a || !b) continue;
      const p0 = new THREE.Vector3(...a.position3D);
      const p2 = new THREE.Vector3(...b.position3D);
      const mid = p0.clone().add(p2).multiplyScalar(0.5);
      mid.y += 0.22;
      const curve = new THREE.CatmullRomCurve3([p0, mid, p2]);
      builtCurves.push(curve);
      builtGeoms.push(new THREE.TubeGeometry(curve, 24, 0.007, 6, false));
    }
    return { curves: builtCurves, tubeGeometries: builtGeoms };
  }, []);

  useEffect(() => {
    return () => {
      tubeGeometries.forEach((g) => g.dispose());
    };
  }, [tubeGeometries]);

  // Animate packet beads smoothly along each conceptual link curve
  const _pt = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!visible) return;
    const t = elapsedRef.current;
    curves.forEach((curve, idx) => {
      const mesh = packetRefs.current[idx];
      if (!mesh) return;
      const progress = (t * 0.38 + idx * 0.17) % 1;
      curve.getPointAt(progress, _pt);
      mesh.position.copy(_pt);
    });
  });

  if (!visible) return null;

  return (
    <group name="iot-3d-visualization">
      {/* Curved Wireless & Cloud Architecture Links + Travelling Data Packets */}
      {tubeGeometries.map((geo, idx) => (
        <group key={IOT_LINKS[idx]?.id ?? idx}>
          <mesh geometry={geo}>
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.65}
              transparent
              opacity={0.52}
            />
          </mesh>
          <mesh
            ref={(el) => {
              packetRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.026, 12, 12]} />
            <meshStandardMaterial
              color="#e0f2fe"
              emissive="#38bdf8"
              emissiveIntensity={1.6}
            />
          </mesh>
        </group>
      ))}

      {/* Orbiting IoT Endpoint Nodes (excluding the central robot itself) */}
      {IOT_NODES.filter((n) => n.id !== 'pocketbuddy').map((node) => (
        <group key={node.id} position={node.position3D}>
          <mesh>
            <octahedronGeometry args={[0.068, 0]} />
            <meshStandardMaterial
              color={node.accentColor}
              emissive={node.accentColor}
              emissiveIntensity={0.55}
              roughness={0.25}
              metalness={0.6}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.092, 0.105, 24]} />
            <meshBasicMaterial color={node.accentColor} side={THREE.DoubleSide} transparent opacity={0.65} />
          </mesh>
          <Html position={[0, 0.13, 0]} center zIndexRange={[15, 0]}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenDiagram();
              }}
              aria-label={`Open IoT Architecture for ${node.label}`}
              className="px-2 py-0.5 rounded bg-[#0f172a]/95 border border-sky-500/45 text-left whitespace-nowrap cursor-pointer hover:border-sky-300 transition-colors shadow-sm"
            >
              <div className="text-[10px] font-semibold text-slate-100 leading-tight">
                {node.label}
              </div>
              <div className="text-[8.5px] font-mono-tech text-sky-300 leading-tight">
                {node.protocol}
              </div>
            </button>
          </Html>
        </group>
      ))}
    </group>
  );
};

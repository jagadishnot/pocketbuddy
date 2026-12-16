import React, { useEffect, useMemo, useRef } from 'react';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MOMO_HARDWARE_BY_ID, MOMO_HARDWARE_COMPONENTS } from '../data/hardwareCatalog';
import type {
  MomoCadToolbarState,
  MomoHardwareComponent,
  MomoHardwareComponentId,
  MomoPowerFault,
} from '../types';
import { createMomoPcbTexture, MOMO_PALETTE } from './MomoMaterials';

interface HardwareExplodedViewProps {
  explodeRef: React.MutableRefObject<number>;
  explodeTarget: number;
  cadToolbar: MomoCadToolbarState;
  showLabels: boolean;
  selectedId: MomoHardwareComponentId | null;
  powerFault: MomoPowerFault;
  onSelectComponent: (id: MomoHardwareComponentId) => void;
}

interface PartMeshProps {
  comp: MomoHardwareComponent;
  isSelected: boolean;
  dimmed: boolean;
  pcbEmerald: THREE.CanvasTexture;
  pcbIndigo: THREE.CanvasTexture;
  pcbCopper: THREE.CanvasTexture;
}

const HardwarePartGeometry: React.FC<PartMeshProps> = ({
  comp,
  isSelected,
  dimmed,
  pcbEmerald,
  pcbIndigo,
  pcbCopper,
}) => {
  const emissive = isSelected ? MOMO_PALETTE.cyanLed : '#000000';
  const emissiveIntensity = isSelected ? 0.6 : 0;
  const opacity = dimmed ? 0.16 : 1;
  const transparent = dimmed;

  switch (comp.id) {
    case 'hw-outer-shell':
      return (
        <mesh>
          <sphereGeometry args={[0.3, 24, 20]} />
          <meshPhysicalMaterial
            color={MOMO_PALETTE.pearlWhite}
            roughness={0.28}
            metalness={0.05}
            wireframe
            transparent
            opacity={dimmed ? 0.1 : 0.45}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
      );

    case 'hw-head-chassis':
      return (
        <group>
          <mesh>
            <torusGeometry args={[0.28, 0.028, 14, 32]} />
            <meshStandardMaterial
              color="#475569"
              roughness={0.38}
              metalness={0.72}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.25, 0.02, 12, 28]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.3}
              metalness={0.85}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
        </group>
      );

    case 'hw-oled-display':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.42, 0.28, 0.03]} />
            <meshPhysicalMaterial
              color="#0b1220"
              roughness={0.12}
              metalness={0.2}
              clearcoat={0.9}
              transparent={transparent}
              opacity={opacity}
              emissive={isSelected ? MOMO_PALETTE.cyanLed : '#0ea5e9'}
              emissiveIntensity={isSelected ? 0.85 : 0.25}
            />
          </mesh>
          <mesh position={[0, -0.17, -0.02]}>
            <boxGeometry args={[0.14, 0.09, 0.008]} />
            <meshStandardMaterial
              color="#d97706"
              roughness={0.4}
              metalness={0.3}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
        </group>
      );

    case 'hw-camera':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.13, 0.13, 0.04]} />
            <meshStandardMaterial
              map={pcbIndigo}
              roughness={0.45}
              metalness={0.2}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          <mesh position={[0, 0, 0.032]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.042, 0.046, 0.04, 20]} />
            <meshStandardMaterial
              color="#111827"
              roughness={0.22}
              metalness={0.75}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          <mesh position={[0, 0, 0.054]}>
            <sphereGeometry args={[0.028, 16, 16]} />
            <meshPhysicalMaterial
              color="#1e3a8a"
              roughness={0.05}
              metalness={0.15}
              clearcoat={1}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        </group>
      );

    case 'hw-mic-array':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.28, 0.065, 0.024]} />
            <meshStandardMaterial
              map={pcbEmerald}
              roughness={0.45}
              metalness={0.25}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          {[-0.09, 0.09].map((x) => (
            <mesh key={x} position={[x, 0, 0.018]}>
              <boxGeometry args={[0.042, 0.038, 0.018]} />
              <meshStandardMaterial
                color="#d4af37"
                roughness={0.25}
                metalness={0.88}
                transparent={transparent}
                opacity={opacity}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>
          ))}
        </group>
      );

    case 'hw-head-servo':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.2, 0.16, 0.15]} />
            <meshStandardMaterial
              color="#1f2937"
              roughness={0.4}
              metalness={0.45}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.048, 0.052, 0.06, 20]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.28}
              metalness={0.86}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
        </group>
      );

    case 'hw-rpi-zero2w':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.38, 0.21, 0.026]} />
            <meshStandardMaterial
              map={pcbEmerald}
              roughness={0.42}
              metalness={0.22}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity * 0.6}
            />
          </mesh>
          <mesh position={[-0.02, 0.01, 0.02]}>
            <boxGeometry args={[0.11, 0.11, 0.018]} />
            <meshStandardMaterial color="#18181b" roughness={0.3} metalness={0.5} transparent={transparent} opacity={opacity} />
          </mesh>
          <mesh position={[0.11, 0.02, 0.02]}>
            <boxGeometry args={[0.08, 0.08, 0.018]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.88} transparent={transparent} opacity={opacity} />
          </mesh>
          <mesh position={[0, 0.085, 0.024]}>
            <boxGeometry args={[0.32, 0.024, 0.028]} />
            <meshStandardMaterial color="#d4af37" roughness={0.3} metalness={0.85} transparent={transparent} opacity={opacity} />
          </mesh>
        </group>
      );

    case 'hw-esp32-s3':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.28, 0.16, 0.024]} />
            <meshStandardMaterial
              map={pcbIndigo}
              roughness={0.42}
              metalness={0.24}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity * 0.6}
            />
          </mesh>
          <mesh position={[-0.04, 0, 0.02]}>
            <boxGeometry args={[0.11, 0.1, 0.02]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.9} transparent={transparent} opacity={opacity} />
          </mesh>
          <mesh position={[0.09, 0.03, 0.018]}>
            <sphereGeometry args={[0.014, 12, 12]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={1.6}
            />
          </mesh>
        </group>
      );

    case 'hw-main-pcb':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.36, 0.03, 0.28]} />
            <meshStandardMaterial
              map={pcbIndigo}
              roughness={0.38}
              metalness={0.28}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity * 0.6}
            />
          </mesh>
          <mesh position={[0, 0.022, 0]}>
            <boxGeometry args={[0.14, 0.02, 0.12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.5} transparent={transparent} opacity={opacity} />
          </mesh>
        </group>
      );

    case 'hw-arm-servos':
      return (
        <group>
          {[-0.08, 0.08].map((y, idx) => (
            <group key={idx} position={[0, y, 0]}>
              <mesh>
                <boxGeometry args={[0.14, 0.095, 0.11]} />
                <meshStandardMaterial
                  color="#1e293b"
                  roughness={0.4}
                  metalness={0.5}
                  transparent={transparent}
                  opacity={opacity}
                  emissive={emissive}
                  emissiveIntensity={emissiveIntensity}
                />
              </mesh>
              <mesh position={[0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.03, 0.03, 0.03, 16]} />
                <meshStandardMaterial
                  color={MOMO_PALETTE.warmCopper}
                  roughness={0.28}
                  metalness={0.86}
                  transparent={transparent}
                  opacity={opacity}
                />
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'hw-hand-actuators':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.12, 0.08, 0.09]} />
            <meshStandardMaterial
              color="#334155"
              roughness={0.35}
              metalness={0.62}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {[-0.035, 0, 0.035].map((x) => (
            <mesh key={x} position={[x, -0.06, 0]}>
              <cylinderGeometry args={[0.011, 0.011, 0.06, 12]} />
              <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.28} metalness={0.85} transparent={transparent} opacity={opacity} />
            </mesh>
          ))}
        </group>
      );

    case 'hw-speaker':
      return (
        <group>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.105, 0.09, 24]} />
            <meshStandardMaterial
              color="#1e2433"
              roughness={0.45}
              metalness={0.4}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh position={[0, 0, 0.048]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.085, 0.012, 12, 24]} />
            <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.28} metalness={0.86} transparent={transparent} opacity={opacity} />
          </mesh>
          <mesh position={[0, 0, 0.046]}>
            <sphereGeometry args={[0.045, 16, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.3} transparent={transparent} opacity={opacity} />
          </mesh>
        </group>
      );

    case 'hw-sensors':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.2, 0.09, 0.025]} />
            <meshStandardMaterial
              map={pcbCopper}
              roughness={0.4}
              metalness={0.3}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh position={[0, 0.01, 0.018]}>
            <boxGeometry args={[0.11, 0.05, 0.008]} />
            <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.24} metalness={0.9} transparent={transparent} opacity={opacity} />
          </mesh>
        </group>
      );

    case 'hw-leg-actuators':
      return (
        <group>
          {[-0.085, 0.085].map((x, idx) => (
            <group key={idx} position={[x, 0, 0]}>
              <mesh>
                <boxGeometry args={[0.11, 0.14, 0.12]} />
                <meshStandardMaterial
                  color="#1f2937"
                  roughness={0.38}
                  metalness={0.5}
                  transparent={transparent}
                  opacity={opacity}
                  emissive={emissive}
                  emissiveIntensity={emissiveIntensity}
                />
              </mesh>
              <mesh position={[0, -0.085, 0]}>
                <cylinderGeometry args={[0.036, 0.04, 0.035, 18]} />
                <meshStandardMaterial
                  color={MOMO_PALETTE.warmCopper}
                  roughness={0.26}
                  metalness={0.88}
                  transparent={transparent}
                  opacity={opacity}
                />
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'hw-power-pcb':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.32, 0.032, 0.21]} />
            <meshStandardMaterial
              map={pcbCopper}
              roughness={0.4}
              metalness={0.25}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity * 0.6}
            />
          </mesh>
          {[-0.08, 0.06].map((x) => (
            <mesh key={x} position={[x, 0.032, 0]}>
              <boxGeometry args={[0.065, 0.042, 0.065]} />
              <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.65} transparent={transparent} opacity={opacity} />
            </mesh>
          ))}
        </group>
      );

    case 'hw-battery-pack':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.34, 0.085, 0.22]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.28}
              metalness={0.78}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity * 0.55}
            />
          </mesh>
          <mesh position={[0.145, 0, 0]}>
            <boxGeometry args={[0.055, 0.09, 0.225]} />
            <meshStandardMaterial color="#d97706" roughness={0.32} metalness={0.2} transparent={transparent} opacity={opacity} />
          </mesh>
        </group>
      );

    case 'hw-bms-circuit':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.18, 0.03, 0.11]} />
            <meshStandardMaterial
              map={pcbEmerald}
              roughness={0.42}
              metalness={0.25}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh position={[0, 0.022, 0]}>
            <boxGeometry args={[0.06, 0.018, 0.06]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.5} transparent={transparent} opacity={opacity} />
          </mesh>
        </group>
      );

    case 'hw-usbc-port':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.13, 0.048, 0.11]} />
            <meshStandardMaterial
              color="#94a3b8"
              roughness={0.24}
              metalness={0.88}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh position={[0, 0, -0.056]}>
            <boxGeometry args={[0.09, 0.028, 0.01]} />
            <meshStandardMaterial color="#090d16" roughness={0.3} transparent={transparent} opacity={opacity} />
          </mesh>
        </group>
      );

    case 'hw-rx-coil':
      return (
        <group>
          <mesh position={[0, 0.01, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.012, 32]} />
            <meshStandardMaterial color="#181c28" roughness={0.55} metalness={0.4} transparent={transparent} opacity={opacity} />
          </mesh>
          {[0.11, 0.15, 0.19, 0.225].map((r, i) => (
            <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r, 0.012, 10, 36]} />
              <meshStandardMaterial
                color={MOMO_PALETTE.warmCopper}
                roughness={0.22}
                metalness={0.92}
                transparent={transparent}
                opacity={opacity}
                emissive={isSelected ? MOMO_PALETTE.cyanLed : '#9a3412'}
                emissiveIntensity={isSelected ? 0.85 : 0.15}
              />
            </mesh>
          ))}
        </group>
      );

    case 'hw-charging-dock':
      return (
        <group>
          <mesh>
            <cylinderGeometry args={[0.24, 0.26, 0.045, 28]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.pearlWhite}
              roughness={0.26}
              metalness={0.12}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh position={[0, 0.026, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.22, 0.01, 10, 32]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.cyanLed}
              emissive={MOMO_PALETTE.cyanLed}
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      );

    case 'hw-thermal-cooling':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.24, 0.16, 0.018]} />
            <meshStandardMaterial
              color={MOMO_PALETTE.warmCopper}
              roughness={0.22}
              metalness={0.92}
              transparent={transparent}
              opacity={opacity}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {[-0.08, -0.04, 0, 0.04, 0.08].map((x) => (
            <mesh key={x} position={[x, 0, -0.022]}>
              <boxGeometry args={[0.012, 0.15, 0.032]} />
              <meshStandardMaterial
                color="#b45309"
                roughness={0.25}
                metalness={0.9}
                transparent={transparent}
                opacity={opacity}
              />
            </mesh>
          ))}
        </group>
      );

    case 'hw-internal-frame':
    default:
      return (
        <group>
          <mesh>
            <cylinderGeometry args={[0.18, 0.22, 0.42, 12, 1, true]} />
            <meshStandardMaterial
              color="#64748b"
              roughness={0.32}
              metalness={0.82}
              side={THREE.DoubleSide}
              transparent
              opacity={dimmed ? 0.12 : 0.78}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.19, 0.018, 12, 28]} />
            <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.3} metalness={0.84} transparent={transparent} opacity={opacity} />
          </mesh>
          <mesh position={[0, -0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.22, 0.018, 12, 28]} />
            <meshStandardMaterial color={MOMO_PALETTE.warmCopper} roughness={0.3} metalness={0.84} transparent={transparent} opacity={opacity} />
          </mesh>
        </group>
      );
  }
};

function getPartPos(id: MomoHardwareComponentId, exp: number): [number, number, number] {
  const c = MOMO_HARDWARE_BY_ID[id];
  return [
    c.basePosition[0] + c.explodeOffset[0] * exp,
    Math.max(0.09, c.basePosition[1] + c.explodeOffset[1] * exp),
    c.basePosition[2] + c.explodeOffset[2] * exp,
  ];
}

export const HardwareExplodedView: React.FC<HardwareExplodedViewProps> = ({
  explodeRef,
  explodeTarget,
  cadToolbar,
  showLabels,
  selectedId,
  powerFault,
  onSelectComponent,
}) => {
  const partGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const iotPulseRef = useRef<THREE.Group>(null);

  const pcbEmerald = useMemo(() => createMomoPcbTexture('emerald'), []);
  const pcbIndigo = useMemo(() => createMomoPcbTexture('indigo'), []);
  const pcbCopper = useMemo(() => createMomoPcbTexture('copper'), []);

  useEffect(() => {
    return () => {
      pcbEmerald.dispose();
      pcbIndigo.dispose();
      pcbCopper.dispose();
    };
  }, [pcbEmerald, pcbIndigo, pcbCopper]);

  useFrame((state) => {
    const exp = explodeRef.current;
    for (const comp of MOMO_HARDWARE_COMPONENTS) {
      const grp = partGroupRefs.current[comp.id];
      if (!grp) continue;
      const x = comp.basePosition[0] + comp.explodeOffset[0] * exp;
      const y = Math.max(0.09, comp.basePosition[1] + comp.explodeOffset[1] * exp);
      const z = comp.basePosition[2] + comp.explodeOffset[2] * exp;
      grp.position.set(x, y, z);
    }

    if (iotPulseRef.current && cadToolbar.showIotNetwork) {
      const s = 1 + ((state.clock.elapsedTime * 0.7) % 0.85);
      iotPulseRef.current.scale.setScalar(s);
    }
  });

  const showInternalParts =
    cadToolbar.viewMode === 'internal' ||
    cadToolbar.viewMode === 'cutaway' ||
    cadToolbar.transparentShell ||
    cadToolbar.xrayShell ||
    cadToolbar.showWiring ||
    cadToolbar.showPowerSystem ||
    cadToolbar.isolateSelected ||
    explodeTarget > 0.03;

  const renderCallouts = showLabels && explodeTarget > 0.32;

  const wiringEdges: Array<[MomoHardwareComponentId, MomoHardwareComponentId, string]> = [
    ['hw-rpi-zero2w', 'hw-esp32-s3', '#38bdf8'],
    ['hw-esp32-s3', 'hw-oled-display', '#22d3ee'],
    ['hw-rpi-zero2w', 'hw-camera', '#818cf8'],
    ['hw-rpi-zero2w', 'hw-mic-array', '#34d399'],
    ['hw-esp32-s3', 'hw-head-servo', '#a78bfa'],
    ['hw-esp32-s3', 'hw-arm-servos', '#a78bfa'],
    ['hw-esp32-s3', 'hw-leg-actuators', '#a78bfa'],
    ['hw-main-pcb', 'hw-speaker', '#38bdf8'],
    ['hw-esp32-s3', 'hw-sensors', '#2dd4bf'],
  ];

  const powerEdges: Array<[MomoHardwareComponentId, MomoHardwareComponentId, string]> = [
    ['hw-usbc-port', 'hw-power-pcb', powerFault !== 'none' ? '#fb7185' : '#f59e0b'],
    ['hw-rx-coil', 'hw-power-pcb', powerFault === 'misaligned_coil' ? '#fb7185' : '#22d3ee'],
    ['hw-power-pcb', 'hw-bms-circuit', powerFault !== 'none' ? '#fb7185' : '#f59e0b'],
    ['hw-bms-circuit', 'hw-battery-pack', powerFault !== 'none' ? '#fb7185' : '#10b981'],
    ['hw-power-pcb', 'hw-rpi-zero2w', '#f59e0b'],
    ['hw-power-pcb', 'hw-esp32-s3', '#f59e0b'],
  ];

  return (
    <group name="momo-internal-hardware">
      {showInternalParts &&
        MOMO_HARDWARE_COMPONENTS.map((comp) => {
          const isSelected = selectedId === comp.id;
          const dimmed = cadToolbar.isolateSelected && selectedId !== null && !isSelected;
          const expPos = getPartPos(comp.id, explodeTarget);
          const sideDir = comp.calloutSide === 'right' ? 1 : -1;

          return (
            <group
              key={comp.id}
              ref={(el) => {
                partGroupRefs.current[comp.id] = el;
              }}
              position={expPos}
              onClick={(e) => {
                e.stopPropagation();
                onSelectComponent(comp.id);
              }}
            >
              <HardwarePartGeometry
                comp={comp}
                isSelected={isSelected}
                dimmed={dimmed}
                pcbEmerald={pcbEmerald}
                pcbIndigo={pcbIndigo}
                pcbCopper={pcbCopper}
              />

              {isSelected && (
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.25, 0.009, 10, 32]} />
                  <meshStandardMaterial
                    color={MOMO_PALETTE.cyanLed}
                    emissive={MOMO_PALETTE.cyanLed}
                    emissiveIntensity={1.65}
                  />
                </mesh>
              )}

              {renderCallouts && !dimmed && (
                <group>
                  <Line
                    points={[
                      [0, 0, 0],
                      [sideDir * 0.14, 0.035, 0.03],
                      [sideDir * 0.28, 0.06, 0.05],
                    ]}
                    color={isSelected ? '#22d3ee' : '#94a3b8'}
                    lineWidth={isSelected ? 1.8 : 1}
                    transparent
                    opacity={isSelected ? 0.95 : 0.55}
                  />
                  <Html position={[sideDir * 0.28, 0.06, 0.05]} center zIndexRange={[10, 0]}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectComponent(comp.id);
                      }}
                      title={`${String(comp.layerNumber).padStart(2, '0')} · ${comp.name}`}
                      className={`group flex items-center gap-1 whitespace-nowrap rounded-full border transition-colors ${
                        isSelected
                          ? 'border-cyan-400 bg-[#0b1322] px-2 py-0.5 text-[10px] font-medium text-cyan-200 shadow-md shadow-cyan-500/20'
                          : 'border-white/20 bg-[#0e131e]/95 px-1.5 py-0.5 text-[9px] font-medium text-slate-200 hover:border-cyan-400/70 hover:text-white'
                      }`}
                    >
                      <span className="font-mono-tech font-semibold text-amber-400">
                        {String(comp.layerNumber).padStart(2, '0')}
                      </span>
                      {isSelected && <span>{comp.shortName}</span>}
                    </button>
                  </Html>
                </group>
              )}
            </group>
          );
        })}

      {/* 3D Internal Signal Wiring Overlay */}
      {cadToolbar.showWiring &&
        wiringEdges.map(([from, to, color], idx) => (
          <Line
            key={`wire-${idx}`}
            points={[getPartPos(from, explodeTarget), getPartPos(to, explodeTarget)]}
            color={color}
            lineWidth={1.8}
            transparent
            opacity={0.85}
          />
        ))}

      {/* 3D Power System Rail Overlay */}
      {cadToolbar.showPowerSystem &&
        powerEdges.map(([from, to, color], idx) => (
          <Line
            key={`pwr-${idx}`}
            points={[getPartPos(from, explodeTarget), getPartPos(to, explodeTarget)]}
            color={color}
            lineWidth={2.6}
            transparent
            opacity={0.95}
          />
        ))}

      {/* 3D Sensor Coverage Zones Overlay */}
      {cadToolbar.showSensors && (
        <group name="momo-sensor-overlays">
          {/* Forehead camera / proximity FOV cone */}
          <mesh position={[0, 1.54, 0.44]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.24, 0.42, 24, 1, true]} />
            <meshBasicMaterial color="#2dd4bf" transparent opacity={0.18} side={THREE.DoubleSide} />
          </mesh>
          {/* Touch crown capacitive halo */}
          <mesh position={[0, 1.61, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.26, 0.011, 10, 32]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.5} />
          </mesh>
          {/* Cheek touch pads */}
          {[-0.42, 0.42].map((x) => (
            <mesh key={x} position={[x, 1.02, 0.25]}>
              <sphereGeometry args={[0.075, 16, 16]} />
              <meshBasicMaterial color="#f472b6" wireframe transparent opacity={0.55} />
            </mesh>
          ))}
        </group>
      )}

      {/* 3D IoT Wireless Network Telemetry Rings */}
      {cadToolbar.showIotNetwork && (
        <group name="momo-iot-network-overlay" position={[0, 0.85, 0]}>
          {[0.82, 1.08, 1.34].map((r, i) => (
            <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r, 0.008, 10, 48]} />
              <meshStandardMaterial
                color={i === 1 ? '#a78bfa' : '#22d3ee'}
                emissive={i === 1 ? '#a78bfa' : '#22d3ee'}
                emissiveIntensity={1.2}
                transparent
                opacity={0.55 - i * 0.12}
              />
            </mesh>
          ))}
          <group ref={iotPulseRef}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.72, 0.011, 10, 48]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#38bdf8"
                emissiveIntensity={1.6}
                transparent
                opacity={0.4}
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};

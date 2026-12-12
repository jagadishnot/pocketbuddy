import React from 'react';
import { Html, Line } from '@react-three/drei';
import { CHARGING_COMPONENTS } from '../../data/chargingCatalog';
import { getChargingExplodedOffset } from '../../engine/ChargingSystemEngine';
import type { ChargingComponentId } from '../../types/robot';

interface ChargingExplodedOverlayProps {
  visible: boolean;
  selectedChargingId: ChargingComponentId | null;
  onSelectChargingComponent: (id: ChargingComponentId) => void;
}

/**
 * 17-Layer Exploded Charging Assembly Labels & Leader Lines.
 * Distributes labels cleanly to the left and right flanks with constant screen-space typography.
 */
export const ChargingExplodedOverlay: React.FC<ChargingExplodedOverlayProps> = ({
  visible,
  selectedChargingId,
  onSelectChargingComponent,
}) => {
  if (!visible) return null;

  return (
    <group name="charging-exploded-callouts">
      {CHARGING_COMPONENTS.map((comp) => {
        const [ox, oy, oz] = getChargingExplodedOffset(comp.id, 1);
        const robotLiftY = comp.layerNumber <= 10 ? 1.05 : 0;
        const ax = comp.calloutAnchor[0] + ox;
        const ay = comp.calloutAnchor[1] + oy + robotLiftY;
        const az = comp.calloutAnchor[2] + oz;

        const isLeft = comp.layerNumber % 2 === 1;
        const lx = ax + (isLeft ? -0.68 : 0.68);
        const ly = ay + (comp.layerNumber <= 10 ? 0.03 : 0.01);
        const lz = az;

        const isSelected = selectedChargingId === comp.id;

        return (
          <group key={comp.id}>
            <Line
              points={[
                [ax, ay, az],
                [lx, ly, lz],
              ]}
              color={isSelected ? '#38bdf8' : '#64748b'}
              lineWidth={isSelected ? 1.8 : 1}
              transparent
              opacity={0.75}
            />
            <mesh position={[ax, ay, az]}>
              <sphereGeometry args={[0.016, 10, 10]} />
              <meshBasicMaterial color={isSelected ? '#38bdf8' : '#f59e0b'} />
            </mesh>
            <Html position={[lx, ly, lz]} center>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectChargingComponent(comp.id);
                }}
                className={`px-2 py-0.5 rounded border text-[10px] font-mono-tech whitespace-nowrap cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-sky-500 text-slate-950 border-sky-300 font-bold'
                    : 'bg-[#0f1420]/95 text-slate-200 border-slate-700/90 hover:border-sky-400'
                }`}
              >
                <span className={isSelected ? 'text-slate-950 mr-1' : 'text-amber-400 mr-1'}>
                  {String(comp.layerNumber).padStart(2, '0')}
                </span>
                {comp.shortName}
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
};

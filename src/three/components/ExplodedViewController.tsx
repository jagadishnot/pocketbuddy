import React, { useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import { ROBOT_COMPONENTS } from '../../data/componentsCatalog';
import { getExplodedOffset } from '../../engine/explodedLayout';
import type { ComponentId } from '../../types/robot';

interface ExplodedViewControllerProps {
  explodeTarget: number;
  selectedId: ComponentId | null;
  isolated: boolean;
  showAnnotations: boolean;
  onSelect: (id: ComponentId) => void;
}

/**
 * Renders precision CAD numbered assembly labels (01..16) and thin leader lines
 * during Exploded View or when component annotations are enabled.
 */
export const ExplodedViewController: React.FC<ExplodedViewControllerProps> = ({
  explodeTarget,
  selectedId,
  isolated,
  showAnnotations,
  onSelect,
}) => {
  const callouts = useMemo(() => {
    return ROBOT_COMPONENTS.map((comp) => {
      const sideSign =
        comp.id === 'robotic-arms' || comp.id === 'hand-assemblies' ? 1 : 0;
      const [ox, oy, oz] = getExplodedOffset(comp.id, explodeTarget, sideSign);
      const anchor: [number, number, number] = [
        comp.calloutAnchor[0] + ox,
        comp.calloutAnchor[1] + oy,
        comp.calloutAnchor[2] + oz,
      ];

      // Radial outward offset for clean non-overlapping engineering callout placement
      const dirX = anchor[0] >= 0 ? 1 : -1;
      const labelPos: [number, number, number] = [
        anchor[0] + dirX * (0.22 + (comp.layerNumber % 3) * 0.05),
        anchor[1] + 0.07,
        anchor[2] + (comp.layerNumber <= 4 ? 0.08 : -0.05),
      ];

      return { comp, anchor, labelPos };
    });
  }, [explodeTarget]);

  if (!showAnnotations && explodeTarget < 0.25) return null;

  return (
    <group name="exploded-view-annotations">
      {callouts.map(({ comp, anchor, labelPos }) => {
        if (isolated && selectedId && selectedId !== comp.id) return null;
        const isSelected = selectedId === comp.id;

        return (
          <group key={comp.id}>
            {/* Crisp thin CAD leader line */}
            <Line
              points={[anchor, labelPos]}
              color={isSelected ? '#38bdf8' : '#64748b'}
              lineWidth={isSelected ? 1.8 : 1}
              transparent
              opacity={isSelected ? 0.95 : 0.65}
            />
            {/* Tiny anchor dot on component */}
            <mesh position={anchor}>
              <sphereGeometry args={[0.014, 10, 10]} />
              <meshBasicMaterial color={isSelected ? '#38bdf8' : '#94a3b8'} />
            </mesh>
            {/* Compact constant-size clickable numbered assembly tag */}
            <Html position={labelPos} center zIndexRange={[20, 0]}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(comp.id);
                }}
                aria-label={`Inspect Layer ${comp.layerNumber}: ${comp.name}`}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap cursor-pointer transition-colors shadow-sm ${
                  isSelected
                    ? 'bg-sky-400 text-slate-950 border-sky-200'
                    : 'bg-[#0f172a]/92 text-slate-200 border-slate-600/80 hover:border-sky-400 hover:text-white'
                }`}
              >
                <span className="font-mono-tech font-semibold opacity-90">
                  {String(comp.layerNumber).padStart(2, '0')}
                </span>
                <span>{comp.shortName}</span>
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
};

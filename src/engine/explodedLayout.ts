import { COMPONENT_BY_ID, ROBOT_COMPONENTS } from '../data/componentsCatalog';
import type { CameraPreset, ComponentId, ViewMode } from '../types/robot';

export interface ComponentRenderStyle {
  visible: boolean;
  opacity: number;
  transparent: boolean;
  highlighted: boolean;
  dimmed: boolean;
  useCutawayClip: boolean;
}

export interface CameraTargetState {
  position: [number, number, number];
  target: [number, number, number];
}

const SHELL_COMPONENT_IDS: ReadonlySet<ComponentId> = new Set([
  'front-shell',
  'rear-cover',
  'head-chassis',
]);

const FRONT_CUTAWAY_IDS: ReadonlySet<ComponentId> = new Set([
  'front-shell',
  'head-chassis',
]);

/**
 * Computes the 3D explosion displacement vector for a given component and explosion factor (0..1).
 * For bilateral assemblies (arms & hands), pass sideSign = -1 (left) or +1 (right).
 */
export function getExplodedOffset(
  id: ComponentId,
  explodeFactor: number,
  sideSign: -1 | 0 | 1 = 0
): [number, number, number] {
  const spec = COMPONENT_BY_ID[id];
  const clamped = Math.max(0, Math.min(1, explodeFactor));
  // Smooth ease-in-out curve for cinematic assembly separation
  const eased = clamped * clamped * (3 - 2 * clamped);
  const [ex, ey, ez] = spec.explodeVector;
  const xMultiplier = sideSign !== 0 ? sideSign : 1;
  return [ex * xMultiplier * eased, ey * eased, ez * eased];
}

/**
 * Resolves exact visibility, opacity, highlight, and cutaway state for any component
 * given the active view mode, selection, isolation mode, and subsystem focus toggles.
 */
export function resolveComponentRenderStyle(params: {
  id: ComponentId;
  viewMode: ViewMode;
  selectedId: ComponentId | null;
  isolated: boolean;
  showPowerFocus: boolean;
  showSensorFocus: boolean;
}): ComponentRenderStyle {
  const { id, viewMode, selectedId, isolated, showPowerFocus, showSensorFocus } = params;
  const spec = COMPONENT_BY_ID[id];
  const isShell = SHELL_COMPONENT_IDS.has(id);
  const isSelected = selectedId === id;

  // Component isolation hides or ghosts every non-selected component
  if (isolated && selectedId) {
    if (isSelected) {
      return {
        visible: true,
        opacity: 1,
        transparent: false,
        highlighted: true,
        dimmed: false,
        useCutawayClip: false,
      };
    }
    return {
      visible: false,
      opacity: 0,
      transparent: true,
      highlighted: false,
      dimmed: true,
      useCutawayClip: false,
    };
  }

  // Subsystem highlight focus (Power or Sensors)
  const isPowerPart = spec.subsystemTags.includes('power');
  const isSensorPart = spec.subsystemTags.includes('sensors');
  const focusActive = showPowerFocus || showSensorFocus;
  const matchesFocus =
    (showPowerFocus && isPowerPart) || (showSensorFocus && isSensorPart);

  // Internal view strips outer front/rear shells & makes head shell ghostly so electronics shine
  if (viewMode === 'internal') {
    if (id === 'front-shell' || id === 'rear-cover') {
      return {
        visible: false,
        opacity: 0,
        transparent: true,
        highlighted: isSelected,
        dimmed: false,
        useCutawayClip: false,
      };
    }
    if (id === 'head-chassis') {
      return {
        visible: true,
        opacity: 0.16,
        transparent: true,
        highlighted: isSelected,
        dimmed: true,
        useCutawayClip: false,
      };
    }
  }

  // Transparent shell mode gives crystal-clear polycarbonate inspection look
  if (viewMode === 'transparent' && isShell) {
    return {
      visible: true,
      opacity: isSelected ? 0.42 : 0.22,
      transparent: true,
      highlighted: isSelected,
      dimmed: focusActive && !matchesFocus,
      useCutawayClip: false,
    };
  }

  // Cutaway mode applies a vertical section clipping plane to outer shells (and front shell)
  if (viewMode === 'cutaway' && (isShell || FRONT_CUTAWAY_IDS.has(id))) {
    return {
      visible: true,
      opacity: 1,
      transparent: false,
      highlighted: isSelected,
      dimmed: focusActive && !matchesFocus,
      useCutawayClip: true,
    };
  }

  // When a subsystem filter is active in external mode, make shells translucent so user sees inside
  if (focusActive && isShell) {
    return {
      visible: true,
      opacity: 0.18,
      transparent: true,
      highlighted: isSelected,
      dimmed: true,
      useCutawayClip: false,
    };
  }

  if (focusActive && !matchesFocus) {
    return {
      visible: true,
      opacity: 0.28,
      transparent: true,
      highlighted: isSelected,
      dimmed: true,
      useCutawayClip: false,
    };
  }

  return {
    visible: true,
    opacity: 1,
    transparent: false,
    highlighted: isSelected || (focusActive && matchesFocus),
    dimmed: false,
    useCutawayClip: false,
  };
}

/**
 * Calculates total estimated prototype mass across all 16 subassemblies (grams).
 */
export function computeTotalEstimatedMassGrams(): number {
  return ROBOT_COMPONENTS.reduce((sum, item) => sum + item.massGrams, 0);
}

/**
 * Returns deterministic camera framing presets tuned for the 150 mm (1.50 unit) robot.
 */
export function getCameraPreset(
  preset: CameraPreset,
  isExploded: boolean,
  showIoT = false
): CameraTargetState {
  const spread = isExploded ? 1.82 : showIoT ? 1.52 : 1.0;
  switch (preset) {
    case 'front':
      return {
        position: [0, 0.82, 3.15 * spread],
        target: [0, 0.74, 0],
      };
    case 'rear':
      return {
        position: [0, 0.82, -3.15 * spread],
        target: [0, 0.74, 0],
      };
    case 'side':
      return {
        position: [3.35 * spread, 0.94, -0.78],
        target: [0, 0.58, -0.24],
      };
    case 'top':
      return {
        position: [0.25, 3.45 * spread, 1.45 * spread],
        target: [0, 0.72, 0],
      };
    case 'internal-closeup':
      return {
        position: [0.95, 0.64, 1.55],
        target: [0, 0.46, 0],
      };
    case 'dock-closeup':
      return {
        position: [1.18, 0.86, 1.52],
        target: [0.02, 0.15, -0.08],
      };
    case 'charging-exploded':
      return {
        position: [2.85, 1.88, 4.35],
        target: [0, 1.05, -0.08],
      };
    case 'default':
    default:
      return {
        position: [1.88 * spread, 1.28 * spread, 2.82 * spread],
        target: [0, 0.74, 0],
      };
  }
}

import type {
  ChargingComponentId,
  ChargingState,
  ChargingViewMode,
  DockConnectionState,
} from '../types/robot';
import { CHARGING_COMPONENT_BY_ID } from '../data/chargingCatalog';

export interface SimulatedBatteryTelemetry {
  percentage: number; // 0..100
  voltageV: number; // 3.25..4.20 V
  capacityMah: number; // 2000 conceptual
  energyWh: number; // ~7.4 Wh conceptual
  chargingState: ChargingState;
  dockState: DockConnectionState;
  activeMethod: 'none' | 'wired-usbc' | 'wireless-qi';
  inputVoltageV: number;
  inputCurrentMa: number;
  inputPowerW: number;
  chargingCurrentMa: number;
  temperatureC: number;
  estimatedChargeTimeMin: number | null;
  estimatedRuntimeMin: number;
  healthPlaceholder: string;
  isSimulated: true;
  armMovementLocked: boolean;
}

export interface PowerFlowStage {
  id: string;
  label: string;
  detail: string;
  color: string;
  point3D: [number, number, number];
}

export const CONCEPTUAL_BATTERY_SPECS = {
  chemistry: 'Single-Cell (1S) Li-Po Pouch Cell',
  nominalVoltageV: 3.7,
  maxChargeVoltageV: 4.2,
  cutoffVoltageV: 3.2,
  capacityMah: 2000,
  energyWh: 7.4,
  dimensionsMm: '54 × 34 × 10 mm',
  statusNote: 'Conceptual engineering target — requires hardware validation before manufacturing.',
};

export const CHARGING_SAFETY_REQUIREMENTS: string[] = [
  'Conceptual engineering prototype only — not a certified electrical product.',
  'Never connect USB-C 5V VBUS or wireless Rx coil AC output directly to Li-Po cell terminals.',
  'Generic TP4056 modules lack USB-C Power Delivery and dynamic power-path load sharing; use a dedicated power-path charger IC for active operation.',
  'Single-cell BMS + 10kΩ NTC thermal cutoff (0°C–45°C) + input current limiting are mandatory.',
  'High-torque servo arm movements are inhibited while docked to prevent supply brownout and dock heat buildup.',
];

/**
 * Computes realistic simulated 1S Li-Po battery telemetry for the given charging state & percentage.
 * All returned values are explicitly flagged `isSimulated: true`.
 */
export function computeSimulatedTelemetry(params: {
  percentage: number;
  chargingState: ChargingState;
  dockState: DockConnectionState;
  activeMethod: 'none' | 'wired-usbc' | 'wireless-qi';
}): SimulatedBatteryTelemetry {
  const pct = Math.max(0, Math.min(100, Math.round(params.percentage)));
  const { chargingState, dockState, activeMethod } = params;

  // Realistic 1S Li-Po OCV curve: 3.30V (0%) -> 3.72V (50%) -> 4.18V (100%)
  const baseVoltage = 3.3 + (pct / 100) * 0.86;
  const chargeBoost = chargingState === 'charging' ? 0.06 : 0;
  const voltageV = Number(Math.min(4.2, baseVoltage + chargeBoost).toFixed(2));

  let inputVoltageV = 0;
  let inputCurrentMa = 0;
  let chargingCurrentMa = 0;
  let temperatureC = 26.5;

  if (chargingState === 'charging') {
    // Taper current smoothly above 80% (CV phase)
    const cvFactor = pct > 80 ? Math.max(0.22, (100 - pct) / 22) : 1.0;
    if (activeMethod === 'wired-usbc') {
      inputVoltageV = 5.0;
      chargingCurrentMa = Math.round(1150 * cvFactor);
      inputCurrentMa = Math.round(chargingCurrentMa * 1.08);
      temperatureC = Number((31.2 + cvFactor * 2.4).toFixed(1));
    } else if (activeMethod === 'wireless-qi') {
      inputVoltageV = 5.0;
      chargingCurrentMa = Math.round(780 * cvFactor);
      // Inductive coupling efficiency ~72% conceptual
      inputCurrentMa = Math.round(chargingCurrentMa * 1.38);
      temperatureC = Number((33.5 + cvFactor * 3.1).toFixed(1));
    }
  } else if (chargingState === 'connected' || chargingState === 'fully-charged') {
    inputVoltageV = activeMethod !== 'none' ? 5.0 : 0;
    inputCurrentMa = activeMethod !== 'none' ? 35 : 0;
    chargingCurrentMa = 0;
    temperatureC = 28.0;
  } else if (chargingState === 'error') {
    inputVoltageV = 0;
    inputCurrentMa = 0;
    chargingCurrentMa = 0;
    temperatureC = 44.8; // Simulated over-temp / FOD fault cutoff
  }

  const inputPowerW = Number(((inputVoltageV * inputCurrentMa) / 1000).toFixed(2));

  // Estimated charge time remaining (placeholder calculation)
  const remainingMah = ((100 - pct) / 100) * CONCEPTUAL_BATTERY_SPECS.capacityMah;
  const estimatedChargeTimeMin =
    chargingState === 'charging' && chargingCurrentMa > 50
      ? Math.max(1, Math.round((remainingMah / chargingCurrentMa) * 60 * 1.15))
      : chargingState === 'fully-charged'
        ? 0
        : null;

  // Estimated runtime placeholder (~480 mA average robot draw -> ~4h at 100%)
  const estimatedRuntimeMin = Math.round((pct / 100) * 240);

  // Lock unnecessary arm movement whenever physically docked or actively charging
  const armMovementLocked =
    dockState === 'aligned-docked' ||
    dockState === 'approaching' ||
    chargingState === 'charging';

  return {
    percentage: pct,
    voltageV,
    capacityMah: CONCEPTUAL_BATTERY_SPECS.capacityMah,
    energyWh: CONCEPTUAL_BATTERY_SPECS.energyWh,
    chargingState,
    dockState,
    activeMethod,
    inputVoltageV,
    inputCurrentMa,
    inputPowerW,
    chargingCurrentMa,
    temperatureC,
    estimatedChargeTimeMin,
    estimatedRuntimeMin,
    healthPlaceholder: '98% Good (Simulated)',
    isSimulated: true,
    armMovementLocked,
  };
}

/**
 * Advances simulated battery percentage smoothly during live charging demos.
 * Accelerated demo pace (~3.2%/s wired, ~2.3%/s wireless) so users can observe live charging
 * and completion celebration in real time.
 */
export function stepChargingPercent(params: {
  currentPercent: number;
  chargingState: ChargingState;
  activeMethod: 'none' | 'wired-usbc' | 'wireless-qi';
  dtSeconds: number;
}): { nextPercent: number; reachedFull: boolean } {
  const { currentPercent, chargingState, activeMethod, dtSeconds } = params;
  if (chargingState !== 'charging' || activeMethod === 'none') {
    return { nextPercent: currentPercent, reachedFull: false };
  }
  const ratePerSec = activeMethod === 'wired-usbc' ? 3.2 : 2.3;
  const next = Math.min(100, currentPercent + ratePerSec * dtSeconds);
  return {
    nextPercent: next,
    reachedFull: currentPercent < 100 && next >= 100,
  };
}

/**
 * Computes exploded offset for any of the 17+ charging components during Exploded Charging View.
 */
export function getChargingExplodedOffset(
  id: ChargingComponentId,
  explodeFactor: number
): [number, number, number] {
  const spec = CHARGING_COMPONENT_BY_ID[id];
  if (!spec || explodeFactor <= 0.001) return [0, 0, 0];
  const f = Math.max(0, Math.min(1, explodeFactor));
  return [
    spec.explodeVector[0] * f,
    spec.explodeVector[1] * f,
    spec.explodeVector[2] * f,
  ];
}

/**
 * Returns the exact ordered 3D power flow stages for Wired (8 stages) and Wireless (12 stages)
 * charging paths matching Section 9 of the engineering specification.
 */
export function getPowerFlowStages(
  pathType: 'wired' | 'wireless',
  robotOffsetX = 0,
  robotOffsetY = 0
): PowerFlowStage[] {
  if (pathType === 'wired') {
    return [
      {
        id: 'w-adapter',
        label: 'USB-C Power Adapter',
        detail: '5V / 2A Regulated Input',
        color: '#ef4444',
        point3D: [robotOffsetX - 0.03, 0.06, -1.18],
      },
      {
        id: 'w-cable',
        label: 'USB-C Cable',
        detail: '5V VBUS + GND',
        color: '#f97316',
        point3D: [robotOffsetX - 0.03, 0.19, -0.74],
      },
      {
        id: 'w-port',
        label: 'Robot USB-C Input',
        detail: 'CC1/CC2 + ESD Clamp',
        color: '#f59e0b',
        point3D: [robotOffsetX - 0.03, robotOffsetY + 0.23, -0.39],
      },
      {
        id: 'w-charger',
        label: 'Battery Charging Controller',
        detail: 'CC/CV 4.2V Charger IC',
        color: '#eab308',
        point3D: [robotOffsetX - 0.03, robotOffsetY + 0.225, -0.25],
      },
      {
        id: 'w-bms',
        label: 'Battery Protection Circuit',
        detail: 'BMS + NTC + INA219',
        color: '#84cc16',
        point3D: [robotOffsetX + 0.24, robotOffsetY + 0.18, 0.01],
      },
      {
        id: 'w-battery',
        label: 'Li-Po Battery Pack',
        detail: '3.7V 2000mAh (7.4Wh)',
        color: '#22c55e',
        point3D: [robotOffsetX - 0.02, robotOffsetY + 0.165, 0.05],
      },
      {
        id: 'w-pdb',
        label: 'Power Distribution System',
        detail: '5V Logic / 3.3V / Isolated Servo',
        color: '#06b6d4',
        point3D: [robotOffsetX + 0.04, robotOffsetY + 0.285, -0.02],
      },
      {
        id: 'w-electronics',
        label: 'Robot Electronics',
        detail: 'ESP32-S3, RPi Zero 2W, TFT',
        color: '#38bdf8',
        point3D: [robotOffsetX, robotOffsetY + 0.56, 0.0],
      },
    ];
  }

  // Exact 12-stage Wireless Qi Charging Path
  return [
    {
      id: 'qi-adapter',
      label: 'USB-C Power Adapter',
      detail: '5V / 2A Wall Supply',
      color: '#ef4444',
      point3D: [robotOffsetX, 0.05, -1.12],
    },
    {
      id: 'qi-dock',
      label: 'Charging Dock Input',
      detail: 'Dock USB-C + Protection',
      color: '#f97316',
      point3D: [robotOffsetX, 0.055, -0.52],
    },
    {
      id: 'qi-tx-pcb',
      label: 'Wireless Transmitter PCB',
      detail: 'Qi Tx IC + MOSFET Bridge',
      color: '#f59e0b',
      point3D: [robotOffsetX, 0.055, -0.15],
    },
    {
      id: 'qi-tx-coil',
      label: 'Transmitter Coil',
      detail: '110–205 kHz Litz Coil',
      color: '#eab308',
      point3D: [robotOffsetX, 0.105, 0.0],
    },
    {
      id: 'qi-transfer',
      label: 'Inductive Power Transfer',
      detail: 'Visualized Coupling Zone',
      color: '#22d3ee',
      point3D: [robotOffsetX, 0.16, 0.0],
    },
    {
      id: 'qi-rx-coil',
      label: 'Robot Receiver Coil',
      detail: 'Coaxial Base Rx Coil',
      color: '#38bdf8',
      point3D: [robotOffsetX, robotOffsetY + 0.088, 0.0],
    },
    {
      id: 'qi-rx-pcb',
      label: 'Receiver PCB & Rectifier',
      detail: 'Qi Rx IC → Regulated 5V',
      color: '#60a5fa',
      point3D: [robotOffsetX + 0.24, robotOffsetY + 0.105, -0.14],
    },
    {
      id: 'qi-charger',
      label: 'Battery Charging Controller',
      detail: 'CC/CV 4.2V Charger IC',
      color: '#a855f7',
      point3D: [robotOffsetX - 0.03, robotOffsetY + 0.225, -0.25],
    },
    {
      id: 'qi-bms',
      label: 'Battery Protection Circuit',
      detail: 'BMS + Thermal NTC',
      color: '#84cc16',
      point3D: [robotOffsetX + 0.24, robotOffsetY + 0.18, 0.01],
    },
    {
      id: 'qi-battery',
      label: 'Li-Po Battery Pack',
      detail: '3.7V 2000mAh (7.4Wh)',
      color: '#22c55e',
      point3D: [robotOffsetX - 0.02, robotOffsetY + 0.165, 0.05],
    },
    {
      id: 'qi-pdb',
      label: 'Power Distribution System',
      detail: '5V / 3.3V Regulated Rails',
      color: '#06b6d4',
      point3D: [robotOffsetX + 0.04, robotOffsetY + 0.285, -0.02],
    },
    {
      id: 'qi-electronics',
      label: 'Robot Electronics',
      detail: 'Compute, Audio & Display',
      color: '#38bdf8',
      point3D: [robotOffsetX, robotOffsetY + 0.56, 0.0],
    },
  ];
}

/**
 * Helper determining whether the charging dock should be rendered in the 3D viewport.
 */
export function shouldShowChargingDock(
  chargingMode: ChargingViewMode,
  showDockAlways: boolean
): boolean {
  if (showDockAlways) return true;
  return (
    chargingMode === 'wireless' ||
    chargingMode === 'dock-view' ||
    chargingMode === 'power-flow' ||
    chargingMode === 'exploded-charging'
  );
}

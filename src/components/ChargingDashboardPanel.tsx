import React from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Cable,
  CheckCircle2,
  Layers,
  Power,
  ShieldAlert,
  Wifi,
  Zap,
} from 'lucide-react';
import {
  CHARGING_COMPONENT_BY_ID,
  CHARGING_COMPONENTS,
} from '../data/chargingCatalog';
import {
  CHARGING_SAFETY_REQUIREMENTS,
  CONCEPTUAL_BATTERY_SPECS,
  getPowerFlowStages,
  type SimulatedBatteryTelemetry,
} from '../engine/ChargingSystemEngine';
import type {
  ChargingComponentId,
  ChargingState,
  ChargingViewMode,
} from '../types/robot';

interface ChargingDashboardPanelProps {
  chargingMode: ChargingViewMode;
  powerFlowType: 'wired' | 'wireless';
  telemetry: SimulatedBatteryTelemetry;
  showDockInScene: boolean;
  selectedChargingId: ChargingComponentId | null;
  onSelectChargingMode: (mode: ChargingViewMode) => void;
  onSetPowerFlowType: (type: 'wired' | 'wireless') => void;
  onSetChargingState: (state: ChargingState) => void;
  onSetBatteryPercent: (pct: number) => void;
  onToggleShowDock: () => void;
  onSelectChargingComponent: (id: ChargingComponentId | null) => void;
}

const CHARGING_MODES: { id: ChargingViewMode; label: string; short: string }[] = [
  { id: 'wired', label: 'WIRED USB-C', short: 'USB-C Cable' },
  { id: 'wireless', label: 'WIRELESS QI', short: 'Inductive Dock' },
  { id: 'battery-view', label: 'BATTERY VIEW', short: '1S Li-Po + BMS' },
  { id: 'dock-view', label: 'CHARGING DOCK VIEW', short: 'Dock Inspection' },
  { id: 'power-flow', label: 'POWER FLOW VIEW', short: '3D Energy Path' },
  { id: 'exploded-charging', label: 'EXPLODED CHARGING VIEW', short: '17-Layer Stack' },
];

export const ChargingDashboardPanel: React.FC<ChargingDashboardPanelProps> = ({
  chargingMode,
  powerFlowType,
  telemetry,
  showDockInScene,
  selectedChargingId,
  onSelectChargingMode,
  onSetPowerFlowType,
  onSetChargingState,
  onSetBatteryPercent,
  onToggleShowDock,
  onSelectChargingComponent,
}) => {
  const selectedSpec = selectedChargingId
    ? CHARGING_COMPONENT_BY_ID[selectedChargingId]
    : null;

  const activeFlowPath =
    chargingMode === 'wired'
      ? 'wired'
      : chargingMode === 'wireless'
        ? 'wireless'
        : powerFlowType;
  const flowStages = getPowerFlowStages(activeFlowPath);

  const stateColor =
    telemetry.chargingState === 'error'
      ? 'text-rose-400'
      : telemetry.chargingState === 'fully-charged'
        ? 'text-emerald-400'
        : telemetry.chargingState === 'charging'
          ? 'text-sky-300'
          : telemetry.chargingState === 'low-battery'
            ? 'text-amber-400'
            : 'text-slate-300';

  return (
    <div className="flex-1 overflow-y-auto cad-scroll p-3.5 space-y-4">
      {/* Header & Conceptual Simulation Notice */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-display font-bold tracking-wide text-sky-300 uppercase">
            Power & Charging Engineering
          </h3>
          {chargingMode !== 'none' && (
            <button
              type="button"
              onClick={() => onSelectChargingMode('none')}
              className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
            >
              Exit Mode
            </button>
          )}
        </div>
        <p className="text-[10px] text-slate-400 mt-1 leading-snug">
          Simulated engineering telemetry & conceptual architecture — pending real hardware validation.
        </p>
      </div>

      {/* 1. Charging Mode Selector (All 6 Required Buttons) */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium text-slate-300">Charging Mode Selector</div>
        <div className="grid grid-cols-2 gap-1.5">
          {CHARGING_MODES.map((m) => {
            const active = chargingMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectChargingMode(m.id)}
                className={`px-2 py-1.5 rounded border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                    : 'bg-[#151c2c] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                <div className="text-[10px] font-semibold leading-tight">{m.label}</div>
                <div className="text-[9.5px] text-slate-400 mt-0.5">{m.short}</div>
              </button>
            );
          })}
        </div>

        <label className="flex items-center justify-between pt-1 text-[11px] text-slate-300 cursor-pointer">
          <span>Show Charging Dock beside Robot</span>
          <input
            type="checkbox"
            checked={showDockInScene}
            onChange={onToggleShowDock}
            className="accent-sky-400 cursor-pointer"
          />
        </label>
      </div>

      {/* 2. Interactive Charging State Demo Controls */}
      <div className="pt-3 border-t border-slate-800/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-300">Charging State Controls</span>
          <span className={`text-[10px] font-mono-tech uppercase ${stateColor}`}>
            {telemetry.chargingState}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => onSetChargingState('disconnected')}
            className="px-1.5 py-1 rounded bg-[#151c2c] border border-slate-800 hover:border-slate-500 text-[10px] text-slate-300 cursor-pointer"
          >
            Disconnect
          </button>
          <button
            type="button"
            onClick={() => onSetChargingState('connected')}
            className="px-1.5 py-1 rounded bg-[#151c2c] border border-slate-800 hover:border-sky-400 text-[10px] text-slate-200 cursor-pointer"
          >
            Connected
          </button>
          <button
            type="button"
            onClick={() => onSetChargingState('charging')}
            className="px-1.5 py-1 rounded bg-sky-500/20 border border-sky-400/60 text-[10px] font-medium text-sky-200 cursor-pointer"
          >
            Charge
          </button>
          <button
            type="button"
            onClick={() => onSetChargingState('fully-charged')}
            className="px-1.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-[10px] text-emerald-200 cursor-pointer"
          >
            Full 100%
          </button>
          <button
            type="button"
            onClick={() => onSetChargingState('low-battery')}
            className="px-1.5 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-[10px] text-amber-200 cursor-pointer"
          >
            Low 12%
          </button>
          <button
            type="button"
            onClick={() => onSetChargingState('error')}
            className="px-1.5 py-1 rounded bg-rose-500/15 border border-rose-500/40 text-[10px] text-rose-200 cursor-pointer"
          >
            Fault
          </button>
        </div>

        {/* Battery Percentage Scrubber */}
        <div className="flex items-center gap-2 pt-0.5">
          <label htmlFor="sim-battery-slider" className="text-[10.5px] text-slate-400 w-16 shrink-0">
            Sim Charge
          </label>
          <input
            id="sim-battery-slider"
            type="range"
            min={5}
            max={100}
            value={telemetry.percentage}
            onChange={(e) => onSetBatteryPercent(Number(e.target.value))}
            className="cad-range flex-1"
          />
          <span className="font-mono-tech text-[11px] text-sky-300 w-9 text-right">
            {telemetry.percentage}%
          </span>
        </div>
      </div>

      {/* 3. Battery Panel (Simulated Telemetry Explicitly Labeled) */}
      <div className="pt-3 border-t border-slate-800/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-200">
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
            <span>Battery Panel (Simulated)</span>
          </span>
          <span className="font-mono-tech text-xs font-bold text-white">
            {telemetry.percentage}%
          </span>
        </div>

        {/* Battery Bar */}
        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              telemetry.chargingState === 'error'
                ? 'bg-rose-500'
                : telemetry.percentage <= 20
                  ? 'bg-amber-400'
                  : telemetry.percentage >= 99
                    ? 'bg-emerald-400'
                    : 'bg-sky-400'
            }`}
            style={{ width: `${telemetry.percentage}%` }}
          />
        </div>

        <dl className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[10.5px]">
          <div>
            <dt className="text-slate-400">Voltage (Sim)</dt>
            <dd className="font-mono-tech text-slate-100">{telemetry.voltageV.toFixed(2)} V (3.7V nom)</dd>
          </div>
          <div>
            <dt className="text-slate-400">Capacity (Target)</dt>
            <dd className="font-mono-tech text-slate-100">
              {CONCEPTUAL_BATTERY_SPECS.capacityMah} mAh / {CONCEPTUAL_BATTERY_SPECS.energyWh} Wh
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Charging State</dt>
            <dd className={`font-mono-tech ${stateColor}`}>{telemetry.chargingState}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Temp (Placeholder)</dt>
            <dd className="font-mono-tech text-slate-100">{telemetry.temperatureC.toFixed(1)} °C</dd>
          </div>
          <div>
            <dt className="text-slate-400">Est. Charge Time</dt>
            <dd className="font-mono-tech text-slate-100">
              {telemetry.estimatedChargeTimeMin !== null
                ? `${telemetry.estimatedChargeTimeMin} min (sim)`
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Est. Runtime</dt>
            <dd className="font-mono-tech text-slate-100">~{telemetry.estimatedRuntimeMin} min (sim)</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-slate-400">Battery Health (Placeholder)</dt>
            <dd className="font-mono-tech text-emerald-300">{telemetry.healthPlaceholder}</dd>
          </div>
        </dl>
      </div>

      {/* 4. Charging Panel (Simulated Demo Values) */}
      <div className="pt-3 border-t border-slate-800/80 space-y-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-200">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>Charging Panel (Simulated)</span>
        </div>

        <dl className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[10.5px]">
          <div>
            <dt className="text-slate-400">Charging Mode</dt>
            <dd className="font-mono-tech text-sky-300">
              {telemetry.activeMethod === 'wired-usbc'
                ? 'Wired USB-C'
                : telemetry.activeMethod === 'wireless-qi'
                  ? 'Wireless Qi'
                  : 'Standby'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Dock Connection</dt>
            <dd className="font-mono-tech text-slate-100">{telemetry.dockState}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Input Power (Sim)</dt>
            <dd className="font-mono-tech text-amber-200">
              {telemetry.inputPowerW.toFixed(2)} W ({telemetry.inputVoltageV.toFixed(1)}V)
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Charge Current</dt>
            <dd className="font-mono-tech text-amber-200">{telemetry.chargingCurrentMa} mA</dd>
          </div>
        </dl>

        {telemetry.armMovementLocked && (
          <div className="p-2 rounded bg-sky-950/40 border border-sky-500/35 text-[10px] text-sky-200 flex items-start gap-1.5 leading-snug">
            <Power className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-400" />
            <span>
              Servo Arm Safety Lock Active: unnecessary arm motion is disabled while docked/charging.
            </span>
          </div>
        )}
      </div>

      {/* 5. Dynamic Power Flow Path Selector & Stage Chain */}
      <div className="pt-3 border-t border-slate-800/80 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-200">Power Flow Architecture</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSetPowerFlowType('wired')}
              className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer ${
                activeFlowPath === 'wired'
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                  : 'bg-[#151c2c] text-slate-400 border-slate-800'
              }`}
            >
              <Cable className="w-2.5 h-2.5 inline mr-0.5" />
              Wired
            </button>
            <button
              type="button"
              onClick={() => onSetPowerFlowType('wireless')}
              className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer ${
                activeFlowPath === 'wireless'
                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
                  : 'bg-[#151c2c] text-slate-400 border-slate-800'
              }`}
            >
              <Wifi className="w-2.5 h-2.5 inline mr-0.5" />
              Qi Wireless
            </button>
          </div>
        </div>

        <ol className="space-y-1 text-[10px]">
          {flowStages.map((stage, i) => (
            <li
              key={stage.id}
              className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#0b0f17] border border-slate-800/80"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: stage.color }}
              />
              <span className="font-mono-tech text-slate-400 w-4 shrink-0">{i + 1}.</span>
              <span className="text-slate-100 font-medium truncate">{stage.label}</span>
            </li>
          ))}
        </ol>
        {activeFlowPath === 'wireless' && (
          <p className="text-[9.5px] text-slate-400 leading-snug">
            Inductive transfer lines are a conceptual engineering visualization only — not visible electromagnetic radiation.
          </p>
        )}
      </div>

      {/* 6. Selected Charging Component Inspector or 17-Layer Quick Picker */}
      <div className="pt-3 border-t border-slate-800/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-200">
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>Charging Component Inspector</span>
          </span>
          {selectedSpec && (
            <button
              type="button"
              onClick={() => onSelectChargingComponent(null)}
              className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
            >
              All 17
            </button>
          )}
        </div>

        {selectedSpec ? (
          <div
            data-testid="charging-component-spec"
            className="p-2.5 rounded-md bg-[#0b0f17] border border-sky-500/45 space-y-2 text-[10.5px]"
          >
            <div className="font-mono-tech text-[10px] text-amber-400">
              Layer {String(selectedSpec.layerNumber).padStart(2, '0')} · {selectedSpec.validationStatus}
            </div>
            <div className="text-xs font-display font-semibold text-white">
              {selectedSpec.name}
            </div>
            <p className="text-slate-300 leading-snug">{selectedSpec.purpose}</p>
            <div className="space-y-1 pt-1 border-t border-slate-800">
              <div>
                <span className="text-slate-400">Dims: </span>
                <span className="font-mono-tech text-slate-200">{selectedSpec.dimensions}</span>
              </div>
              <div>
                <span className="text-slate-400">Electrical: </span>
                <span className="font-mono-tech text-sky-300">{selectedSpec.electricalSpec}</span>
              </div>
              <div>
                <span className="text-slate-400">Placement: </span>
                <span className="text-slate-200">{selectedSpec.mountingPosition}</span>
              </div>
            </div>
            <div className="p-1.5 rounded bg-amber-950/30 border border-amber-500/35 text-[10px] text-amber-200/95 flex items-start gap-1.5">
              <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5 text-amber-400" />
              <span>{selectedSpec.safetyNote}</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-1 max-h-40 overflow-y-auto cad-scroll pr-1">
            {CHARGING_COMPONENTS.map((comp) => (
              <button
                key={comp.id}
                type="button"
                onClick={() => onSelectChargingComponent(comp.id)}
                className="w-full text-left px-2 py-1 rounded bg-[#151c2c] border border-slate-800 hover:border-sky-400/60 flex items-center gap-2 text-[10.5px] text-slate-200 cursor-pointer"
              >
                <span className="font-mono-tech text-amber-400 w-5 shrink-0">
                  {String(comp.layerNumber).padStart(2, '0')}
                </span>
                <span className="truncate">{comp.shortName}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 7. Electrical Safety & Validation Notes */}
      <div className="pt-3 border-t border-slate-800/80 space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Electrical Safety Notes</span>
        </div>
        <ul className="space-y-1 text-[10px] text-slate-400 leading-snug">
          {CHARGING_SAFETY_REQUIREMENTS.map((note, idx) => (
            <li key={idx} className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3 h-3 text-slate-500 shrink-0 mt-0.5" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

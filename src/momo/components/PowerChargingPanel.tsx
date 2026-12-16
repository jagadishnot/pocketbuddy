import React from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Cable,
  Layers,
  Moon,
  Zap,
} from 'lucide-react';
import type { MomoChargingMode, MomoPowerFault } from '../types';

interface PowerChargingPanelProps {
  chargingMode: MomoChargingMode;
  batteryPercent: number;
  sleepMode: boolean;
  powerFault: MomoPowerFault;
  showPowerFlow3D: boolean;
  onSelectChargingMode: (mode: MomoChargingMode) => void;
  onChangeBatteryPercent: (pct: number) => void;
  onToggleSleepMode: () => void;
  onSelectPowerFault: (fault: MomoPowerFault) => void;
  onTogglePowerFlow3D: () => void;
  onExplodeChargingView: () => void;
}

export const PowerChargingPanel: React.FC<PowerChargingPanelProps> = ({
  chargingMode,
  batteryPercent,
  sleepMode,
  powerFault,
  showPowerFlow3D,
  onSelectChargingMode,
  onChangeBatteryPercent,
  onToggleSleepMode,
  onSelectPowerFault,
  onTogglePowerFlow3D,
  onExplodeChargingView,
}) => {
  // Purely simulated telemetry derived from selected UI state
  const isCharging = chargingMode !== 'none' && powerFault === 'none' && batteryPercent < 100;
  const voltageV = Number((3.35 + (batteryPercent / 100) * 0.85).toFixed(2));
  const currentMa =
    powerFault === 'overcurrent'
      ? 3150
      : isCharging
        ? chargingMode === 'wired'
          ? 1480
          : 790
        : sleepMode
          ? -115
          : -410;
  const tempC =
    powerFault === 'overtemp'
      ? 54.2
      : chargingMode === 'wireless'
        ? 36.4
        : chargingMode === 'wired'
          ? 34.1
          : 29.8;
  const coilAlignmentPct =
    chargingMode !== 'wireless' ? 0 : powerFault === 'misaligned_coil' ? 34 : 96;

  return (
    <div className="cad-scroll flex-1 space-y-4 overflow-y-auto p-4">
      {/* Mandatory Honest Simulated Telemetry Banner */}
      <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3">
        <div className="font-mono-tech text-[10px] font-bold tracking-wide text-amber-200">
          SIMULATED TELEMETRY — NOT REAL HARDWARE MEASUREMENTS.
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-amber-100/85">
          All voltage, current, temperature, and coil alignment values below are simulated for CAD
          engineering visualization.
        </p>
      </div>

      {/* Dual Charging Connection Controls */}
      <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
        <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
          Dual Charging System Controls
        </h2>

        <div className="mt-2.5 space-y-2">
          <button
            type="button"
            onClick={() => onSelectChargingMode('wireless')}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
              chargingMode === 'wireless'
                ? 'border-cyan-400 bg-cyan-500/15 text-white'
                : 'border-white/10 bg-[#0f1522] text-slate-300 hover:border-white/25'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Zap className="h-4 w-4 text-cyan-300" />
              <div>
                <div className="text-xs font-semibold">Wireless Charging Cradle (5W Qi)</div>
                <div className="text-[10px] text-slate-400">
                  Rx Coil → Rectifier → Charger IC · Auto sleep tuck
                </div>
              </div>
            </div>
            <span className="font-mono-tech text-[10px] text-cyan-300">
              {chargingMode === 'wireless' ? 'CONNECTED' : 'CONNECT'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectChargingMode('wired')}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
              chargingMode === 'wired'
                ? 'border-amber-400 bg-amber-500/15 text-white'
                : 'border-white/10 bg-[#0f1522] text-slate-300 hover:border-white/25'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Cable className="h-4 w-4 text-amber-300" />
              <div>
                <div className="text-xs font-semibold">Wired USB-C (5V / 2A Target)</div>
                <div className="text-[10px] text-slate-400">
                  Rear port → Charger Controller → BMS Protection
                </div>
              </div>
            </div>
            <span className="font-mono-tech text-[10px] text-amber-300">
              {chargingMode === 'wired' ? 'CONNECTED' : 'CONNECT'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectChargingMode('none')}
            className={`w-full rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              chargingMode === 'none'
                ? 'border-white/35 bg-white/10 text-white'
                : 'border-white/10 bg-[#0f1522] text-slate-400 hover:text-white'
            }`}
          >
            Disconnect Charger (Battery Powered)
          </button>
        </div>

        {/* Quick Battery State & Inspection Actions */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onSelectPowerFault('none');
              onSelectChargingMode(chargingMode === 'none' ? 'wired' : chargingMode);
            }}
            className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 py-1.5 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/20"
          >
            Charge
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectPowerFault('none');
              onChangeBatteryPercent(100);
            }}
            className="rounded-lg border border-emerald-400/40 bg-emerald-500/10 py-1.5 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/20"
          >
            Full 100%
          </button>
          <button
            type="button"
            onClick={() => onChangeBatteryPercent(12)}
            className="rounded-lg border border-rose-400/40 bg-rose-500/10 py-1.5 text-[11px] font-medium text-rose-200 hover:bg-rose-500/20"
          >
            Low Battery
          </button>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onTogglePowerFlow3D}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-medium transition-colors ${
              showPowerFlow3D
                ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                : 'border-white/15 bg-[#0f1522] text-slate-300 hover:text-white'
            }`}
          >
            <BatteryCharging className="h-3.5 w-3.5" />
            <span>Power Flow View</span>
          </button>
          <button
            type="button"
            onClick={onExplodeChargingView}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#0f1522] py-1.5 text-[11px] font-medium text-slate-300 hover:border-cyan-400/60 hover:text-white"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Exploded Charging</span>
          </button>
        </div>
      </section>

      {/* Simulated Live Telemetry Grid */}
      <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200">
            Simulated Battery Telemetry
          </span>
          <span className="font-mono-tech text-sm font-semibold text-cyan-300">
            {Math.round(batteryPercent)}%
          </span>
        </div>

        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all ${
              powerFault !== 'none' || batteryPercent < 20
                ? 'bg-rose-400'
                : chargingMode !== 'none'
                  ? 'bg-cyan-400'
                  : 'bg-emerald-400'
            }`}
            style={{ width: `${Math.round(batteryPercent)}%` }}
          />
        </div>

        <input
          type="range"
          min={5}
          max={100}
          step={1}
          value={Math.round(batteryPercent)}
          onChange={(e) => onChangeBatteryPercent(Number(e.target.value))}
          aria-label="Charging Progress Slider"
          className="cad-range mt-3 w-full"
        />

        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-white/10 bg-[#0d1320] p-2">
            <div className="text-[10px] text-slate-400">Cell Voltage (Sim)</div>
            <div className="font-mono-tech text-sm font-semibold text-white">{voltageV} V</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0d1320] p-2">
            <div className="text-[10px] text-slate-400">Rail Current (Sim)</div>
            <div
              className={`font-mono-tech text-sm font-semibold ${
                powerFault === 'overcurrent'
                  ? 'text-rose-300'
                  : currentMa > 0
                    ? 'text-cyan-300'
                    : 'text-slate-200'
              }`}
            >
              {currentMa > 0 ? `+${currentMa}` : currentMa} mA
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0d1320] p-2">
            <div className="text-[10px] text-slate-400">Thermal NTC (Sim)</div>
            <div
              className={`font-mono-tech text-sm font-semibold ${
                tempC > 45 ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {tempC.toFixed(1)} °C
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0d1320] p-2">
            <div className="text-[10px] text-slate-400">Qi Coil Alignment</div>
            <div className="font-mono-tech text-sm font-semibold text-amber-300">
              {chargingMode === 'wireless' ? `${coilAlignmentPct}%` : 'N/A'}
            </div>
          </div>
        </div>

        {/* Cozy Sleep Mode Toggle */}
        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Moon className="h-3.5 w-3.5 text-violet-300" />
            <span>Cozy Sleep Mode (Seated Tuck)</span>
          </div>
          <button
            type="button"
            onClick={onToggleSleepMode}
            className={`rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
              sleepMode
                ? 'border-violet-400 bg-violet-500/20 text-violet-200'
                : 'border-white/15 bg-[#0f1522] text-slate-300 hover:text-white'
            }`}
          >
            {sleepMode ? 'Wake Momo' : 'Sleep Mode'}
          </button>
        </div>
      </section>

      {/* BMS Fault Simulation Controls */}
      <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
        <div className="flex items-center gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 text-rose-300" />
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
            BMS Fault Simulation
          </h2>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'none', label: 'Normal Operation' },
              { id: 'overtemp', label: 'Over-Temp (>50°C)' },
              { id: 'overcurrent', label: 'Over-Current Trip' },
              { id: 'misaligned_coil', label: 'Qi Coil Misaligned' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onSelectPowerFault(f.id)}
              className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                powerFault === f.id
                  ? f.id === 'none'
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
                    : 'border-rose-400 bg-rose-500/20 text-rose-100'
                  : 'border-white/10 bg-[#0f1522] text-slate-300 hover:border-white/25'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {powerFault !== 'none' && (
          <p className="mt-2 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1.5 text-[11px] text-rose-200">
            Simulated BMS protection engaged ({powerFault.replace('_', ' ')}): charging paused and
            warning halo active on the 3D plinth.
          </p>
        )}
      </section>
    </div>
  );
};

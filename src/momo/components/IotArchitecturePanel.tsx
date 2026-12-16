import React, { useState } from 'react';
import { Radio, Wifi } from 'lucide-react';
import type { MomoProviderStatus } from '../types';

type FlowFilter = 'all' | 'request' | 'response' | 'power' | 'sensor' | 'ai';

interface IotArchitecturePanelProps {
  providerStatus: MomoProviderStatus;
  showIotNetwork3D: boolean;
  onToggleIotNetwork3D: () => void;
}

const FLOW_FILTERS: { id: FlowFilter; label: string; color: string }[] = [
  { id: 'all', label: 'All Flows', color: '#38bdf8' },
  { id: 'request', label: 'Request Flow', color: '#22d3ee' },
  { id: 'ai', label: 'AI Response', color: '#a78bfa' },
  { id: 'response', label: 'Actuator Cmd', color: '#34d399' },
  { id: 'sensor', label: 'Sensor Flow', color: '#f472b6' },
  { id: 'power', label: 'Power Flow', color: '#f59e0b' },
];

export const IotArchitecturePanel: React.FC<IotArchitecturePanelProps> = ({
  providerStatus,
  showIotNetwork3D,
  onToggleIotNetwork3D,
}) => {
  const [filter, setFilter] = useState<FlowFilter>('all');

  const isFlowActive = (kind: Exclude<FlowFilter, 'all'>) => filter === 'all' || filter === kind;

  return (
    <div className="cad-scroll flex-1 space-y-4 overflow-y-auto p-4">
      <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-amber-200">
            Conceptual IoT & Robotics Architecture
          </span>
          <span className="font-mono-tech text-[10px] text-amber-300">CONCEPTUAL</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-amber-100/85">
          Conceptual system topology illustrating how the cloud LLM backend links to Momo’s local
          compute board, ESP32-S3 actuator bus, sensors, and power rail until physical hardware is
          connected.
        </p>
      </div>

      {/* Flow Filter Strip + 3D RF Toggle */}
      <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
            Animated Data Flow Paths
          </h2>
          <button
            type="button"
            onClick={onToggleIotNetwork3D}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition-colors ${
              showIotNetwork3D
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                : 'border-white/15 bg-[#0f1522] text-slate-300 hover:text-white'
            }`}
          >
            <Wifi className="h-3 w-3" />
            <span>{showIotNetwork3D ? '3D RF Rings On' : 'Show 3D RF Rings'}</span>
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {FLOW_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-md border px-2 py-1 text-[10px] font-medium transition-colors ${
                filter === f.id
                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                  : 'border-white/10 bg-[#0f1522] text-slate-300 hover:border-white/25'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Interactive Animated SVG Topology Diagram */}
        <div className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-[#0a0f1a] p-2">
          <svg viewBox="0 0 340 420" className="h-auto w-full" role="img" aria-label="PocketBuddy AI Momo IoT Architecture Diagram">
            <defs>
              <style>{`
                .flow-line { stroke-dasharray: 6 5; animation: momoDash 1.4s linear infinite; }
                .flow-rev { stroke-dasharray: 6 5; animation: momoDashRev 1.4s linear infinite; }
                @keyframes momoDash { to { stroke-dashoffset: -22; } }
                @keyframes momoDashRev { to { stroke-dashoffset: 22; } }
              `}</style>
            </defs>

            {/* CLOUD LAYER */}
            <rect x="8" y="8" width="324" height="66" rx="10" fill="#101829" stroke="#334155" strokeDasharray="3 3" />
            <text x="18" y="23" fill="#94a3b8" fontSize="9" fontWeight="600">CLOUD AI PROVIDERS (HTTPS / TLS)</text>

            <rect x="18" y="30" width="144" height="36" rx="7" fill="#172036" stroke={providerStatus.openaiConfigured ? '#34d399' : '#475569'} />
            <text x="90" y="45" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="600">OpenAI Responses API</text>
            <text x="90" y="58" textAnchor="middle" fill={providerStatus.openaiConfigured ? '#34d399' : '#94a3b8'} fontSize="8">
              {providerStatus.openaiConfigured ? 'Key Configured' : 'Key Not Set'}
            </text>

            <rect x="178" y="30" width="144" height="36" rx="7" fill="#172036" stroke={providerStatus.geminiConfigured ? '#22d3ee' : '#475569'} />
            <text x="250" y="45" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="600">Google Gemini API</text>
            <text x="250" y="58" textAnchor="middle" fill={providerStatus.geminiConfigured ? '#22d3ee' : '#94a3b8'} fontSize="8">
              {providerStatus.geminiConfigured ? 'Key Configured' : 'Key Not Set'}
            </text>

            {/* BACKEND + FRONTEND LAYER */}
            <rect x="18" y="102" width="144" height="44" rx="8" fill="#162138" stroke="#38bdf8" />
            <text x="90" y="121" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontWeight="600">Secure AI Backend</text>
            <text x="90" y="135" textAnchor="middle" fill="#94a3b8" fontSize="8">Express · Tools · SQLite</text>

            <rect x="178" y="102" width="144" height="44" rx="8" fill="#162138" stroke="#818cf8" />
            <text x="250" y="121" textAnchor="middle" fill="#e0e7ff" fontSize="10" fontWeight="600">Frontend Dashboard</text>
            <text x="250" y="135" textAnchor="middle" fill="#94a3b8" fontSize="8">3D CAD · Chat · Voice</text>

            {/* WIRELESS LINK */}
            <rect x="86" y="168" width="168" height="24" rx="12" fill="#0f1b2e" stroke="#22d3ee" strokeOpacity="0.6" />
            <text x="170" y="183" textAnchor="middle" fill="#67e8f9" fontSize="9" fontWeight="600">
              Wi-Fi / BLE Wireless Link (Conceptual)
            </text>

            {/* ROBOT COMPUTE LAYER */}
            <rect x="18" y="214" width="144" height="46" rx="8" fill="#14232c" stroke="#10b981" />
            <text x="90" y="233" textAnchor="middle" fill="#d1fae5" fontSize="10" fontWeight="600">Main AI Compute Board</text>
            <text x="90" y="247" textAnchor="middle" fill="#94a3b8" fontSize="8">RPi Zero 2 W · Audio/Vision</text>

            <rect x="178" y="214" width="144" height="46" rx="8" fill="#1b1b36" stroke="#a78bfa" />
            <text x="250" y="233" textAnchor="middle" fill="#ede9fe" fontSize="10" fontWeight="600">ESP32-S3 MCU</text>
            <text x="250" y="247" textAnchor="middle" fill="#94a3b8" fontSize="8">60Hz OLED · PWM Servos</text>

            {/* PERIPHERALS LAYER */}
            <rect x="14" y="286" width="74" height="42" rx="7" fill="#151d2e" stroke="#f472b6" />
            <text x="51" y="304" textAnchor="middle" fill="#fce7f3" fontSize="9" fontWeight="600">Sensors</text>
            <text x="51" y="317" textAnchor="middle" fill="#94a3b8" fontSize="7.5">Touch·IMU·Cam</text>

            <rect x="94" y="286" width="74" height="42" rx="7" fill="#151d2e" stroke="#38bdf8" />
            <text x="131" y="304" textAnchor="middle" fill="#e0f2fe" fontSize="9" fontWeight="600">Mic &amp; Spkr</text>
            <text x="131" y="317" textAnchor="middle" fill="#94a3b8" fontSize="7.5">I2S Audio Bus</text>

            <rect x="174" y="286" width="74" height="42" rx="7" fill="#151d2e" stroke="#22d3ee" />
            <text x="211" y="304" textAnchor="middle" fill="#cffafe" fontSize="9" fontWeight="600">OLED Face</text>
            <text x="211" y="317" textAnchor="middle" fill="#94a3b8" fontSize="7.5">25 Expressions</text>

            <rect x="254" y="286" width="74" height="42" rx="7" fill="#151d2e" stroke="#34d399" />
            <text x="291" y="304" textAnchor="middle" fill="#d1fae5" fontSize="9" fontWeight="600">Servos</text>
            <text x="291" y="317" textAnchor="middle" fill="#94a3b8" fontSize="7.5">Head·Arms·Legs</text>

            {/* POWER LAYER */}
            <rect x="18" y="356" width="144" height="48" rx="8" fill="#231c14" stroke="#f59e0b" />
            <text x="90" y="376" textAnchor="middle" fill="#fef3c7" fontSize="10" fontWeight="600">Battery &amp; BMS</text>
            <text x="90" y="390" textAnchor="middle" fill="#fcd34d" fontSize="8">3.7V Li-Po · Isolated Rails</text>

            <rect x="178" y="356" width="144" height="48" rx="8" fill="#14222c" stroke="#22d3ee" />
            <text x="250" y="376" textAnchor="middle" fill="#cffafe" fontSize="10" fontWeight="600">Charging System</text>
            <text x="250" y="390" textAnchor="middle" fill="#67e8f9" fontSize="8">USB-C 5V/2A · Qi Dock 5W</text>

            {/* ANIMATED FLOW LINES */}
            {/* Request flow: Dashboard -> Backend -> Cloud */}
            {isFlowActive('request') && (
              <g stroke="#22d3ee" strokeWidth="2" fill="none">
                <line x1="178" y1="118" x2="162" y2="118" className="flow-line" />
                <path d="M 75 102 L 75 66" className="flow-line" />
                <path d="M 110 102 L 220 66" className="flow-line" />
              </g>
            )}

            {/* AI Response flow: Cloud -> Backend -> Dashboard & Compute */}
            {isFlowActive('ai') && (
              <g stroke="#a78bfa" strokeWidth="2" fill="none">
                <path d="M 248 66 L 130 102" className="flow-line" />
                <path d="M 96 66 L 96 102" className="flow-line" />
                <line x1="162" y1="132" x2="178" y2="132" className="flow-line" />
                <path d="M 115 146 L 145 168" className="flow-line" />
                <path d="M 145 192 L 100 214" className="flow-line" />
              </g>
            )}

            {/* Actuator / Response command flow: Compute -> ESP32-S3 -> OLED & Servos */}
            {isFlowActive('response') && (
              <g stroke="#34d399" strokeWidth="2" fill="none">
                <line x1="162" y1="237" x2="178" y2="237" className="flow-line" />
                <path d="M 230 260 L 211 286" className="flow-line" />
                <path d="M 272 260 L 291 286" className="flow-line" />
                <path d="M 112 260 L 131 286" className="flow-line" />
              </g>
            )}

            {/* Sensor feedback flow: Sensors & Mic -> Compute & ESP32 */}
            {isFlowActive('sensor') && (
              <g stroke="#f472b6" strokeWidth="2" fill="none">
                <path d="M 51 286 L 75 260" className="flow-line" />
                <path d="M 66 286 L 200 260" className="flow-line" />
                <path d="M 122 286 L 95 260" className="flow-line" />
              </g>
            )}

            {/* Power flow: Charging -> Battery/BMS -> Compute & Servos */}
            {isFlowActive('power') && (
              <g stroke="#f59e0b" strokeWidth="2.2" fill="none">
                <line x1="178" y1="380" x2="162" y2="380" className="flow-line" />
                <path d="M 76 356 L 76 260" className="flow-line" />
                <path d="M 118 356 L 278 328" className="flow-line" />
              </g>
            )}
          </svg>
        </div>

        {/* Legend */}
        <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10px] text-slate-300">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            <span>Request Flow (UI → API)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-violet-400" />
            <span>AI Plan Flow (LLM → Momo)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>Actuator Sync (OLED/Servos)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-pink-400" />
            <span>Sensor Telemetry (Touch/IMU)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span>Isolated Power Rails</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Radio className="h-3 w-3 text-cyan-300" />
            <span>Wi-Fi 6 / BLE 5.0 (Conceptual)</span>
          </div>
        </div>
      </section>
    </div>
  );
};

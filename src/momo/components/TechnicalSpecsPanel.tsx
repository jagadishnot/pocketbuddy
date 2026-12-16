import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  computeMomoPrototypeMassGrams,
  MOMO_HARDWARE_COMPONENTS,
} from '../data/hardwareCatalog';
import type { MomoAssistantSettings, MomoProviderStatus } from '../types';

interface TechnicalSpecsPanelProps {
  settings: MomoAssistantSettings;
  providerStatus: MomoProviderStatus;
  onUpdateSettings: (patch: Partial<MomoAssistantSettings>) => void;
}

export const TechnicalSpecsPanel: React.FC<TechnicalSpecsPanelProps> = ({
  settings,
  providerStatus,
  onUpdateSettings,
}) => {
  const catalogMassG = computeMomoPrototypeMassGrams();
  const activeProviderLabel =
    settings.provider === 'openai'
      ? `OpenAI (${settings.openaiModel})`
      : settings.provider === 'gemini'
        ? `Google Gemini (${settings.geminiModel})`
        : providerStatus.recommendedProvider === 'openai'
          ? `Auto → OpenAI (${settings.openaiModel})`
          : providerStatus.recommendedProvider === 'gemini'
            ? `Auto → Gemini (${settings.geminiModel})`
            : 'Auto (API Key Not Configured)';

  const specRows: Array<{ label: string; value: string; status: string }> = [
    {
      label: 'Envelope Dimensions',
      value: `${settings.cadHeightMm} × ${settings.cadWidthMm} × ${settings.cadDepthMm} mm`,
      status: 'Conceptual',
    },
    {
      label: 'Target Mass / BOM Sum',
      value: `${settings.cadTargetWeightG} g target (${catalogMassG} g est. across ${MOMO_HARDWARE_COMPONENTS.length} parts)`,
      status: 'Conceptual',
    },
    {
      label: 'Mechanical Form',
      value: 'Compact mini AI companion (45% rounded-rect head, 35% torso, 20% legs & feet)',
      status: 'Conceptual',
    },
    {
      label: 'Estimated Power Draw',
      value: '2.2 W idle · 5.4 W active voice/motion · 8.0 W peak (runtime unvalidated)',
      status: 'Not Validated',
    },
    {
      label: 'Battery Capacity Target',
      value: '3.7 V single-cell Li-Po · 1600 mAh (~5.92 Wh) + inline BMS (runtime unvalidated)',
      status: 'Conceptual',
    },
    {
      label: 'Servo Architecture',
      value: '2-DOF Head + 4 Arm + 2 Mitten-Paw + 4 Leg Hip/Knee Micro-Actuators (5V isolated)',
      status: 'Conceptual',
    },
    {
      label: 'Face Display',
      value: '2.4" rounded-rect glossy OLED · 60 fps · 25+ animated expressions',
      status: 'Conceptual',
    },
    {
      label: 'Dual Processors',
      value: 'Raspberry Pi Zero 2 W (AI/Audio) + ESP32-S3 (Real-Time Motion/OLED)',
      status: 'Reference Spec',
    },
    {
      label: 'Connected AI Provider',
      value: activeProviderLabel,
      status: providerStatus.verifiedProvider ? 'Live Verified' : 'Server Configured Check',
    },
    {
      label: 'Communications',
      value: 'Wi-Fi 2.4/5 GHz, BLE 5.0, UART/SPI/I2C/I2S internal buses',
      status: 'Conceptual',
    },
    {
      label: 'Dual Charging System',
      value: 'Rear USB-C (5V/1.5A wired) + Compact Wireless Charging Cradle (5W Qi)',
      status: 'Conceptual',
    },
    {
      label: 'Software Stack',
      value: 'React + Three.js R3F + Express API + OpenAI/Gemini + SQLite Memory',
      status: 'Implemented Prototype',
    },
  ];

  return (
    <div className="cad-scroll flex-1 space-y-4 overflow-y-auto p-4">
      <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3">
        <div className="text-xs font-semibold text-amber-200">
          Conceptual Engineering Specification Notice
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-amber-100/85">
          All physical dimensions, weights, thermal estimates, and electrical targets below are
          labeled <strong>Conceptual</strong> or <strong>Not Validated</strong> until physical
          hardware prototyping and laboratory testing are completed.
        </p>
      </div>

      {/* Adjustable Conceptual CAD Dimensions */}
      <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-300" />
            <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
              Adjustable CAD Target Envelope
            </h2>
          </div>
          <span className="font-mono-tech text-[10px] text-amber-300">Conceptual</span>
        </div>

        <div className="mt-3 space-y-2.5">
          {[
            {
              key: 'cadHeightMm' as const,
              label: 'Height (105–155 mm)',
              min: 105,
              max: 155,
              unit: 'mm',
            },
            {
              key: 'cadWidthMm' as const,
              label: 'Width (75–115 mm)',
              min: 75,
              max: 115,
              unit: 'mm',
            },
            {
              key: 'cadDepthMm' as const,
              label: 'Depth (65–105 mm)',
              min: 65,
              max: 105,
              unit: 'mm',
            },
            {
              key: 'cadTargetWeightG' as const,
              label: 'Target Mass (250–400 g)',
              min: 250,
              max: 400,
              unit: 'g',
            },
          ].map((dim) => (
            <label key={dim.key} className="block">
              <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                <span>{dim.label}</span>
                <span className="font-mono-tech text-cyan-300">
                  {settings[dim.key]} {dim.unit}
                </span>
              </div>
              <input
                type="range"
                min={dim.min}
                max={dim.max}
                step={dim.unit === 'g' ? 5 : 1}
                value={settings[dim.key]}
                onChange={(e) => onUpdateSettings({ [dim.key]: Number(e.target.value) })}
                className="cad-range w-full"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Complete Engineering Specs Table */}
      <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
        <h2 className="mb-2.5 font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
          System Specifications Matrix
        </h2>
        <div className="space-y-2">
          {specRows.map((row) => (
            <div
              key={row.label}
              className="rounded-lg border border-white/10 bg-[#0e1420] px-2.5 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-200">{row.label}</span>
                <span className="font-mono-tech text-[9px] uppercase text-amber-300/90">
                  {row.status}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-300">{row.value}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

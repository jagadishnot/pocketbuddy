import React from 'react';
import { ShieldAlert, X } from 'lucide-react';
import {
  ROBOT_COMPONENTS,
  SYSTEM_SPEC_SUMMARY,
  WIRE_COLOR_LEGEND,
} from '../data/componentsCatalog';
import { computeTotalEstimatedMassGrams } from '../engine/explodedLayout';
import type { ComponentId } from '../types/robot';

interface TechSpecsModalProps {
  open: boolean;
  onClose: () => void;
  onInspectComponent: (id: ComponentId) => void;
}

export const TechSpecsModal: React.FC<TechSpecsModalProps> = ({
  open,
  onClose,
  onInspectComponent,
}) => {
  if (!open) return null;

  const totalMass = computeTotalEstimatedMassGrams();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="PocketBuddy AI Technical Specifications and Bill of Materials"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl bg-[#111622] border border-slate-700/80 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-display font-semibold text-slate-100">
              PocketBuddy AI — Technical Specifications & Assembly BOM
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {SYSTEM_SPEC_SUMMARY.envelope} · Estimated Total Mass: {totalMass} g (Target: {SYSTEM_SPEC_SUMMARY.targetMassRange})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Technical Specifications"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto cad-scroll p-6 space-y-6">
          {/* Core Engineering Architecture Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-lg bg-[#0b0f17] border border-slate-800">
              <div className="text-[11px] text-slate-400">Physical Envelope</div>
              <div className="text-sm font-mono-tech font-semibold text-slate-100 mt-1">
                150 × 100 × 85 mm
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Prototype Est. Mass: <span className="font-mono-tech text-slate-200">{totalMass} g</span>
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#0b0f17] border border-slate-800">
              <div className="text-[11px] text-slate-400">Dual-Processor Compute</div>
              <div className="text-sm font-semibold text-slate-100 mt-1">
                RPi Zero 2 W + ESP32-S3
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                AI/Speech host + real-time servo/face MCU
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#0b0f17] border border-slate-800">
              <div className="text-[11px] text-slate-400">Actuator Topology</div>
              <div className="text-sm font-semibold text-slate-100 mt-1">
                8x Arm/Hand + 1x Neck
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                MG90S-class metal-geared micro servos
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#0b0f17] border border-slate-800">
              <div className="text-[11px] text-slate-400">Protected Power System</div>
              <div className="text-sm font-semibold text-slate-100 mt-1">
                2000 mAh Li-Po + BMS
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Isolated 5V Logic, 3.3V, and 5V Servo rails
              </div>
            </div>
          </div>

          {/* Safety & Validation Engineering Notice */}
          <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-100/90 leading-relaxed">
              <span className="font-semibold text-amber-300">Electrical Safety & Prototype Validation: </span>
              {SYSTEM_SPEC_SUMMARY.safetyNote} No direct unprotected lithium cell-to-module wiring is permitted; all power flows strictly through Battery → BMS Protection IC → PTC Polyfuse → Main Switch → Isolated DC-DC Regulators.
            </div>
          </div>

          {/* Color-Coded Wiring Standard */}
          <div>
            <h3 className="text-sm font-display font-semibold text-slate-100 mb-2.5">
              Internal Harness Color-Coding Standard
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {WIRE_COLOR_LEGEND.map((item) => (
                <div
                  key={item.colorName}
                  className="p-3 rounded-lg bg-[#0b0f17] border border-slate-800"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0 border border-white/20"
                      style={{ backgroundColor: item.hex }}
                    />
                    <span className="text-xs font-semibold text-slate-100">
                      {item.colorName}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">
                    {item.meaning}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Complete 16-Layer Assembly BOM Table */}
          <div>
            <h3 className="text-sm font-display font-semibold text-slate-100 mb-2.5">
              16-Layer Assembly Bill of Materials (Click any row to inspect in 3D)
            </h3>
            <div className="overflow-x-auto rounded-lg border border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0b0f17] border-b border-slate-800 text-slate-400">
                    <th className="py-2.5 px-3 font-medium">Layer</th>
                    <th className="py-2.5 px-3 font-medium">Component</th>
                    <th className="py-2.5 px-3 font-medium">Dimensions</th>
                    <th className="py-2.5 px-3 font-medium text-right">Est. Mass</th>
                    <th className="py-2.5 px-3 font-medium">Power Requirement</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {ROBOT_COMPONENTS.map((comp) => (
                    <tr
                      key={comp.id}
                      onClick={() => {
                        onInspectComponent(comp.id);
                        onClose();
                      }}
                      className="hover:bg-slate-800/45 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-3 font-mono-tech text-sky-400 font-semibold">
                        {String(comp.layerNumber).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-100">{comp.name}</div>
                        <div className="text-[11px] text-slate-400">{comp.protocol}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono-tech text-slate-300">
                        {comp.dimensions}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tech text-right text-slate-200">
                        {comp.massGrams} g
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">
                        {comp.powerRequirement}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tech text-[11px] text-slate-300 whitespace-nowrap">
                        {comp.validationStatus}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

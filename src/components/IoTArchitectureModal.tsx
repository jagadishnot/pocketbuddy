import React, { useState } from 'react';
import {
  Bell,
  Cloud,
  Cpu,
  Home,
  Mic,
  Radio,
  Smartphone,
  Wifi,
  X,
} from 'lucide-react';
import { IOT_LINKS, IOT_NODES } from '../data/componentsCatalog';

interface IoTArchitectureModalProps {
  open: boolean;
  onClose: () => void;
}

const NODE_ICONS: Record<string, React.ReactNode> = {
  pocketbuddy: <Cpu className="w-4 h-4" />,
  'esp32-bridge': <Radio className="w-4 h-4" />,
  'wifi-router': <Wifi className="w-4 h-4" />,
  'cloud-ai': <Cloud className="w-4 h-4" />,
  'voice-assistant': <Mic className="w-4 h-4" />,
  'reminder-db': <Bell className="w-4 h-4" />,
  'smartphone-app': <Smartphone className="w-4 h-4" />,
  'smart-home': <Home className="w-4 h-4" />,
};

export const IoTArchitectureModal: React.FC<IoTArchitectureModalProps> = ({
  open,
  onClose,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('pocketbuddy');

  if (!open) return null;

  const selectedNode =
    IOT_NODES.find((n) => n.id === selectedNodeId) ?? IOT_NODES[0];
  const connectedLinks = IOT_LINKS.filter(
    (l) => l.from === selectedNode.id || l.to === selectedNode.id
  );

  const nodeMap = new Map(IOT_NODES.map((n) => [n.id, n]));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="PocketBuddy AI IoT System Architecture"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl bg-[#111622] border border-slate-700/80 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-display font-semibold text-slate-100">
              IoT System Architecture & Connectivity Map
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Conceptual communication topology · Intended prototype architecture (no live external hardware or cloud services connected)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close IoT Architecture"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto cad-scroll p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Interactive Topology Canvas */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="relative rounded-lg bg-[#0b0f17] border border-slate-800 p-4 min-h-[380px]">
              <svg
                viewBox="0 0 1000 460"
                className="w-full h-[360px]"
                aria-label="Interactive IoT data flow schematic"
              >
                <defs>
                  <marker
                    id="iot-arrow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                  </marker>
                </defs>

                {/* Subtle schematic grid */}
                <g stroke="#1e293b" strokeWidth="1" opacity="0.45">
                  {[92, 184, 276, 368].map((y) => (
                    <line key={y} x1="0" y1={y} x2="1000" y2={y} />
                  ))}
                  {[200, 400, 600, 800].map((x) => (
                    <line key={x} x1={x} y1="0" x2={x} y2="460" />
                  ))}
                </g>

                {/* Links */}
                {IOT_LINKS.map((link) => {
                  const a = nodeMap.get(link.from);
                  const b = nodeMap.get(link.to);
                  if (!a || !b) return null;
                  const x1 = a.diagramX * 10;
                  const y1 = a.diagramY * 4.6;
                  const x2 = b.diagramX * 10;
                  const y2 = b.diagramY * 4.6;
                  const isActive =
                    link.from === selectedNode.id || link.to === selectedNode.id;

                  return (
                    <g key={link.id}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={isActive ? '#38bdf8' : '#334155'}
                        strokeWidth={isActive ? 2.8 : 1.6}
                        strokeDasharray={isActive ? 'none' : '5 4'}
                        markerEnd="url(#iot-arrow)"
                        markerStart={link.bidirectional ? 'url(#iot-arrow)' : undefined}
                      />
                      <text
                        x={(x1 + x2) / 2}
                        y={(y1 + y2) / 2 - 8}
                        textAnchor="middle"
                        fill={isActive ? '#7dd3fc' : '#64748b'}
                        fontSize="11"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {link.protocol}
                      </text>
                    </g>
                  );
                })}

                {/* Interactive Nodes */}
                {IOT_NODES.map((node) => {
                  const cx = node.diagramX * 10;
                  const cy = node.diagramY * 4.6;
                  const isSelected = node.id === selectedNode.id;
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${cx}, ${cy})`}
                      onClick={() => setSelectedNodeId(node.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        x="-76"
                        y="-28"
                        width="152"
                        height="56"
                        rx="8"
                        fill={isSelected ? '#0f2942' : '#131b2c'}
                        stroke={isSelected ? '#38bdf8' : '#334155'}
                        strokeWidth={isSelected ? 2.2 : 1.2}
                      />
                      <text
                        x="0"
                        y="-4"
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="12.5"
                        fontWeight="600"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {node.label}
                      </text>
                      <text
                        x="0"
                        y="15"
                        textAnchor="middle"
                        fill={isSelected ? '#38bdf8' : '#94a3b8'}
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.role}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Linear Signal Flow Chain Summary */}
            <div className="rounded-lg bg-[#0e1421] border border-slate-800 px-4 py-3 text-xs text-slate-300 leading-relaxed">
              <span className="font-semibold text-slate-100">Primary Data Pipeline: </span>
              PocketBuddy AI → ESP32-S3 → Wi-Fi Network → Cloud AI Service → Voice Assistant → Reminder Database → Smartphone App → Smart Home Devices
            </div>
          </div>

          {/* Right Node Inspector */}
          <div className="flex flex-col gap-4">
            <div className="rounded-lg bg-[#0e1421] border border-slate-800 p-4">
              <div className="flex items-center gap-2.5 text-sky-400 mb-2">
                {NODE_ICONS[selectedNode.id]}
                <span className="text-xs font-mono-tech text-slate-400">
                  {selectedNode.role}
                </span>
              </div>
              <h3 className="text-base font-display font-semibold text-slate-100">
                {selectedNode.label}
              </h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                {selectedNode.description}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-800">
                <div className="text-[11px] text-slate-400">Protocol Stack</div>
                <div className="text-xs font-mono-tech text-sky-300 mt-0.5">
                  {selectedNode.protocol}
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-[#0e1421] border border-slate-800 p-4 flex-1">
              <h4 className="text-xs font-semibold text-slate-200 mb-3">
                Active Conceptual Links ({connectedLinks.length})
              </h4>
              <div className="space-y-2.5">
                {connectedLinks.map((link) => {
                  const otherId =
                    link.from === selectedNode.id ? link.to : link.from;
                  const otherNode = nodeMap.get(otherId);
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => setSelectedNodeId(otherId)}
                      className="w-full text-left p-2.5 rounded-md bg-slate-900/80 border border-slate-800 hover:border-sky-500/60 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-100">
                          {otherNode?.label ?? otherId}
                        </span>
                        <span className="font-mono-tech text-[10px] text-sky-400">
                          {link.protocol}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {link.dataType} · {link.bidirectional ? 'Bidirectional' : 'Unidirectional'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

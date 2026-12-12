import React, { useMemo, useState } from 'react';
import {
  Activity,
  Box,
  Cable,
  Cpu,
  Eye,
  FileText,
  Focus,
  Layers,
  ListTree,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Scissors,
  ShieldAlert,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  COMPONENT_BY_ID,
  ROBOT_COMPONENTS,
  SYSTEM_SPEC_SUMMARY,
  WIRE_COLOR_LEGEND,
} from '../data/componentsCatalog';
import { DEMO_ACTION_PRESETS } from '../engine/AIActionMapper';
import { computeTotalEstimatedMassGrams } from '../engine/explodedLayout';
import { FACE_EXPRESSION_LIBRARY } from '../engine/FaceAnimationEngine';
import type {
  AIActionCommand,
  ArmGesture,
  CameraPreset,
  ChargingComponentId,
  ChargingState,
  ChargingViewMode,
  ComponentCategory,
  ComponentId,
  FaceExpression,
  HeadAction,
  IdleMode,
  ReminderItem,
  SoundEffectId,
  ViewMode,
  VoiceStyle,
} from '../types/robot';
import type { SimulatedBatteryTelemetry } from '../engine/ChargingSystemEngine';
import { ChargingDashboardPanel } from './ChargingDashboardPanel';
import { CompanionPanel } from './CompanionPanel';

interface EngineeringDashboardProps {
  viewMode: ViewMode;
  explodeTarget: number;
  selectedId: ComponentId | null;
  isolated: boolean;
  showWiring: boolean;
  showPowerFocus: boolean;
  showSensorFocus: boolean;
  showIoTNetwork: boolean;
  showAnnotations: boolean;
  showComponentList: boolean;
  showAnimationBar: boolean;
  zenMode: boolean;
  expression: FaceExpression;
  gesture: ArmGesture;
  headMotion: HeadAction;
  funnyMode: boolean;
  isPlaying: boolean;
  timelineScrubTime: number | null;
  cameraPreset: CameraPreset;
  // Turn 2 Interactive Companion Props
  rightPanelTab: 'companion' | 'charging' | 'cad';
  activeCommand: AIActionCommand | null;
  isSpeaking: boolean;
  isListeningMic: boolean;
  micMessage: string | null;
  voiceStyle: VoiceStyle;
  voiceVolume: number;
  soundVolume: number;
  soundMuted: boolean;
  sfxEnabled: boolean;
  soundProfile: VoiceStyle;
  idleMode: IdleMode;
  autonomousMovements: boolean;
  autonomousSounds: boolean;
  reminders: ReminderItem[];
  onSetRightPanelTab: (tab: 'companion' | 'charging' | 'cad') => void;
  // Turn 3 Dual Charging & Dock Engineering Props
  chargingMode: ChargingViewMode;
  powerFlowType: 'wired' | 'wireless';
  batteryTelemetry: SimulatedBatteryTelemetry;
  showDockInScene: boolean;
  selectedChargingId: ChargingComponentId | null;
  onSelectChargingMode: (mode: ChargingViewMode) => void;
  onSetPowerFlowType: (type: 'wired' | 'wireless') => void;
  onSetChargingState: (state: ChargingState) => void;
  onSetBatteryPercent: (pct: number) => void;
  onToggleShowDock: () => void;
  onSelectChargingComponent: (id: ChargingComponentId | null) => void;
  onTriggerDemoAction: (command: AIActionCommand) => void;
  onSendMessage: (text: string) => void;
  onToggleMic: () => void;
  onSetVoiceStyle: (style: VoiceStyle) => void;
  onSetVoiceVolume: (vol: number) => void;
  onSetSoundVolume: (vol: number) => void;
  onToggleMute: () => void;
  onToggleSfx: () => void;
  onSetSoundProfile: (profile: VoiceStyle) => void;
  onPlaySoundEffect: (sfx: SoundEffectId) => void;
  onSetIdleMode: (mode: IdleMode) => void;
  onToggleAutonomousMovements: () => void;
  onToggleAutonomousSounds: () => void;
  onTriggerReminder: (reminder: ReminderItem) => void;
  onCompleteReminder: (reminderId: string) => void;
  onAddReminder: (title: string, urgent: boolean) => void;
  // Turn 1 Engineering CAD Handlers
  onSetViewMode: (mode: ViewMode) => void;
  onSetExplodeTarget: (value: number) => void;
  onSelectComponent: (id: ComponentId | null) => void;
  onToggleIsolated: () => void;
  onResetCamera: () => void;
  onSetCameraPreset: (preset: CameraPreset) => void;
  onToggleWiring: () => void;
  onTogglePowerFocus: () => void;
  onToggleSensorFocus: () => void;
  onToggleIoTNetwork: () => void;
  onToggleAnnotations: () => void;
  onToggleComponentList: () => void;
  onToggleAnimationBar: () => void;
  onToggleZenMode: () => void;
  onOpenTechSpecs: () => void;
  onOpenIoTDiagram: () => void;
  onSetExpression: (expr: FaceExpression) => void;
  onSetGesture: (gesture: ArmGesture) => void;
  onSetHeadMotion: (motion: HeadAction) => void;
  onToggleFunnyMode: () => void;
  onTogglePlaying: () => void;
  onScrubTimeline: (time: number | null) => void;
  children: React.ReactNode;
}

const GESTURE_OPTIONS: { id: ArmGesture; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'greeting', label: 'Greeting Wave' },
  { id: 'goodbye', label: 'Goodbye Wave' },
  { id: 'happy', label: 'Happy Bounce' },
  { id: 'laughing', label: 'Laughing' },
  { id: 'thumbs-up', label: 'Thumbs-Up' },
  { id: 'thinking', label: 'Thinking' },
  { id: 'confused', label: 'Confused Shrug' },
  { id: 'sad', label: 'Sad Lowered' },
  { id: 'celebrate', label: 'Celebration' },
  { id: 'listening', label: 'Listening' },
  { id: 'dance', label: 'Dance Boogie' },
  { id: 'handshake', label: 'Handshake (Sim)' },
  { id: 'supportive', label: 'Supportive' },
  { id: 'reminder-point', label: 'Reminder Alert' },
  { id: 'wave-right', label: 'Wave R' },
  { id: 'wave-left', label: 'Wave L' },
  { id: 'pointing', label: 'Pointing' },
  { id: 'open-palm', label: 'Open Palm' },
  { id: 'rps-rock', label: 'RPS Rock' },
  { id: 'rps-paper', label: 'RPS Paper' },
  { id: 'rps-scissors', label: 'RPS Scissors' },
];

const HEAD_OPTIONS: { id: HeadAction; label: string }[] = [
  { id: 'idle', label: 'Idle Look' },
  { id: 'nod', label: 'Nod' },
  { id: 'happy_nod', label: 'Happy Nod' },
  { id: 'tilt', label: 'Curious Tilt' },
  { id: 'slow_tilt', label: 'Slow Tilt' },
  { id: 'turn', label: 'Turn L/R' },
  { id: 'thinking_up', label: 'Look Up' },
  { id: 'dance_bob', label: 'Dance Bob' },
  { id: 'shy_down', label: 'Look Down' },
  { id: 'bow', label: 'Polite Bow' },
];

const CATEGORY_FILTERS: { id: ComponentCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All (16)' },
  { id: 'enclosure', label: 'Shell' },
  { id: 'compute', label: 'Compute' },
  { id: 'actuators', label: 'Servos' },
  { id: 'power', label: 'Power' },
  { id: 'sensors', label: 'Sensors' },
];

export const EngineeringDashboard: React.FC<EngineeringDashboardProps> = (props) => {
  const {
    viewMode,
    explodeTarget,
    selectedId,
    isolated,
    showWiring,
    showPowerFocus,
    showSensorFocus,
    showIoTNetwork,
    showAnnotations,
    showComponentList,
    showAnimationBar,
    zenMode,
    expression,
    gesture,
    headMotion,
    funnyMode,
    isPlaying,
    timelineScrubTime,
    cameraPreset,
    rightPanelTab,
    activeCommand,
    isSpeaking,
    isListeningMic,
    micMessage,
    voiceStyle,
    voiceVolume,
    soundVolume,
    soundMuted,
    sfxEnabled,
    soundProfile,
    idleMode,
    autonomousMovements,
    autonomousSounds,
    reminders,
    onSetRightPanelTab,
    chargingMode,
    powerFlowType,
    batteryTelemetry,
    showDockInScene,
    selectedChargingId,
    onSelectChargingMode,
    onSetPowerFlowType,
    onSetChargingState,
    onSetBatteryPercent,
    onToggleShowDock,
    onSelectChargingComponent,
    onTriggerDemoAction,
    onSendMessage,
    onToggleMic,
    onSetVoiceStyle,
    onSetVoiceVolume,
    onSetSoundVolume,
    onToggleMute,
    onToggleSfx,
    onSetSoundProfile,
    onPlaySoundEffect,
    onSetIdleMode,
    onToggleAutonomousMovements,
    onToggleAutonomousSounds,
    onTriggerReminder,
    onCompleteReminder,
    onAddReminder,
    onSetViewMode,
    onSetExplodeTarget,
    onSelectComponent,
    onToggleIsolated,
    onResetCamera,
    onSetCameraPreset,
    onToggleWiring,
    onTogglePowerFocus,
    onToggleSensorFocus,
    onToggleIoTNetwork,
    onToggleAnnotations,
    onToggleComponentList,
    onToggleAnimationBar,
    onToggleZenMode,
    onOpenTechSpecs,
    onOpenIoTDiagram,
    onSetExpression,
    onSetGesture,
    onSetHeadMotion,
    onToggleFunnyMode,
    onTogglePlaying,
    onScrubTimeline,
    children,
  } = props;

  const [categoryFilter, setCategoryFilter] = useState<ComponentCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bottomDockTab, setBottomDockTab] = useState<'actions' | 'expressions'>('actions');

  const isExploded = explodeTarget > 0.05;
  const selectedSpec = selectedId ? COMPONENT_BY_ID[selectedId] : null;
  const totalMass = useMemo(() => computeTotalEstimatedMassGrams(), []);

  const filteredComponents = useMemo(() => {
    return ROBOT_COMPONENTS.filter((comp) => {
      const matchesCat = categoryFilter === 'all' || comp.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        comp.name.toLowerCase().includes(q) ||
        comp.shortName.toLowerCase().includes(q) ||
        comp.subParts.some((s) => s.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [categoryFilter, searchQuery]);

  const toolbarBtnClass = (active: boolean, tone: 'sky' | 'amber' | 'emerald' = 'sky') => {
    const activeStyles =
      tone === 'amber'
        ? 'bg-amber-500/20 text-amber-200 border-amber-400/70'
        : tone === 'emerald'
          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/70'
          : 'bg-sky-500/20 text-sky-200 border-sky-400/70';

    return `inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
      active
        ? activeStyles
        : 'bg-[#151c2c] text-slate-300 border-slate-700/70 hover:text-white hover:border-slate-500'
    }`;
  };

  return (
    <div
      className="h-screen w-screen flex flex-col bg-[#0b0f17] text-slate-100 overflow-hidden select-none"
      data-view-mode={viewMode}
      data-exploded={isExploded ? 'true' : 'false'}
      data-selected-component={selectedId ?? 'none'}
      data-funny-mode={funnyMode ? 'true' : 'false'}
      data-active-expression={expression}
      data-active-gesture={gesture}
    >
      {/* Top Title Bar (Clean 3-Zone Contract) */}
      <header className="h-12 shrink-0 flex items-center justify-between gap-8 px-4 bg-[#0f1420] border-b border-slate-800/90">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-base font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            PocketBuddy AI
          </span>
          <span className="hidden xl:inline text-xs text-slate-400 truncate">
            {SYSTEM_SPEC_SUMMARY.tagline}
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
          <button
            type="button"
            onClick={() => {
              onSetExplodeTarget(0);
              onSetViewMode('external');
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Prototype
          </button>
          <button
            type="button"
            onClick={() => onSetExplodeTarget(isExploded ? 0 : 1)}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            16-Layer Assembly
          </button>
          <button
            type="button"
            onClick={() => onSetRightPanelTab('charging')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              rightPanelTab === 'charging' ? 'text-sky-300 font-semibold' : 'hover:text-white'
            }`}
          >
            Power & Charging
          </button>
          <button
            type="button"
            onClick={onOpenIoTDiagram}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            IoT Architecture
          </button>
          <button
            type="button"
            onClick={onOpenTechSpecs}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Technical Specifications
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleZenMode}
            aria-label={zenMode ? 'Exit Focus Viewport' : 'Enter Focus Viewport'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {zenMode ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Show Panels</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Focus 3D</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Primary Engineering CAD Toolbar (All 15 Required Controls Preserved) */}
      {!zenMode && (
        <div
          className="shrink-0 flex items-center gap-1 px-3 py-1.5 bg-[#111726] border-b border-slate-800/90 overflow-x-auto cad-scroll"
          role="toolbar"
          aria-label="Engineering Viewport Controls"
        >
          <button
            type="button"
            onClick={() => onSetExplodeTarget(0)}
            className={toolbarBtnClass(!isExploded)}
          >
            <Box className="w-3.5 h-3.5" />
            <span>Assembled View</span>
          </button>
          <button
            type="button"
            onClick={() => onSetExplodeTarget(isExploded ? 0 : 1)}
            className={toolbarBtnClass(isExploded)}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Exploded View</span>
          </button>

          <div className="h-5 w-px bg-slate-800 mx-1 shrink-0" />

          <button
            type="button"
            onClick={() => onSetViewMode('external')}
            className={toolbarBtnClass(viewMode === 'external')}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>External View</span>
          </button>
          <button
            type="button"
            onClick={() => onSetViewMode('internal')}
            className={toolbarBtnClass(viewMode === 'internal')}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Internal View</span>
          </button>
          <button
            type="button"
            onClick={() => onSetViewMode('transparent')}
            className={toolbarBtnClass(viewMode === 'transparent')}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Transparent Shell</span>
          </button>
          <button
            type="button"
            onClick={() => onSetViewMode('cutaway')}
            className={toolbarBtnClass(viewMode === 'cutaway')}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Cutaway View</span>
          </button>
          <button
            type="button"
            onClick={onToggleIsolated}
            className={toolbarBtnClass(isolated)}
          >
            <Focus className="w-3.5 h-3.5" />
            <span>Component Isolation</span>
          </button>

          <div className="h-5 w-px bg-slate-800 mx-1 shrink-0" />

          <button
            type="button"
            onClick={onToggleWiring}
            className={toolbarBtnClass(showWiring)}
          >
            <Cable className="w-3.5 h-3.5" />
            <span>Show Wiring</span>
          </button>
          <button
            type="button"
            onClick={onTogglePowerFocus}
            className={toolbarBtnClass(showPowerFocus, 'amber')}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Show Power System</span>
          </button>
          <button
            type="button"
            onClick={onToggleSensorFocus}
            className={toolbarBtnClass(showSensorFocus, 'emerald')}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Show Sensors</span>
          </button>
          <button
            type="button"
            onClick={onToggleIoTNetwork}
            className={toolbarBtnClass(showIoTNetwork)}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Show IoT Network</span>
          </button>

          <div className="h-5 w-px bg-slate-800 mx-1 shrink-0" />

          <button
            type="button"
            onClick={onToggleAnimationBar}
            className={toolbarBtnClass(showAnimationBar)}
          >
            <Smile className="w-3.5 h-3.5" />
            <span>Robot Animation</span>
          </button>
          <button
            type="button"
            onClick={onToggleComponentList}
            className={toolbarBtnClass(showComponentList)}
          >
            <ListTree className="w-3.5 h-3.5" />
            <span>Component List</span>
          </button>
          <button
            type="button"
            onClick={onOpenTechSpecs}
            className={toolbarBtnClass(false)}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Technical Specifications</span>
          </button>
          <button
            type="button"
            onClick={onResetCamera}
            className={toolbarBtnClass(false)}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Camera</span>
          </button>
        </div>
      )}

      {/* Main 3-Column Engineering & Companion Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Left Sidebar: 16-Layer Component Hierarchy */}
        {!zenMode && showComponentList && (
          <aside
            className="w-[244px] shrink-0 hidden md:flex flex-col bg-[#101624] border-r border-slate-800/90 min-h-0"
            aria-label="Component Hierarchy"
          >
            <div className="p-3 border-b border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-display font-semibold text-slate-200">
                  Assembly Hierarchy
                </h2>
                <button
                  type="button"
                  onClick={onToggleAnnotations}
                  className={`text-[11px] font-medium transition-colors cursor-pointer ${
                    showAnnotations ? 'text-sky-400' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {showAnnotations ? 'Hide Labels' : 'Show Labels'}
                </button>
              </div>

              <label className="block">
                <span className="sr-only">Filter components</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 16 assemblies..."
                  className="w-full px-2.5 py-1.5 rounded-md bg-[#0b0f17] border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </label>

              <div className="flex flex-wrap gap-1">
                {CATEGORY_FILTERS.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                      categoryFilter === cat.id
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto cad-scroll p-2 space-y-0.5">
              {filteredComponents.map((comp) => {
                const isSelected = selectedId === comp.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => onSelectComponent(comp.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-md flex items-center gap-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-500/20 text-white border border-sky-500/50'
                        : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    <span
                      className={`font-mono-tech text-[11px] font-semibold w-5 shrink-0 ${
                        isSelected ? 'text-sky-300' : 'text-slate-500'
                      }`}
                    >
                      {String(comp.layerNumber).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">{comp.shortName}</div>
                      <div className="text-[10px] text-slate-400 font-mono-tech truncate">
                        {comp.massGrams} g · {comp.validationStatus}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* Central 3D Robot Viewport (100% Unobstructed Center) */}
        <main className="flex-1 min-w-0 relative bg-[#0b0f17]">
          {children}

          {/* Subtle Top-Left Camera Angle & Explosion Control Bar */}
          <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-lg bg-[#0f1420]/95 border border-slate-700/70">
              {(
                [
                  { id: 'default', label: 'Iso' },
                  { id: 'front', label: 'Front' },
                  { id: 'rear', label: 'Rear' },
                  { id: 'side', label: 'Side' },
                  { id: 'top', label: 'Top' },
                  { id: 'internal-closeup', label: 'PCB' },
                ] as { id: CameraPreset; label: string }[]
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSetCameraPreset(preset.id)}
                  className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    cameraPreset === preset.id
                      ? 'bg-sky-500/25 text-sky-200'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Live Continuous Explosion Factor Slider */}
            <div className="pointer-events-auto flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#0f1420]/95 border border-slate-700/70">
              <label
                htmlFor="explode-slider"
                className="text-[11px] font-medium text-slate-300 whitespace-nowrap"
              >
                Explode
              </label>
              <input
                id="explode-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(explodeTarget * 100)}
                onChange={(e) => onSetExplodeTarget(Number(e.target.value) / 100)}
                className="cad-range w-24"
              />
              <span className="font-mono-tech text-[11px] text-sky-300 w-8 text-right">
                {Math.round(explodeTarget * 100)}%
              </span>
            </div>
          </div>

          {/* Discreet Active Action & Spoken Response Overlay (Bottom-Center, non-blocking) */}
          {activeCommand && !zenMode && (
            <div
              data-testid="active-action-banner"
              className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-lg w-[calc(100%-2rem)] px-3.5 py-2.5 rounded-lg bg-[#0f1420]/95 border border-sky-500/45 pointer-events-none"
            >
              <div className="flex items-center justify-between gap-3 text-[11px]">
                <span className="font-display font-semibold text-sky-300 truncate">
                  {activeCommand.action_name}
                </span>
                <span className="font-mono-tech text-slate-400 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5">
                  {isSpeaking && <Volume2 className="w-3 h-3 text-sky-400" />}
                  {activeCommand.face_expression} · {activeCommand.gesture}
                </span>
              </div>
              {activeCommand.response_text && (
                <p className="text-xs text-slate-100 mt-1 leading-snug">
                  &ldquo;{activeCommand.response_text}&rdquo;
                </p>
              )}
              {activeCommand.safety_note && (
                <div className="mt-1.5 pt-1.5 border-t border-slate-800 flex items-start gap-1.5 text-[10px] text-amber-300/95 leading-snug">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{activeCommand.safety_note}</span>
                </div>
              )}
            </div>
          )}

          {/* Discreet Wire Legend when Wiring or Power System is active */}
          {(showWiring || showPowerFocus) && !zenMode && (
            <div className="absolute bottom-3 left-3 z-20 px-3 py-2 rounded-lg bg-[#0f1420]/95 border border-slate-700/80 max-w-md">
              <div className="text-[11px] font-semibold text-slate-200 mb-1.5">
                Color-Coded Wiring Standard
              </div>
              <div className="flex flex-wrap gap-x-3.5 gap-y-1">
                {WIRE_COLOR_LEGEND.map((w) => (
                  <div key={w.colorName} className="flex items-center gap-1.5 text-[11px] text-slate-300">
                    <span
                      className="w-2.5 h-2.5 rounded-xs border border-white/20 shrink-0"
                      style={{ backgroundColor: w.hex }}
                    />
                    <span>{w.colorName}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Discreet IoT Mode Action Banner when 3D IoT Overlay is active */}
          {showIoTNetwork && (
            <div className="absolute top-3 right-3 z-20 flex items-center gap-3 px-3 py-2 rounded-lg bg-[#0f1420]/95 border border-sky-500/40">
              <div className="text-xs text-slate-200">
                Conceptual IoT Network Active
              </div>
              <button
                type="button"
                onClick={onOpenIoTDiagram}
                className="px-2.5 py-1 rounded bg-sky-500 text-slate-950 text-[11px] font-semibold hover:bg-sky-400 transition-colors whitespace-nowrap cursor-pointer"
              >
                Open Diagram
              </button>
            </div>
          )}
        </main>

        {/* Right Sidebar: Dual-Mode Companion AI & CAD Spec Inspector */}
        {!zenMode && (
          <aside
            className="w-[304px] shrink-0 hidden lg:flex flex-col bg-[#101624] border-l border-slate-800/90 min-h-0"
            aria-label="Companion AI and CAD Inspector"
          >
            {/* Right Sidebar 3-Mode Tabs */}
            <div className="px-2 py-2 border-b border-slate-800/90 grid grid-cols-3 gap-1 bg-[#0f1420]">
              <button
                type="button"
                onClick={() => onSetRightPanelTab('companion')}
                className={`py-1.5 px-1 rounded-md text-[10.5px] font-display font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  rightPanelTab === 'companion'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/60'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                Companion AI
              </button>
              <button
                type="button"
                onClick={() => onSetRightPanelTab('charging')}
                className={`py-1.5 px-1 rounded-md text-[10.5px] font-display font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  rightPanelTab === 'charging'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/60'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                Power & Charge
              </button>
              <button
                type="button"
                onClick={() => onSetRightPanelTab('cad')}
                className={`py-1.5 px-1 rounded-md text-[10.5px] font-display font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  rightPanelTab === 'cad'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/60'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                CAD Spec
              </button>
            </div>

            {rightPanelTab === 'companion' ? (
              <CompanionPanel
                activeCommand={activeCommand}
                isSpeaking={isSpeaking}
                isListeningMic={isListeningMic}
                micMessage={micMessage}
                voiceStyle={voiceStyle}
                voiceVolume={voiceVolume}
                soundVolume={soundVolume}
                soundMuted={soundMuted}
                sfxEnabled={sfxEnabled}
                soundProfile={soundProfile}
                idleMode={idleMode}
                autonomousMovements={autonomousMovements}
                autonomousSounds={autonomousSounds}
                reminders={reminders}
                onSendMessage={onSendMessage}
                onToggleMic={onToggleMic}
                onSetVoiceStyle={onSetVoiceStyle}
                onSetVoiceVolume={onSetVoiceVolume}
                onSetSoundVolume={onSetSoundVolume}
                onToggleMute={onToggleMute}
                onToggleSfx={onToggleSfx}
                onSetSoundProfile={onSetSoundProfile}
                onPlaySoundEffect={onPlaySoundEffect}
                onSetIdleMode={onSetIdleMode}
                onToggleAutonomousMovements={onToggleAutonomousMovements}
                onToggleAutonomousSounds={onToggleAutonomousSounds}
                onTriggerReminder={onTriggerReminder}
                onCompleteReminder={onCompleteReminder}
                onAddReminder={onAddReminder}
              />
            ) : rightPanelTab === 'charging' ? (
              <ChargingDashboardPanel
                chargingMode={chargingMode}
                powerFlowType={powerFlowType}
                telemetry={batteryTelemetry}
                showDockInScene={showDockInScene}
                selectedChargingId={selectedChargingId}
                onSelectChargingMode={onSelectChargingMode}
                onSetPowerFlowType={onSetPowerFlowType}
                onSetChargingState={onSetChargingState}
                onSetBatteryPercent={onSetBatteryPercent}
                onToggleShowDock={onToggleShowDock}
                onSelectChargingComponent={onSelectChargingComponent}
              />
            ) : (
              <div className="flex-1 overflow-y-auto cad-scroll p-4">
                {selectedSpec ? (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-mono-tech text-sky-400">
                          Layer {String(selectedSpec.layerNumber).padStart(2, '0')} · {selectedSpec.validationStatus}
                        </div>
                        <h3 className="text-sm font-display font-semibold text-white mt-1 leading-snug">
                          {selectedSpec.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectComponent(null)}
                        className="text-[11px] text-slate-400 hover:text-white cursor-pointer shrink-0"
                      >
                        Clear
                      </button>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {selectedSpec.purpose}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onToggleIsolated}
                        className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                          isolated
                            ? 'bg-sky-500 text-slate-950 border-sky-400'
                            : 'bg-[#151c2c] text-slate-200 border-slate-700 hover:border-sky-400'
                        }`}
                      >
                        {isolated ? 'Exit Isolation' : 'Isolate Part'}
                      </button>
                      <button
                        type="button"
                        onClick={onOpenTechSpecs}
                        className="py-1.5 px-2.5 rounded-md text-xs font-medium bg-[#151c2c] text-slate-300 border border-slate-700 hover:text-white cursor-pointer"
                      >
                        Full BOM
                      </button>
                    </div>

                    <dl className="space-y-3 pt-3 border-t border-slate-800/80 text-xs">
                      <div>
                        <dt className="text-[11px] text-slate-400">Dimensions</dt>
                        <dd className="font-mono-tech text-slate-100 mt-0.5">
                          {selectedSpec.dimensions}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-400">Estimated Mass</dt>
                        <dd className="font-mono-tech text-slate-100 mt-0.5">
                          {selectedSpec.massGrams} g ({selectedSpec.validationStatus})
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-400">Mounting Position</dt>
                        <dd className="text-slate-200 mt-0.5 leading-snug">
                          {selectedSpec.mountingPosition}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-400">Power Requirement</dt>
                        <dd className="font-mono-tech text-amber-200/90 mt-0.5 leading-snug">
                          {selectedSpec.powerRequirement}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-400">Communication Protocol</dt>
                        <dd className="font-mono-tech text-sky-300 mt-0.5 leading-snug">
                          {selectedSpec.protocol}
                        </dd>
                      </div>
                    </dl>

                    <div className="pt-3 border-t border-slate-800/80">
                      <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                        Electrical & Mechanical Connections
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-300">
                        {selectedSpec.connections.map((conn, idx) => (
                          <li key={idx} className="leading-snug">
                            · {conn}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-slate-800/80">
                      <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                        Modeled Sub-Components
                      </div>
                      <ul className="space-y-1 text-xs text-slate-300">
                        {selectedSpec.subParts.map((part, idx) => (
                          <li key={idx} className="leading-snug">
                            · {part}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <div className="text-[11px] font-mono-tech text-sky-400">
                        Prototype CAD Summary
                      </div>
                      <h3 className="text-sm font-display font-semibold text-white mt-1">
                        PocketBuddy AI Hardware Overview
                      </h3>
                      <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                        Click any component directly on the 3D robot or in the 16-layer assembly hierarchy to inspect dimensions, mounting geometry, power rails, and protocols.
                      </p>
                    </div>

                    <dl className="space-y-2.5 pt-3 border-t border-slate-800/80 text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">Envelope</dt>
                        <dd className="font-mono-tech text-slate-100">150 × 100 × 85 mm</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">Est. Total Mass</dt>
                        <dd className="font-mono-tech text-slate-100">{totalMass} g</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">Servos</dt>
                        <dd className="font-mono-tech text-slate-100">8x Arm/Hand + 1x Neck</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">Display</dt>
                        <dd className="font-mono-tech text-slate-100">2.6&quot; TFT IPS</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-400">Battery</dt>
                        <dd className="font-mono-tech text-slate-100">2000 mAh Li-Po + BMS</dd>
                      </div>
                    </dl>

                    <div className="pt-3 border-t border-slate-800/80 space-y-2">
                      <div className="text-[11px] font-medium text-slate-300">
                        Quick Inspection Shortcuts
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'raspberry-pi-board', label: 'Raspberry Pi' },
                            { id: 'esp32-s3-board', label: 'ESP32-S3' },
                            { id: 'battery-bms-pack', label: 'Battery & BMS' },
                            { id: 'power-distribution-board', label: 'Power Dist PCB' },
                            { id: 'sensor-suite', label: 'Sensor Suite' },
                            { id: 'robotic-arms', label: 'Arm Servos' },
                          ] as { id: ComponentId; label: string }[]
                        ).map((quick) => (
                          <button
                            key={quick.id}
                            type="button"
                            onClick={() => {
                              onSelectComponent(quick.id);
                              if (viewMode === 'external') onSetViewMode('transparent');
                            }}
                            className="px-2.5 py-1.5 rounded bg-[#151c2c] border border-slate-800 hover:border-sky-500/60 text-left text-[11px] text-slate-200 cursor-pointer transition-colors"
                          >
                            {quick.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Real-Time 3D Action Demo & 20-Expression Dock */}
      {!zenMode && showAnimationBar && (
        <footer
          className="shrink-0 bg-[#0f1420] border-t border-slate-800/90 px-2.5 py-2"
          aria-label="Real-Time 3D Action Demo and Expressions"
        >
          <div className="flex items-center gap-2">
            {/* Mode Switcher */}
            <div className="flex items-center gap-1 shrink-0 border-r border-slate-800 pr-2">
              <button
                type="button"
                onClick={() => setBottomDockTab('actions')}
                className={`px-2 py-1 rounded text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  bottomDockTab === 'actions'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/60'
                    : 'bg-[#151c2c] text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                Actions (16)
              </button>
              <button
                type="button"
                onClick={() => setBottomDockTab('expressions')}
                className={`px-2 py-1 rounded text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  bottomDockTab === 'expressions'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/60'
                    : 'bg-[#151c2c] text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                20 Faces
              </button>
            </div>

            {bottomDockTab === 'actions' ? (
              /* All 16 Required Action Demo Buttons */
              <div
                className="flex-1 flex items-center gap-1 overflow-x-auto cad-scroll py-0.5"
                role="group"
                aria-label="16 Real-Time 3D Action Buttons"
              >
                {DEMO_ACTION_PRESETS.map((preset) => {
                  const isFunnyBtn = preset.id === 'FUNNY MODE';
                  const isResetBtn = preset.id === 'RESET';
                  const isActive =
                    (isFunnyBtn && funnyMode) ||
                    (!isFunnyBtn && activeCommand?.action_name === preset.command.action_name);

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        if (isFunnyBtn) {
                          onToggleFunnyMode();
                        } else {
                          onTriggerDemoAction(preset.command);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        isFunnyBtn
                          ? isActive
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-[#1a2236] text-amber-300 border-amber-500/45 hover:bg-amber-500/20'
                          : isResetBtn
                            ? 'bg-[#161e30] text-slate-300 border-slate-700 hover:text-white hover:border-slate-500'
                            : isActive
                              ? 'bg-sky-500 text-slate-950 border-sky-400'
                              : 'bg-[#151c2c] text-slate-200 border-slate-700/80 hover:border-sky-400/70 hover:text-white'
                      }`}
                    >
                      {isFunnyBtn && <Sparkles className="w-3 h-3" />}
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* 20 Facial Expressions + Timeline Scrubber + Manual Arm & Head Selectors */
              <div className="flex-1 flex items-center gap-2.5 overflow-x-auto cad-scroll py-0.5">
                <button
                  type="button"
                  onClick={onTogglePlaying}
                  aria-label={isPlaying ? 'Pause Animation' : 'Play Animation'}
                  className="inline-flex items-center justify-center w-7 h-7 rounded bg-[#161f33] border border-slate-700 text-slate-200 hover:text-white hover:border-sky-400 cursor-pointer shrink-0"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>

                <input
                  id="anim-scrubber"
                  aria-label="Animation Timeline"
                  type="range"
                  min={0}
                  max={12}
                  step={0.1}
                  value={timelineScrubTime ?? 0}
                  onChange={(e) => onScrubTimeline(Number(e.target.value))}
                  onMouseUp={() => {
                    if (isPlaying) onScrubTimeline(null);
                  }}
                  className="cad-range w-20 shrink-0"
                />

                <div className="flex items-center gap-1 shrink-0">
                  {FACE_EXPRESSION_LIBRARY.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSetExpression(item.id)}
                      className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        !funnyMode && expression === item.id
                          ? 'bg-sky-500/25 text-sky-200 border border-sky-400/60'
                          : 'bg-[#151c2c] text-slate-300 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Arm Gesture"
                  value={gesture}
                  onChange={(e) => onSetGesture(e.target.value as ArmGesture)}
                  className="bg-[#151c2c] border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer shrink-0"
                >
                  {GESTURE_OPTIONS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Head Motion"
                  value={headMotion}
                  onChange={(e) => onSetHeadMotion(e.target.value as HeadAction)}
                  className="bg-[#151c2c] border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer shrink-0"
                >
                  {HEAD_OPTIONS.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </footer>
      )}
    </div>
  );
};

import React from 'react';
import {
  BatteryCharging,
  Bot,
  Box,
  Cpu,
  Eye,
  FileText,
  Heart,
  Layers,
  MessageSquareHeart,
  Network,
  Pause,
  Play,
  RotateCcw,
  Scan,
  Settings,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
  Wifi,
  Zap,
} from 'lucide-react';
import {
  computeMomoPrototypeMassGrams,
  MOMO_HARDWARE_COMPONENTS,
} from '../data/hardwareCatalog';
import { MOMO_EMOTION_LIBRARY } from '../engines/MomoExpressionEngine';
import { MOMO_GESTURE_LIBRARY } from '../engines/MomoGestureEngine';
import { MOMO_SOUNDS } from '../engines/MomoSoundEngine';
import { MOMO_TAIL_ACTIONS } from '../engines/MomoTailAnimationEngine';
import {
  MOMO_CUTE_INTERACTIONS,
  MOMO_PERSONALITIES,
} from '../engines/UnifiedAIResponseEngine';
import {
  computePersonalizationConfidence,
  PREFERENCE_LEARNING_DISCLOSURE,
} from '../engines/UserPreferenceLearningEngine';
import type {
  AIProviderChoice,
  MomoAssistantSettings,
  MomoCadToolbarState,
  MomoCameraPreset,
  MomoChargingMode,
  MomoChatMessage,
  MomoCuteInteractionId,
  MomoDashboardTab,
  MomoEmotion,
  MomoGesture,
  MomoHardwareComponentId,
  MomoMemoryNote,
  MomoPendingConfirmation,
  MomoPersonality,
  MomoPowerFault,
  MomoProviderStatus,
  MomoReminder,
  MomoResponsePlan,
  MomoSoundId,
  MomoTailAction,
  MomoTask,
  MomoUserPreferences,
} from '../types';
import { IotArchitecturePanel } from './IotArchitecturePanel';
import { MomoChatInterface } from './MomoChatInterface';
import { PowerChargingPanel } from './PowerChargingPanel';
import { SettingsMemoryPanel } from './SettingsMemoryPanel';
import { TechnicalSpecsPanel } from './TechnicalSpecsPanel';

interface RobotControlDashboardProps {
  children: React.ReactNode;
  activeTab: MomoDashboardTab;
  onSelectTab: (tab: MomoDashboardTab) => void;
  cameraPreset: MomoCameraPreset;
  onSelectCameraPreset: (preset: MomoCameraPreset) => void;
  cadToolbar: MomoCadToolbarState;
  onUpdateCadToolbar: (patch: Partial<MomoCadToolbarState>) => void;
  onSelectCadViewMode: (mode: MomoCadToolbarState['viewMode']) => void;
  personality: MomoPersonality;
  onSelectPersonality: (p: MomoPersonality) => void;
  emotion: MomoEmotion;
  onSelectEmotion: (e: MomoEmotion) => void;
  gesture: MomoGesture;
  onSelectGesture: (g: MomoGesture) => void;
  tailAction: MomoTailAction;
  onSelectTailAction: (t: MomoTailAction) => void;
  preferences: MomoUserPreferences;
  onUpdatePreferences: (patch: Partial<MomoUserPreferences>) => void;
  onResetPreferences: () => void;
  volume: number;
  onChangeVolume: (v: number) => void;
  muted: boolean;
  onToggleMuted: () => void;
  onPlaySound: (id: MomoSoundId) => void;
  activeCuteInteraction: MomoCuteInteractionId | null;
  onRunCuteInteraction: (id: MomoCuteInteractionId) => void;
  messages: MomoChatMessage[];
  isChatLoading: boolean;
  isSpeaking: boolean;
  isListening: boolean;
  voiceSupported: boolean;
  voiceError: string | null;
  pendingConfirmations: MomoPendingConfirmation[];
  reminders: MomoReminder[];
  tasks: MomoTask[];
  memoryNotes: MomoMemoryNote[];
  settings: MomoAssistantSettings;
  providerStatus: MomoProviderStatus;
  testingConnection: boolean;
  onSendMessage: (text: string) => void;
  onStopResponse: () => void;
  onRegenerateLast: () => void;
  onClearChatHistory: () => void;
  onClearAllMemory: () => void;
  onToggleVoiceInput: () => void;
  onRateMessage: (messageId: string, liked: boolean) => void;
  onConfirmTool: (conf: MomoPendingConfirmation) => void;
  onCancelTool: (id: string) => void;
  onCreateReminder: (title: string, dueAt: string) => void;
  onToggleReminder: (id: string, completed: boolean) => void;
  onDeleteReminder: (id: string) => void;
  onCreateTask: (title: string, priority: 'low' | 'medium' | 'high') => void;
  onToggleTask: (id: string, completed: boolean) => void;
  onDeleteTask: (id: string) => void;
  onAddMemoryNote: (key: string, value: string) => void;
  onDeleteMemoryNote: (id: string) => void;
  onUpdateSettings: (patch: Partial<MomoAssistantSettings>) => void;
  onTestConnection: (provider?: AIProviderChoice) => void;
  activePlan: MomoResponsePlan | null;
  explodeTarget: number;
  onChangeExplodeTarget: (val: number) => void;
  showHardwareLabels: boolean;
  onToggleHardwareLabels: () => void;
  selectedHardwareId: MomoHardwareComponentId | null;
  onSelectHardware: (id: MomoHardwareComponentId) => void;
  chargingMode: MomoChargingMode;
  onSelectChargingMode: (mode: MomoChargingMode) => void;
  powerFault: MomoPowerFault;
  onSelectPowerFault: (fault: MomoPowerFault) => void;
  sleepMode: boolean;
  onToggleSleepMode: () => void;
  batteryPercent: number;
  onChangeBatteryPercent: (pct: number) => void;
  onResetRobot: () => void;
  aiSubMode: 'voice' | 'text';
  onSelectAiSubMode: (mode: 'voice' | 'text') => void;
  onQuickSwitchVoiceProvider: (provider: 'gemini_live' | 'openai_realtime') => void;
  travelMode: boolean;
  liveVoiceNode: React.ReactNode;
}

const DASHBOARD_TABS: { id: MomoDashboardTab; label: string; icon: React.ReactNode }[] = [
  { id: 'prototype', label: 'Prototype', icon: <Bot className="h-3.5 w-3.5" /> },
  { id: 'assembly', label: 'Assembly', icon: <Layers className="h-3.5 w-3.5" /> },
  { id: 'power', label: 'Power', icon: <BatteryCharging className="h-3.5 w-3.5" /> },
  { id: 'iot', label: 'IoT', icon: <Network className="h-3.5 w-3.5" /> },
  { id: 'specs', label: 'Specs', icon: <FileText className="h-3.5 w-3.5" /> },
  { id: 'ai', label: 'Companion AI', icon: <MessageSquareHeart className="h-3.5 w-3.5" /> },
  { id: 'personalization', label: 'Personalization', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="h-3.5 w-3.5" /> },
];

const CAMERA_VIEWS: { id: MomoCameraPreset; label: string }[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'front', label: 'Front' },
  { id: 'face', label: 'Face' },
  { id: 'hands', label: 'Hands' },
  { id: 'tail', label: 'Tail' },
  { id: 'side', label: 'Side' },
  { id: 'rear', label: 'Rear' },
  { id: 'top', label: 'Top' },
  { id: 'pcb', label: 'PCB' },
  { id: 'exploded', label: 'Exploded' },
  { id: 'dock', label: 'Dock' },
];

export const RobotControlDashboard: React.FC<RobotControlDashboardProps> = ({
  children,
  activeTab,
  onSelectTab,
  cameraPreset,
  onSelectCameraPreset,
  cadToolbar,
  onUpdateCadToolbar,
  onSelectCadViewMode,
  personality,
  onSelectPersonality,
  emotion,
  onSelectEmotion,
  gesture,
  onSelectGesture,
  tailAction,
  onSelectTailAction,
  preferences,
  onUpdatePreferences,
  onResetPreferences,
  volume,
  onChangeVolume,
  muted,
  onToggleMuted,
  onPlaySound,
  activeCuteInteraction,
  onRunCuteInteraction,
  messages,
  isChatLoading,
  isSpeaking,
  isListening,
  voiceSupported,
  voiceError,
  pendingConfirmations,
  reminders,
  tasks,
  memoryNotes,
  settings,
  providerStatus,
  testingConnection,
  onSendMessage,
  onStopResponse,
  onRegenerateLast,
  onClearChatHistory,
  onClearAllMemory,
  onToggleVoiceInput,
  onRateMessage,
  onConfirmTool,
  onCancelTool,
  onCreateReminder,
  onToggleReminder,
  onDeleteReminder,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onAddMemoryNote,
  onDeleteMemoryNote,
  onUpdateSettings,
  onTestConnection,
  activePlan,
  explodeTarget,
  onChangeExplodeTarget,
  showHardwareLabels,
  onToggleHardwareLabels,
  selectedHardwareId,
  onSelectHardware,
  chargingMode,
  onSelectChargingMode,
  powerFault,
  onSelectPowerFault,
  sleepMode,
  onToggleSleepMode,
  batteryPercent,
  onChangeBatteryPercent,
  onResetRobot,
  aiSubMode,
  onSelectAiSubMode,
  onQuickSwitchVoiceProvider,
  travelMode,
  liveVoiceNode,
}) => {
  const selectedPart =
    MOMO_HARDWARE_COMPONENTS.find((c) => c.id === selectedHardwareId) ??
    MOMO_HARDWARE_COMPONENTS[6];
  const totalMassG = computeMomoPrototypeMassGrams();
  const confidencePct = computePersonalizationConfidence(preferences);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0a0e17] text-slate-100">
      {/* Compact Single-Line 8-Section Engineering Studio Header */}
      <header className="z-20 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0d121d]/95 px-3 backdrop-blur-md">
        <div className="flex shrink-0 items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center"
            aria-hidden="true"
            title="PocketBuddy AI — Momo"
          >
            <svg
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-8 w-8"
            >
              {/* Tiny curved baby-monkey hair tuft */}
              <path
                d="M18 8.2C18 5.2 20.1 3.4 22.3 3.9"
                stroke="#d99b66"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              {/* Round monkey ears (pearl shell + warm copper inner dish) */}
              <circle cx="6.8" cy="19" r="5.3" fill="#f1f5f9" />
              <circle cx="6.8" cy="19" r="3.0" fill="#d99b66" />
              <circle cx="29.2" cy="19" r="5.3" fill="#f1f5f9" />
              <circle cx="29.2" cy="19" r="3.0" fill="#d99b66" />
              {/* Sculpted pearl-white baby-monkey head shell */}
              <ellipse cx="18" cy="19.2" rx="11.2" ry="10.2" fill="#f8fafc" />
              {/* Recessed dark OLED visor with brushed warm-copper bezel */}
              <rect
                x="9.8"
                y="13.2"
                width="16.4"
                height="12"
                rx="6"
                fill="#0b111e"
                stroke="#d99b66"
                strokeWidth="1.5"
              />
              {/* Expressive minimalist cyan OLED eyes & happy smile */}
              <path
                d="M13.6 18.7C14.1 17.5 15.6 17.5 16.1 18.7"
                stroke="#38bdf8"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M19.9 18.7C20.4 17.5 21.9 17.5 22.4 18.7"
                stroke="#38bdf8"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M16.1 21.3C17.1 22.4 18.9 22.4 19.9 21.3"
                stroke="#7dd3fc"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="hidden leading-tight xl:block">
            <h1 className="font-display text-xs font-bold tracking-tight text-white">
              PocketBuddy AI — <span className="text-amber-300">MOMO</span>
            </h1>
            <p className="text-[9.5px] text-slate-400">
              Monkey Robot &amp; Real AI Companion
            </p>
          </div>
        </div>

        {/* 8-Section Engineering Navigation (Single-Line, Zero Wrap) */}
        <nav
          aria-label="Engineering Dashboard Sections"
          className="flex items-center gap-0.5 overflow-x-auto rounded-lg border border-white/10 bg-[#121826] p-0.5"
        >
          {DASHBOARD_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-cyan-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleMuted}
            aria-label={muted ? 'Unmute Momo audio' : 'Mute Momo audio'}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
              muted
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border-white/15 bg-[#151c2c] text-slate-200 hover:border-white/30'
            }`}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span className="hidden 2xl:inline">{muted ? 'Muted' : 'Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onResetRobot}
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#151c2c] px-2 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-white"
            title="Reset 3D View & Robot Posture"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Reset</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace: 3D Studio Viewport + Right Engineering & AI Drawer */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left 3D CAD Viewport */}
        <section
          className={`relative overflow-hidden bg-[#0c1018] ${
            travelMode
              ? 'h-[32vh] min-h-[200px] shrink-0 lg:h-full lg:flex-1'
              : 'min-h-[300px] flex-1 sm:min-h-[360px]'
          }`}
        >
          {children}

          {/* Compact 14-Mode 3D CAD Toolbar Overlay (hidden in Travel Mode for unobstructed mobile companion view) */}
          {!travelMode && (
          <div className="pointer-events-auto absolute top-3 left-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#0d121d]/82 p-1.5 backdrop-blur-md">
            {(
              [
                { id: 'assembled', label: 'Assembled' },
                { id: 'exploded', label: 'Exploded' },
                { id: 'external', label: 'External' },
                { id: 'internal', label: 'Internal' },
                { id: 'cutaway', label: 'Cutaway' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectCadViewMode(mode.id)}
                className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                  cadToolbar.viewMode === mode.id
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}

            <span className="mx-0.5 h-4 w-px bg-white/15" />

            <button
              type="button"
              onClick={() =>
                onUpdateCadToolbar({ transparentShell: !cadToolbar.transparentShell })
              }
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                cadToolbar.transparentShell
                  ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
              title="Transparent Shell"
            >
              <Eye className="h-3 w-3" />
              <span>Shell</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateCadToolbar({ xrayShell: !cadToolbar.xrayShell })}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                cadToolbar.xrayShell
                  ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
              title="X-Ray Shell"
            >
              <Scan className="h-3 w-3" />
              <span>X-Ray</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateCadToolbar({ isolateSelected: !cadToolbar.isolateSelected })
              }
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                cadToolbar.isolateSelected
                  ? 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/50'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
              title="Component Isolation"
            >
              <Box className="h-3 w-3" />
              <span>Isolate</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateCadToolbar({ showWiring: !cadToolbar.showWiring })}
              className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                cadToolbar.showWiring
                  ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              Wiring
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateCadToolbar({ showPowerSystem: !cadToolbar.showPowerSystem })
              }
              className={`inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                cadToolbar.showPowerSystem
                  ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Zap className="h-3 w-3" />
              <span>Power</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateCadToolbar({ showSensors: !cadToolbar.showSensors })}
              className={`rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                cadToolbar.showSensors
                  ? 'bg-pink-500/25 text-pink-200 ring-1 ring-pink-400/50'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              Sensors
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateCadToolbar({ showIotNetwork: !cadToolbar.showIotNetwork })
              }
              className={`inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                cadToolbar.showIotNetwork
                  ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Wifi className="h-3 w-3" />
              <span>IoT</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateCadToolbar({ animationEnabled: !cadToolbar.animationEnabled })
              }
              className={`inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                cadToolbar.animationEnabled
                  ? 'text-emerald-300 hover:bg-white/10'
                  : 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50'
              }`}
              title="Toggle Robot Animation"
            >
              {cadToolbar.animationEnabled ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3" />
              )}
              <span>{cadToolbar.animationEnabled ? 'Anim' : 'Paused'}</span>
            </button>

            <button
              type="button"
              onClick={onResetRobot}
              className="rounded-md px-1.5 py-1 text-[10px] text-slate-400 hover:bg-white/10 hover:text-white"
              title="Reset CAD View"
            >
              Reset
            </button>
          </div>
          )}

          {/* Active Momo Speech / Reaction Caption */}
          {activePlan && (
            <div className="pointer-events-none absolute right-4 bottom-16 left-4 z-10 mx-auto max-w-md rounded-xl border border-cyan-400/25 bg-[#0f1624]/88 px-3.5 py-2 text-center shadow-xl backdrop-blur-md">
              <p className="line-clamp-2 text-xs font-medium text-white">{activePlan.text}</p>
              <div className="mt-1 flex items-center justify-center gap-2 font-mono-tech text-[10px] text-cyan-300/90">
                <span>face:{activePlan.face_expression}</span>
                <span>·</span>
                <span>pose:{activePlan.hand_pose ?? activePlan.gesture}</span>
                <span>·</span>
                <span>tail:{activePlan.tail_action}</span>
              </div>
            </div>
          )}

          {/* 11-Preset Camera View Strip (hidden in Travel Mode for clean portable view) */}
          {!travelMode && (
          <div className="pointer-events-auto absolute bottom-3 left-1/2 z-10 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-[#0d121d]/85 p-1 backdrop-blur-md">
            {CAMERA_VIEWS.map((view) => {
              const active = cameraPreset === view.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => onSelectCameraPreset(view.id)}
                  className={`shrink-0 rounded-lg px-2 py-1 text-[10.5px] font-medium transition-colors ${
                    active
                      ? 'bg-amber-300 text-slate-950'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {view.label}
                </button>
              );
            })}
          </div>
          )}
        </section>

        {/* Right Engineering & Companion Inspector Drawer */}
        <aside
          className={`flex w-full shrink-0 flex-col border-t border-white/10 bg-[#0e1420] lg:h-full lg:w-[420px] lg:border-t-0 lg:border-l ${
            travelMode ? 'min-h-0 flex-1' : 'h-[52vh] sm:h-[48vh]'
          }`}
        >
          {/* TAB 1: COMPANION AI (REAL-TIME TWO-WAY VOICE + REAL LLM TEXT CHAT) */}
          {activeTab === 'ai' &&
            (aiSubMode === 'voice' ? (
              liveVoiceNode
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="shrink-0 border-b border-white/10 bg-[#121927] px-3 py-2">
                  <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#0b101b] p-0.5">
                    <button
                      type="button"
                      onClick={() => onQuickSwitchVoiceProvider('gemini_live')}
                      className="rounded-md px-2 py-1.5 text-[11px] font-semibold text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                    >
                      Gemini Live
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectAiSubMode('text')}
                      className="rounded-md bg-cyan-400 px-2 py-1.5 text-[11px] font-semibold text-slate-950 shadow-sm"
                    >
                      Text Chat
                    </button>
                  </div>
                </div>
                <MomoChatInterface
                  messages={messages}
                  personality={personality}
                  provider={settings.provider}
                  providerStatus={providerStatus}
                  isLoading={isChatLoading}
                  isSpeaking={isSpeaking}
                  isListening={isListening}
                  voiceSupported={voiceSupported}
                  voiceError={voiceError}
                  muted={muted}
                  pendingConfirmations={pendingConfirmations}
                  reminders={reminders}
                  tasks={tasks}
                  onSelectPersonality={onSelectPersonality}
                  onSelectProvider={(provider) => onUpdateSettings({ provider })}
                  onSendMessage={onSendMessage}
                  onStopResponse={onStopResponse}
                  onRegenerateLast={onRegenerateLast}
                  onClearChat={onClearChatHistory}
                  onToggleVoiceInput={onToggleVoiceInput}
                  onToggleMute={onToggleMuted}
                  onRateMessage={onRateMessage}
                  onConfirmTool={onConfirmTool}
                  onCancelTool={onCancelTool}
                  onCreateReminder={onCreateReminder}
                  onToggleReminder={onToggleReminder}
                  onDeleteReminder={onDeleteReminder}
                  onCreateTask={onCreateTask}
                  onToggleTask={onToggleTask}
                  onDeleteTask={onDeleteTask}
                  onOpenSettings={() => onSelectTab('settings')}
                />
              </div>
            ))}

          {/* TAB 2: PROTOTYPE (18 CUTE INTERACTIONS, 25 EXPRESSIONS, GESTURES, TAIL, AUDIO) */}
          {activeTab === 'prototype' && (
            <div className="cad-scroll flex-1 space-y-4 overflow-y-auto p-4">
              {/* 18 Cute Baby-Monkey Interactions */}
              <section className="rounded-xl border border-amber-300/20 bg-gradient-to-br from-[#191d2d] to-[#121826] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Heart className="h-3.5 w-3.5 text-rose-300" />
                    <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-amber-200">
                      18 Cute Monkey Interactions
                    </h2>
                  </div>
                  <span className="font-mono-tech text-[10px] text-slate-400">Live 3D</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Trigger instant tactile &amp; expressive 3D behaviors, or tap Momo’s head, cheeks,
                  and tummy directly on the 3D model.
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  {MOMO_CUTE_INTERACTIONS.map((item) => {
                    const active = activeCuteInteraction === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onRunCuteInteraction(item.id)}
                        className={`rounded-lg border px-2 py-1.5 text-left transition-colors ${
                          active
                            ? 'border-amber-300 bg-amber-400/20 text-white'
                            : 'border-white/10 bg-[#0f1522] text-slate-200 hover:border-amber-300/50'
                        }`}
                        title={item.label}
                      >
                        <div className="truncate text-[10.5px] font-semibold">{item.label}</div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 25 OLED Facial Expressions */}
              <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                    25 OLED Face Expressions
                  </h2>
                  <span className="font-mono-tech text-[10px] text-cyan-300">{emotion}</span>
                </div>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  {MOMO_EMOTION_LIBRARY.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectEmotion(item.id)}
                      className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-medium transition-colors ${
                        emotion === item.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-white/10 bg-[#0f1522] text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Emotion-Based Arm & Paw Poses + Smooth Transition Duration */}
              <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Hand Poses ({MOMO_GESTURE_LIBRARY.length})
                  </h2>
                  <span className="truncate font-mono-tech text-[10px] text-amber-300">
                    {gesture}
                  </span>
                </div>

                {/* Adjustable Pose Transition Blending Duration (300–700 ms) */}
                <label className="mt-2.5 block rounded-lg border border-white/10 bg-[#0f1522] px-2.5 py-2">
                  <div className="mb-1 flex items-center justify-between text-[10.5px] text-slate-300">
                    <span>Pose Blend Duration</span>
                    <span className="font-mono-tech text-cyan-300">
                      {Math.round(preferences.poseTransitionMs ?? 480)} ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min={300}
                    max={700}
                    step={20}
                    value={preferences.poseTransitionMs ?? 480}
                    onChange={(e) =>
                      onUpdatePreferences({ poseTransitionMs: Number(e.target.value) })
                    }
                    aria-label="Pose Transition Duration (ms)"
                    className="cad-range w-full"
                  />
                </label>

                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  {MOMO_GESTURE_LIBRARY.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectGesture(item.id)}
                      title={item.description}
                      className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors ${
                        gesture === item.id
                          ? 'border-amber-300 bg-amber-400/15 text-amber-100'
                          : 'border-white/10 bg-[#0f1522] text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div className="truncate">{item.label}</div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Articulated Mechanical Tail */}
              <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Articulated Monkey Tail
                  </h2>
                  <span className="font-mono-tech text-[10px] text-cyan-300">{tailAction}</span>
                </div>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  {MOMO_TAIL_ACTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTailAction(t.id)}
                      className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-medium transition-colors ${
                        tailAction === t.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-white/10 bg-[#0f1522] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Procedural Sound Effects & Audio */}
              <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Sound Synthesizer
                  </h2>
                  <span className="font-mono-tech text-[10px] text-slate-400">
                    {Math.round(volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => onChangeVolume(Number(e.target.value))}
                  aria-label="Momo Audio Volume"
                  className="cad-range mt-2 w-full"
                />
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  {MOMO_SOUNDS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onPlaySound(s.id)}
                      className="rounded-lg border border-white/10 bg-[#0f1522] px-2.5 py-1.5 text-left text-[11px] text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-100"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: 16-LAYER / 22-MODULE HARDWARE ASSEMBLY INSPECTOR */}
          {activeTab === 'assembly' && (
            <div className="cad-scroll flex-1 space-y-4 overflow-y-auto p-4">
              <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-cyan-300" />
                    <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                      Exploded Assembly ({MOMO_HARDWARE_COMPONENTS.length} Modules)
                    </h2>
                  </div>
                  <span className="font-mono-tech text-[10px] text-cyan-300">
                    {Math.round(explodeTarget * 100)}%
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={explodeTarget}
                  onChange={(e) => onChangeExplodeTarget(Number(e.target.value))}
                  aria-label="Explode Hardware Assembly"
                  className="cad-range mt-2.5 w-full"
                />

                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeExplodeTarget(explodeTarget > 0.5 ? 0 : 1)
                    }
                    className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 py-1.5 text-xs font-medium text-cyan-100 hover:bg-cyan-500/25"
                  >
                    {explodeTarget > 0.5 ? 'Assemble Robot' : 'Explode All Layers'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCadToolbar({ transparentShell: !cadToolbar.transparentShell })
                    }
                    className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                      cadToolbar.transparentShell
                        ? 'border-amber-300 bg-amber-400/15 text-amber-100'
                        : 'border-white/15 bg-[#0f1522] text-slate-300 hover:text-white'
                    }`}
                  >
                    {cadToolbar.transparentShell ? 'Opaque Shell' : 'Transparent Shell'}
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    Target: {settings.cadHeightMm}×{settings.cadWidthMm}×{settings.cadDepthMm} mm ·
                    Est. {totalMassG} g
                  </span>
                  <button
                    type="button"
                    onClick={onToggleHardwareLabels}
                    className="font-mono-tech text-[10px] text-cyan-300 hover:underline"
                  >
                    {showHardwareLabels ? 'Hide Labels' : 'Show Labels'}
                  </button>
                </div>
              </section>

              {/* Selected Component Detailed Engineering Card */}
              <section className="rounded-xl border border-cyan-400/35 bg-[#121c2e] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono-tech text-[10px] text-cyan-300">
                      MODULE {String(selectedPart.layerNumber).padStart(2, '0')} ·{' '}
                      {selectedPart.category.toUpperCase()}
                    </div>
                    <h3 className="mt-0.5 text-sm font-semibold text-white">
                      {selectedPart.name}
                    </h3>
                  </div>
                  <span className="shrink-0 rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono-tech text-[9.5px] text-amber-200">
                    {selectedPart.validationStatus}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {selectedPart.purpose}
                </p>

                <dl className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="rounded-lg bg-[#0d1422] p-2">
                    <dt className="text-[10px] text-slate-400">Dimensions</dt>
                    <dd className="font-mono-tech text-slate-100">{selectedPart.dimensions}</dd>
                  </div>
                  <div className="rounded-lg bg-[#0d1422] p-2">
                    <dt className="text-[10px] text-slate-400">Voltage / Current</dt>
                    <dd className="font-mono-tech text-cyan-200">
                      {selectedPart.voltageSpec} · {selectedPart.currentSpec}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-[#0d1422] p-2">
                    <dt className="text-[10px] text-slate-400">Est. Power Draw</dt>
                    <dd className="font-mono-tech text-amber-200">
                      {selectedPart.powerConsumption}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-[#0d1422] p-2">
                    <dt className="text-[10px] text-slate-400">Est. Mass</dt>
                    <dd className="font-mono-tech text-slate-100">{selectedPart.massGrams} g</dd>
                  </div>
                  <div className="col-span-2 rounded-lg bg-[#0d1422] p-2">
                    <dt className="text-[10px] text-slate-400">Electrical / Mechanical Bus</dt>
                    <dd className="text-slate-200">{selectedPart.connections}</dd>
                  </div>
                </dl>
              </section>

              {/* Selectable 22-Module Catalog */}
              <section className="space-y-1">
                {MOMO_HARDWARE_COMPONENTS.map((comp) => {
                  const selected = comp.id === selectedPart.id;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => onSelectHardware(comp.id)}
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        selected
                          ? 'border-cyan-400 bg-cyan-500/15 text-white'
                          : 'border-white/10 bg-[#131a29] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="font-mono-tech text-[10px] text-cyan-300">
                          {String(comp.layerNumber).padStart(2, '0')}
                        </span>
                        <span className="truncate text-xs font-medium">{comp.name}</span>
                      </div>
                      <span className="shrink-0 font-mono-tech text-[10px] text-slate-400">
                        {comp.massGrams}g
                      </span>
                    </button>
                  );
                })}
              </section>
            </div>
          )}

          {/* TAB 4: POWER & CHARGING */}
          {activeTab === 'power' && (
            <PowerChargingPanel
              chargingMode={chargingMode}
              batteryPercent={batteryPercent}
              sleepMode={sleepMode}
              powerFault={powerFault}
              showPowerFlow3D={cadToolbar.showPowerSystem}
              onSelectChargingMode={onSelectChargingMode}
              onChangeBatteryPercent={onChangeBatteryPercent}
              onToggleSleepMode={onToggleSleepMode}
              onSelectPowerFault={onSelectPowerFault}
              onTogglePowerFlow3D={() =>
                onUpdateCadToolbar({ showPowerSystem: !cadToolbar.showPowerSystem })
              }
              onExplodeChargingView={() => {
                onUpdateCadToolbar({
                  viewMode: 'exploded',
                  showPowerSystem: true,
                  transparentShell: true,
                });
                onChangeExplodeTarget(0.85);
                onSelectHardware('hw-battery-pack');
              }}
            />
          )}

          {/* TAB 5: IOT ARCHITECTURE */}
          {activeTab === 'iot' && (
            <IotArchitecturePanel
              providerStatus={providerStatus}
              showIotNetwork3D={cadToolbar.showIotNetwork}
              onToggleIotNetwork3D={() =>
                onUpdateCadToolbar({ showIotNetwork: !cadToolbar.showIotNetwork })
              }
            />
          )}

          {/* TAB 6: TECHNICAL SPECIFICATIONS */}
          {activeTab === 'specs' && (
            <TechnicalSpecsPanel
              settings={settings}
              providerStatus={providerStatus}
              onUpdateSettings={onUpdateSettings}
            />
          )}

          {/* TAB 7: ADAPTIVE PERSONALIZATION */}
          {activeTab === 'personalization' && (
            <div className="cad-scroll flex-1 space-y-4 overflow-y-auto p-4">
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Adaptive Personalization (Simulated)</span>
                  </div>
                  <span className="font-mono-tech text-[10px] text-amber-300">
                    Confidence {confidencePct}%
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-amber-100/85">
                  {PREFERENCE_LEARNING_DISCLOSURE}
                </p>
              </div>

              <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Learned Preference Profile
                  </h2>
                  <span className="font-mono-tech text-[10px] text-cyan-300">
                    {preferences.likesCount} Likes · {preferences.dislikesCount} Dislikes
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-white/10 bg-[#0d1320] p-2.5">
                    <div className="text-[10px] text-slate-400">Preferred Persona</div>
                    <div className="mt-0.5 font-semibold capitalize text-white">
                      {preferences.preferredPersonality.replace('_', ' ')}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#0d1320] p-2.5">
                    <div className="text-[10px] text-slate-400">Expression Warmth</div>
                    <div className="mt-0.5 font-mono-tech font-semibold text-amber-300">
                      {Math.round(preferences.expressionWarmth * 100)}%
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-2.5">
                  {[
                    {
                      label: 'Gesture Intensity',
                      key: 'gestureIntensity' as const,
                      min: 0.4,
                      max: 1.45,
                      val: preferences.gestureIntensity,
                    },
                    {
                      label: 'Animation Speed',
                      key: 'animationSpeed' as const,
                      min: 0.55,
                      max: 1.65,
                      val: preferences.animationSpeed,
                    },
                    {
                      label: 'Tail Speed',
                      key: 'tailSpeed' as const,
                      min: 0.45,
                      max: 1.7,
                      val: preferences.tailSpeed,
                    },
                    {
                      label: 'Tail Swing Range',
                      key: 'tailRange' as const,
                      min: 0.45,
                      max: 1.45,
                      val: preferences.tailRange,
                    },
                    {
                      label: 'Tail Intensity',
                      key: 'tailIntensity' as const,
                      min: 0.45,
                      max: 1.45,
                      val: preferences.tailIntensity,
                    },
                  ].map((slider) => (
                    <label key={slider.key} className="block">
                      <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                        <span>{slider.label}</span>
                        <span className="font-mono-tech text-cyan-300">
                          {slider.val.toFixed(2)}×
                        </span>
                      </div>
                      <input
                        type="range"
                        min={slider.min}
                        max={slider.max}
                        step={0.05}
                        value={slider.val}
                        onChange={(e) =>
                          onUpdatePreferences({ [slider.key]: Number(e.target.value) })
                        }
                        className="cad-range w-full"
                      />
                    </label>
                  ))}
                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                      <span>Pose Transition Blend</span>
                      <span className="font-mono-tech text-cyan-300">
                        {Math.round(preferences.poseTransitionMs ?? 480)} ms
                      </span>
                    </div>
                    <input
                      type="range"
                      min={300}
                      max={700}
                      step={20}
                      value={preferences.poseTransitionMs ?? 480}
                      onChange={(e) =>
                        onUpdatePreferences({ poseTransitionMs: Number(e.target.value) })
                      }
                      aria-label="Personalization Pose Transition Duration"
                      className="cad-range w-full"
                    />
                  </label>
                </div>

                {/* Personality Quick Override */}
                <div className="mt-3 border-t border-white/10 pt-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                    <Sliders className="h-3 w-3 text-cyan-300" />
                    <span>Active Companion Personality</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MOMO_PERSONALITIES.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectPersonality(p.id)}
                        className={`rounded-md border px-2 py-1 text-[10.5px] font-medium ${
                          personality === p.id
                            ? 'border-cyan-400 bg-cyan-500/20 text-white'
                            : 'border-white/10 bg-[#0d1320] text-slate-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onResetPreferences}
                  className="mt-3 w-full rounded-lg border border-white/15 bg-[#0f1522] py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-rose-400/50 hover:text-rose-200"
                >
                  Reset Learned Preferences
                </button>
              </section>

              <section className="rounded-xl border border-white/10 bg-[#141b2a] p-3.5">
                <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Recent Feedback History
                </h2>
                {preferences.history.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">
                    Click Like or Dislike on Momo’s chat responses to watch Momo gradually adapt
                    gesture energy, expression warmth, and tail liveliness.
                  </p>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    {preferences.history.slice(0, 8).map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-white/10 bg-[#0d1320] px-2.5 py-2 text-[11px]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="truncate font-medium text-slate-200">
                            “{item.prompt}”
                          </span>
                          <span
                            className={`font-mono-tech text-[10px] font-semibold ${
                              item.liked ? 'text-emerald-300' : 'text-rose-300'
                            }`}
                          >
                            {item.liked ? 'LIKED' : 'DISLIKED'}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono-tech text-[10px] text-slate-400">
                          {item.planSummary}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 8: SETTINGS & PERSISTENT SQLITE MEMORY */}
          {activeTab === 'settings' && (
            <SettingsMemoryPanel
              settings={settings}
              providerStatus={providerStatus}
              memoryNotes={memoryNotes}
              remindersCount={reminders.length}
              tasksCount={tasks.length}
              messagesCount={messages.length}
              testingConnection={testingConnection}
              onUpdateSettings={onUpdateSettings}
              onTestConnection={onTestConnection}
              onAddMemoryNote={onAddMemoryNote}
              onDeleteMemoryNote={onDeleteMemoryNote}
              onClearChatHistory={onClearChatHistory}
              onClearAllMemory={onClearAllMemory}
            />
          )}
        </aside>
      </main>
    </div>
  );
};

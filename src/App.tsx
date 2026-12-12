/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EngineeringDashboard } from './components/EngineeringDashboard';
import { IoTArchitectureModal } from './components/IoTArchitectureModal';
import { TechSpecsModal } from './components/TechSpecsModal';
import { DEMO_ACTION_PRESETS, mapUserMessageToAction } from './engine/AIActionMapper';
import {
  computeSimulatedTelemetry,
  stepChargingPercent,
} from './engine/ChargingSystemEngine';
import { buildIdleReturnState, canInterruptAction } from './engine/EmotionEngine';
import {
  IDLE_MODE_SPECS,
  pickAutonomousIdleAction,
} from './engine/IdleBehaviorController';
import {
  createReminderAction,
  createTaskCompletedAction,
  DEFAULT_REMINDERS,
} from './engine/ReminderBehaviorController';
import { soundManager } from './engine/SoundManager';
import { voiceAssistant } from './engine/VoiceAssistant';
import { RobotScene } from './three/RobotScene';
import type {
  ActionPriority,
  AIActionCommand,
  ArmGesture,
  CameraPreset,
  ChargingComponentId,
  ChargingDisplayOverlay,
  ChargingState,
  ChargingViewMode,
  ComponentId,
  DockConnectionState,
  FaceExpression,
  HeadAction,
  IdleMode,
  ReminderItem,
  SoundEffectId,
  ViewMode,
  VoiceStyle,
} from './types/robot';

export default function App() {
  // CAD & Engineering Viewport State (Turn 1 — Fully Preserved)
  const [viewMode, setViewMode] = useState<ViewMode>('external');
  const [explodeTarget, setExplodeTarget] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<ComponentId | null>(null);
  const [isolated, setIsolated] = useState<boolean>(false);
  const [showWiring, setShowWiring] = useState<boolean>(false);
  const [showPowerFocus, setShowPowerFocus] = useState<boolean>(false);
  const [showSensorFocus, setShowSensorFocus] = useState<boolean>(false);
  const [showIoTNetwork, setShowIoTNetwork] = useState<boolean>(false);
  const [showAnnotations, setShowAnnotations] = useState<boolean>(false);
  const [showComponentList, setShowComponentList] = useState<boolean>(true);
  const [showAnimationBar, setShowAnimationBar] = useState<boolean>(true);
  const [zenMode, setZenMode] = useState<boolean>(false);

  // Live Personality, Face, Gesture, Voice & Audio State (Turn 2)
  const [expression, setExpression] = useState<FaceExpression>('happy');
  const [gesture, setGesture] = useState<ArmGesture>('idle');
  const [headMotion, setHeadMotion] = useState<HeadAction>('idle');
  const [funnyMode, setFunnyMode] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timelineScrubTime, setTimelineScrubTime] = useState<number | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [reminderIcon, setReminderIcon] = useState<'none' | 'bell' | 'urgent'>('none');

  const [rightPanelTab, setRightPanelTab] = useState<'companion' | 'charging' | 'cad'>('companion');
  const [activeCommand, setActiveCommand] = useState<AIActionCommand | null>(null);
  const [isListeningMic, setIsListeningMic] = useState<boolean>(false);
  const [micMessage, setMicMessage] = useState<string | null>(null);

  const [voiceStyle, setVoiceStyle] = useState<VoiceStyle>('cute');
  const [voiceVolume, setVoiceVolume] = useState<number>(0.85);
  const [soundVolume, setSoundVolume] = useState<number>(0.55);
  const [soundMuted, setSoundMuted] = useState<boolean>(false);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [soundProfile, setSoundProfile] = useState<VoiceStyle>('cute');

  const [idleMode, setIdleMode] = useState<IdleMode>('cute');
  const [autonomousMovements, setAutonomousMovements] = useState<boolean>(true);
  const [autonomousSounds, setAutonomousSounds] = useState<boolean>(true);
  const [reminders, setReminders] = useState<ReminderItem[]>(DEFAULT_REMINDERS);

  // Dual Charging & Futuristic Dock Engineering State (Turn 3)
  const [chargingMode, setChargingMode] = useState<ChargingViewMode>('none');
  const [chargingState, setChargingState] = useState<ChargingState>('disconnected');
  const [dockState, setDockState] = useState<DockConnectionState>('undocked');
  const [batteryPercent, setBatteryPercent] = useState<number>(64);
  const [powerFlowType, setPowerFlowType] = useState<'wired' | 'wireless'>('wireless');
  const [showDockInScene, setShowDockInScene] = useState<boolean>(true);
  const [selectedChargingId, setSelectedChargingId] = useState<ChargingComponentId | null>(null);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('default');
  const [cameraResetNonce, setCameraResetNonce] = useState<number>(0);

  const [techSpecsOpen, setTechSpecsOpen] = useState<boolean>(false);
  const [iotModalOpen, setIotModalOpen] = useState<boolean>(false);

  // Priority & Timer refs for conflict-free action execution
  const activePriorityRef = useRef<ActionPriority | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  const actionTimerRef = useRef<number | null>(null);
  const followUpTimerRef = useRef<number | null>(null);
  const dockAlignTimerRef = useRef<number | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const idleTickRef = useRef<number>(0);

  const activeChargingMethod: 'none' | 'wired-usbc' | 'wireless-qi' =
    chargingMode === 'wired'
      ? 'wired-usbc'
      : chargingMode === 'wireless' || dockState === 'aligned-docked'
        ? 'wireless-qi'
        : 'none';

  const batteryTelemetry = useMemo(
    () =>
      computeSimulatedTelemetry({
        percentage: batteryPercent,
        chargingState,
        dockState,
        activeMethod: activeChargingMethod,
      }),
    [batteryPercent, chargingState, dockState, activeChargingMethod]
  );

  const chargingOverlay = useMemo<ChargingDisplayOverlay>(() => {
    if (chargingState === 'error') {
      return { mode: 'error', percentage: batteryPercent };
    }
    if (chargingState === 'low-battery') {
      return { mode: 'low', percentage: batteryPercent };
    }
    if (chargingState === 'fully-charged') {
      return { mode: 'full', percentage: 100 };
    }
    if (chargingState === 'charging') {
      return {
        mode: activeChargingMethod === 'wireless-qi' ? 'wireless' : 'wired',
        percentage: batteryPercent,
      };
    }
    if (chargingMode === 'battery-view' || chargingMode === 'wired' || chargingMode === 'wireless') {
      return {
        mode: activeChargingMethod === 'wireless-qi' ? 'wireless' : 'wired',
        percentage: batteryPercent,
      };
    }
    return { mode: 'none', percentage: batteryPercent };
  }, [chargingState, batteryPercent, activeChargingMethod, chargingMode]);

  // Sync audio manager & voice assistant settings
  useEffect(() => {
    soundManager.updateSettings({
      volume: soundVolume,
      muted: soundMuted,
      sfxEnabled,
      profile: soundProfile,
    });
  }, [soundVolume, soundMuted, sfxEnabled, soundProfile]);

  useEffect(() => {
    voiceAssistant.updateConfig({
      style: voiceStyle,
      volume: voiceVolume,
      muted: soundMuted,
    });
  }, [voiceStyle, voiceVolume, soundMuted]);

  const clearScheduledTimers = useCallback(() => {
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
    if (followUpTimerRef.current !== null) {
      window.clearTimeout(followUpTimerRef.current);
      followUpTimerRef.current = null;
    }
  }, []);

  const clearDockTimer = useCallback(() => {
    if (dockAlignTimerRef.current !== null) {
      window.clearTimeout(dockAlignTimerRef.current);
      dockAlignTimerRef.current = null;
    }
  }, []);

  const returnToIdle = useCallback(
    (modeOverride?: IdleMode) => {
      const targetMode = modeOverride ?? idleMode;
      const inactiveMs = Date.now() - lastActivityRef.current;
      const rest = buildIdleReturnState(targetMode, inactiveMs);
      activePriorityRef.current = null;
      setActiveCommand(null);
      setFunnyMode(false);
      setExpression(rest.expression);
      setGesture(rest.gesture);
      setHeadMotion(rest.headAction);
      setReminderIcon(rest.reminderIcon);
      setIsSpeaking(false);
      isSpeakingRef.current = false;
    },
    [idleMode]
  );

  // Unified EmotionEngine Action Dispatcher with priority conflict resolution
  const dispatchAction = useCallback(
    (cmd: AIActionCommand, opts?: { isAutonomous?: boolean }) => {
      const isAuto = opts?.isAutonomous ?? false;

      if (!canInterruptAction(activePriorityRef.current, cmd.priority, isSpeakingRef.current)) {
        return;
      }

      if (!isAuto) {
        lastActivityRef.current = Date.now();
      }

      clearScheduledTimers();
      voiceAssistant.stopSpeaking();

      // Auto-assemble smoothly when triggering expressive hand/arm demos from exploded state
      if (!isAuto && cmd.gesture !== 'idle') {
        setExplodeTarget(0);
        if (chargingMode === 'exploded-charging') {
          setChargingMode('none');
        }
      }

      activePriorityRef.current = cmd.priority;
      setIsPlaying(true);
      setTimelineScrubTime(null);
      setFunnyMode(cmd.gesture === 'funny-dance');
      setExpression(cmd.face_expression);
      setGesture(cmd.gesture);
      setHeadMotion(cmd.head_action);
      setReminderIcon(cmd.reminder_icon ?? 'none');
      if (!isAuto) {
        setActiveCommand(cmd);
      }

      if (!isAuto || autonomousSounds) {
        soundManager.play(cmd.sound_effect);
      }

      if (cmd.response_text && !isAuto) {
        voiceAssistant.speak(cmd.response_text, cmd.voice_style_override, {
          onStart: () => {
            setIsSpeaking(true);
            isSpeakingRef.current = true;
          },
          onEnd: () => {
            setIsSpeaking(false);
            isSpeakingRef.current = false;
          },
        });
      } else {
        setIsSpeaking(false);
        isSpeakingRef.current = false;
      }

      if (cmd.follow_up) {
        const nextStep: AIActionCommand = { ...cmd.follow_up };
        followUpTimerRef.current = window.setTimeout(() => {
          activePriorityRef.current = null;
          isSpeakingRef.current = false;
          dispatchAction(nextStep);
        }, cmd.duration_ms);
        return;
      }

      actionTimerRef.current = window.setTimeout(() => {
        returnToIdle();
      }, cmd.duration_ms);
    },
    [autonomousSounds, chargingMode, clearScheduledTimers, returnToIdle]
  );

  // Live Simulated Charging Ticker (advances % smoothly and celebrates upon reaching 100%)
  useEffect(() => {
    if (chargingState !== 'charging' || activeChargingMethod === 'none') return;

    const timer = window.setInterval(() => {
      setBatteryPercent((prev) => {
        const { nextPercent, reachedFull } = stepChargingPercent({
          currentPercent: prev,
          chargingState: 'charging',
          activeMethod: activeChargingMethod,
          dtSeconds: 0.4,
        });
        if (reachedFull) {
          setChargingState('fully-charged');
          setExpression('excited');
          setHeadMotion('happy_nod');
          setGesture(dockState === 'aligned-docked' ? 'idle' : 'celebrate');
          soundManager.play('charging-complete');
          setActiveCommand({
            action_name: 'Charging Complete (100%)',
            response_text: 'Yay! My battery is 100 percent charged and ready to go!',
            emotion: 'excited',
            face_expression: 'excited',
            sound_effect: 'charging-complete',
            gesture: dockState === 'aligned-docked' ? 'idle' : 'celebrate',
            head_action: 'happy_nod',
            mouth_animation: 'talking',
            duration_ms: 4200,
            priority: 'high',
          });
          voiceAssistant.speak('Yay! My battery is 100 percent charged and ready to go!', 'cute', {
            onStart: () => {
              setIsSpeaking(true);
              isSpeakingRef.current = true;
            },
            onEnd: () => {
              setIsSpeaking(false);
              isSpeakingRef.current = false;
            },
          });
        }
        return nextPercent;
      });
    }, 400);

    return () => window.clearInterval(timer);
  }, [chargingState, activeChargingMethod, dockState]);

  // Autonomous Idle Behavior Loop (never interrupts speech, active user actions, charging, or reminders)
  useEffect(() => {
    const spec = IDLE_MODE_SPECS.find((m) => m.id === idleMode);
    const intervalMs = spec ? spec.microIntervalMs : 11000;

    const id = window.setInterval(() => {
      if (explodeTarget > 0.1 || !isPlaying || chargingState === 'charging') return;
      if (activePriorityRef.current !== null || isSpeakingRef.current) return;

      const inactiveMs = Date.now() - lastActivityRef.current;
      if (inactiveMs < 9000) return;

      idleTickRef.current += 1;
      const micro = pickAutonomousIdleAction({
        idleMode,
        inactiveMs,
        tickIndex: idleTickRef.current,
        autonomousMovements,
        autonomousSounds,
      });

      if (micro) {
        dispatchAction(micro, { isAutonomous: true });
      }
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [
    idleMode,
    autonomousMovements,
    autonomousSounds,
    explodeTarget,
    isPlaying,
    chargingState,
    dispatchAction,
  ]);

  // Cleanup timers & speech on unmount
  useEffect(() => {
    return () => {
      clearScheduledTimers();
      clearDockTimer();
      voiceAssistant.stopSpeaking();
      voiceAssistant.stopListening();
    };
  }, [clearScheduledTimers, clearDockTimer]);

  // Keyboard shortcut 'H' toggles Focus 3D / Zen Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setZenMode((prev) => !prev);
      } else if (e.key === 'Escape') {
        setTechSpecsOpen(false);
        setIotModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Dual Charging Mode Orchestrator (Wired USB-C, Wireless Qi, Battery View, Dock View, Power Flow, 17-Layer Exploded)
  const handleSelectChargingMode = useCallback(
    (mode: ChargingViewMode) => {
      lastActivityRef.current = Date.now();
      clearScheduledTimers();
      clearDockTimer();
      voiceAssistant.stopSpeaking();
      setIsSpeaking(false);
      isSpeakingRef.current = false;
      setFunnyMode(false);
      setExplodeTarget(0);
      setChargingMode(mode);
      setRightPanelTab('charging');

      if (mode === 'none') {
        setChargingState('disconnected');
        setDockState('undocked');
        setActiveCommand(null);
        setExpression('happy');
        setGesture('idle');
        setHeadMotion('idle');
        setCameraPreset('default');
        setCameraResetNonce((n) => n + 1);
        return;
      }

      if (mode === 'wired') {
        setDockState('undocked');
        setPowerFlowType('wired');
        setChargingState('charging');
        setBatteryPercent((p) => (p >= 98 ? 62 : p));
        setExpression('happy');
        setGesture('idle');
        setHeadMotion('happy_nod');
        soundManager.play('charging-wired');
        setSelectedChargingId('chg-wired-pcb');
        setActiveCommand({
          action_name: 'Wired USB-C Charging Active',
          response_text: 'Bloop! USB-C cable connected — charging my 3.7 volt battery safely!',
          emotion: 'happy',
          face_expression: 'happy',
          sound_effect: 'charging-wired',
          gesture: 'idle',
          head_action: 'happy_nod',
          mouth_animation: 'smile',
          duration_ms: 4200,
          priority: 'high',
        });
        setCameraPreset('side');
        setCameraResetNonce((n) => n + 1);
        return;
      }

      if (mode === 'wireless') {
        setPowerFlowType('wireless');
        setShowDockInScene(true);
        setDockState('approaching');
        setChargingState('connected');
        setBatteryPercent((p) => (p >= 98 ? 58 : p));
        setExpression('cute');
        setGesture('idle');
        setHeadMotion('slow_tilt');
        soundManager.play('charging-dock');
        setSelectedChargingId('chg-dock-tx-coil');
        setCameraPreset('default');
        setCameraResetNonce((n) => n + 1);

        // Smoothly transition from approaching -> aligned-docked + wireless inductive charging
        dockAlignTimerRef.current = window.setTimeout(() => {
          setDockState('aligned-docked');
          setChargingState('charging');
          setExpression('sleepy');
          setGesture('idle');
          setHeadMotion('shy_down');
          setActiveCommand({
            action_name: 'Wireless Qi Docking Active',
            response_text: 'Cozy! Coils aligned on my charging dock — taking a peaceful power nap.',
            emotion: 'sleepy',
            face_expression: 'sleepy',
            sound_effect: 'charging-dock',
            gesture: 'idle',
            head_action: 'shy_down',
            mouth_animation: 'smile',
            duration_ms: 4600,
            priority: 'high',
          });
        }, 700);
        return;
      }

      if (mode === 'battery-view') {
        setDockState('undocked');
        setSelectedChargingId('chg-battery-pack');
        setSelectedId('battery-bms-pack');
        setCameraPreset('internal-closeup');
        setCameraResetNonce((n) => n + 1);
        soundManager.play('button');
        return;
      }

      if (mode === 'dock-view') {
        setShowDockInScene(true);
        setDockState('undocked');
        setSelectedChargingId('chg-dock-shell');
        setCameraPreset('dock-closeup');
        setCameraResetNonce((n) => n + 1);
        soundManager.play('button');
        return;
      }

      if (mode === 'power-flow') {
        setShowDockInScene(true);
        if (powerFlowType === 'wireless') {
          setDockState('aligned-docked');
          setChargingState('charging');
        } else {
          setDockState('undocked');
          setChargingState('charging');
        }
        setSelectedChargingId('chg-pdb');
        setCameraPreset('default');
        setCameraResetNonce((n) => n + 1);
        soundManager.play('confirmation');
        return;
      }

      if (mode === 'exploded-charging') {
        setShowDockInScene(true);
        setDockState('aligned-docked');
        setSelectedChargingId('chg-rx-coil');
        setCameraPreset('charging-exploded');
        setCameraResetNonce((n) => n + 1);
        soundManager.play('confirmation');
      }
    },
    [clearScheduledTimers, clearDockTimer, powerFlowType]
  );

  const handleSetChargingState = useCallback(
    (nextState: ChargingState) => {
      lastActivityRef.current = Date.now();
      setChargingState(nextState);
      if (nextState === 'disconnected') {
        setDockState('undocked');
        setExpression('happy');
        setGesture('idle');
        setActiveCommand(null);
        soundManager.play('button');
      } else if (nextState === 'connected') {
        if (chargingMode === 'none') setChargingMode('wired');
        setExpression('cute');
        soundManager.play('charging-wired');
      } else if (nextState === 'charging') {
        if (chargingMode === 'none') setChargingMode('wired');
        if (batteryPercent >= 99) setBatteryPercent(60);
        setExpression(chargingMode === 'wireless' ? 'sleepy' : 'happy');
        setGesture('idle');
        soundManager.play(chargingMode === 'wireless' ? 'charging-dock' : 'charging-wired');
      } else if (nextState === 'fully-charged') {
        setBatteryPercent(100);
        setExpression('excited');
        setHeadMotion('happy_nod');
        setGesture(dockState === 'aligned-docked' ? 'idle' : 'celebrate');
        soundManager.play('charging-complete');
        setActiveCommand({
          action_name: 'Battery Fully Charged',
          response_text: 'Yay! 100 percent fully charged!',
          emotion: 'excited',
          face_expression: 'excited',
          sound_effect: 'charging-complete',
          gesture: dockState === 'aligned-docked' ? 'idle' : 'celebrate',
          head_action: 'happy_nod',
          mouth_animation: 'smile',
          duration_ms: 4000,
          priority: 'high',
        });
      } else if (nextState === 'low-battery') {
        setBatteryPercent(12);
        setDockState('undocked');
        setExpression('low-battery');
        setHeadMotion('shy_down');
        setGesture('sad');
        soundManager.play('low-battery');
        setActiveCommand({
          action_name: 'Low Battery Alert (12%)',
          response_text: 'Yawn... my battery is low! Please plug in USB-C or place me on my charging dock.',
          emotion: 'sleepy',
          face_expression: 'low-battery',
          sound_effect: 'low-battery',
          gesture: 'sad',
          head_action: 'shy_down',
          mouth_animation: 'talking',
          duration_ms: 4600,
          priority: 'high',
        });
      } else if (nextState === 'error') {
        setExpression('error');
        setHeadMotion('tilt');
        setGesture('idle');
        soundManager.play('error');
        setActiveCommand({
          action_name: 'Charging Protection Fault',
          response_text: 'Charging paused by thermal and foreign-object protection! Please check alignment.',
          emotion: 'error',
          face_expression: 'error',
          sound_effect: 'error',
          gesture: 'idle',
          head_action: 'tilt',
          mouth_animation: 'talking',
          duration_ms: 4600,
          priority: 'high',
        });
      }
    },
    [chargingMode, batteryPercent, dockState]
  );

  // CAD Component Selection automatically opens CAD Spec tab
  const handleSelectComponent = useCallback((id: ComponentId | null) => {
    setSelectedId(id);
    if (id) {
      setRightPanelTab('cad');
      soundManager.play('button');
    } else {
      setIsolated(false);
    }
  }, []);

  const handleSelectChargingComponent = useCallback((id: ChargingComponentId | null) => {
    setSelectedChargingId(id);
    if (id) {
      setRightPanelTab('charging');
      soundManager.play('button');
    }
  }, []);

  const handleToggleIsolated = useCallback(() => {
    setIsolated((prev) => {
      if (!prev && !selectedId) {
        setSelectedId('esp32-s3-board');
        setRightPanelTab('cad');
        return true;
      }
      return !prev;
    });
  }, [selectedId]);

  const handleSetViewMode = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    setIsolated(false);
  }, []);

  const handleSetExplodeTarget = useCallback((val: number) => {
    setExplodeTarget(val);
    if (val > 0.25) {
      setChargingMode('none');
      setShowAnnotations(true);
    } else if (val === 0) {
      setShowAnnotations(false);
    }
  }, []);

  const handleResetCamera = useCallback(() => {
    setCameraPreset('default');
    setCameraResetNonce((n) => n + 1);
  }, []);

  const handleTogglePowerFocus = useCallback(() => {
    setShowPowerFocus((prev) => {
      const next = !prev;
      if (next) {
        setShowSensorFocus(false);
        setShowWiring(true);
        setSelectedId('battery-bms-pack');
        setRightPanelTab('charging');
      }
      return next;
    });
  }, []);

  const handleToggleSensorFocus = useCallback(() => {
    setShowSensorFocus((prev) => {
      const next = !prev;
      if (next) {
        setShowPowerFocus(false);
        setShowWiring(true);
        setSelectedId('sensor-suite');
        setRightPanelTab('cad');
      }
      return next;
    });
  }, []);

  // Conversational & Companion Handlers
  const handleSendMessage = useCallback(
    (text: string) => {
      setMicMessage(null);
      const command = mapUserMessageToAction(text);
      dispatchAction(command);
    },
    [dispatchAction]
  );

  const handleToggleMic = useCallback(() => {
    if (isListeningMic) {
      voiceAssistant.stopListening();
      setIsListeningMic(false);
      return;
    }

    setMicMessage(null);
    soundManager.play('listening');
    setExpression('listening');
    setGesture('listening');
    setHeadMotion('slow_tilt');

    const started = voiceAssistant.startListening({
      onResult: (transcript) => {
        setIsListeningMic(false);
        handleSendMessage(transcript);
      },
      onError: (msg) => {
        setMicMessage(msg);
        setIsListeningMic(false);
      },
      onEnd: () => {
        setIsListeningMic(false);
      },
    });

    if (started) {
      setIsListeningMic(true);
    }
  }, [isListeningMic, handleSendMessage]);

  const handleTriggerDemoAction = useCallback(
    (command: AIActionCommand) => {
      if (command.action_name === 'Reset to Idle') {
        clearScheduledTimers();
        voiceAssistant.stopSpeaking();
        soundManager.play('button');
        returnToIdle();
        return;
      }
      dispatchAction(command);
    },
    [clearScheduledTimers, dispatchAction, returnToIdle]
  );

  const handleToggleFunnyMode = useCallback(() => {
    if (funnyMode) {
      clearScheduledTimers();
      voiceAssistant.stopSpeaking();
      returnToIdle();
      return;
    }
    const preset = DEMO_ACTION_PRESETS.find((p) => p.id === 'FUNNY MODE');
    if (preset) {
      dispatchAction(preset.command);
    }
  }, [funnyMode, clearScheduledTimers, returnToIdle, dispatchAction]);

  const handleSetExpression = useCallback(
    (expr: FaceExpression) => {
      lastActivityRef.current = Date.now();
      clearScheduledTimers();
      voiceAssistant.stopSpeaking();
      activePriorityRef.current = null;
      setActiveCommand(null);
      setFunnyMode(false);
      setIsSpeaking(false);
      isSpeakingRef.current = false;
      setReminderIcon('none');
      setExpression(expr);
      soundManager.play('button');
    },
    [clearScheduledTimers]
  );

  const handleSetGesture = useCallback(
    (g: ArmGesture) => {
      lastActivityRef.current = Date.now();
      clearScheduledTimers();
      activePriorityRef.current = null;
      setFunnyMode(false);
      setGesture(g);
      if (explodeTarget > 0) setExplodeTarget(0);
      soundManager.play('hand-movement');
    },
    [clearScheduledTimers, explodeTarget]
  );

  const handleSetIdleMode = useCallback(
    (mode: IdleMode) => {
      lastActivityRef.current = Date.now();
      setIdleMode(mode);
      if (activePriorityRef.current === null || activePriorityRef.current === 'idle') {
        returnToIdle(mode);
      }
    },
    [returnToIdle]
  );

  const handleTriggerReminder = useCallback(
    (reminder: ReminderItem) => {
      const cmd = createReminderAction(reminder);
      dispatchAction(cmd);
    },
    [dispatchAction]
  );

  const handleCompleteReminder = useCallback(
    (reminderId: string) => {
      const target = reminders.find((r) => r.id === reminderId);
      setReminders((prev) =>
        prev.map((r) => (r.id === reminderId ? { ...r, completed: true } : r))
      );
      const cmd = createTaskCompletedAction(target);
      dispatchAction(cmd);
    },
    [reminders, dispatchAction]
  );

  const handleAddReminder = useCallback((title: string, urgent: boolean) => {
    const newItem: ReminderItem = {
      id: `rem-${Date.now()}`,
      title,
      dueLabel: urgent ? 'Urgent · Due Soon' : 'Scheduled · Today',
      urgent,
      completed: false,
    };
    setReminders((prev) => [newItem, ...prev]);
    soundManager.play('confirmation');
  }, []);

  return (
    <>
      <EngineeringDashboard
        viewMode={viewMode}
        explodeTarget={explodeTarget}
        selectedId={selectedId}
        isolated={isolated}
        showWiring={showWiring}
        showPowerFocus={showPowerFocus}
        showSensorFocus={showSensorFocus}
        showIoTNetwork={showIoTNetwork}
        showAnnotations={showAnnotations}
        showComponentList={showComponentList}
        showAnimationBar={showAnimationBar}
        zenMode={zenMode}
        expression={expression}
        gesture={gesture}
        headMotion={headMotion}
        funnyMode={funnyMode}
        isPlaying={isPlaying}
        timelineScrubTime={timelineScrubTime}
        cameraPreset={cameraPreset}
        rightPanelTab={rightPanelTab}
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
        chargingMode={chargingMode}
        powerFlowType={powerFlowType}
        batteryTelemetry={batteryTelemetry}
        showDockInScene={showDockInScene}
        selectedChargingId={selectedChargingId}
        onSetRightPanelTab={setRightPanelTab}
        onSelectChargingMode={handleSelectChargingMode}
        onSetPowerFlowType={(type) => {
          setPowerFlowType(type);
          if (chargingMode === 'power-flow') {
            setDockState(type === 'wireless' ? 'aligned-docked' : 'undocked');
          }
        }}
        onSetChargingState={handleSetChargingState}
        onSetBatteryPercent={(pct) => {
          setBatteryPercent(pct);
          if (pct <= 15 && chargingState === 'disconnected') {
            setChargingState('low-battery');
          }
        }}
        onToggleShowDock={() => setShowDockInScene((prev) => !prev)}
        onSelectChargingComponent={handleSelectChargingComponent}
        onTriggerDemoAction={handleTriggerDemoAction}
        onSendMessage={handleSendMessage}
        onToggleMic={handleToggleMic}
        onSetVoiceStyle={setVoiceStyle}
        onSetVoiceVolume={setVoiceVolume}
        onSetSoundVolume={setSoundVolume}
        onToggleMute={() => setSoundMuted((prev) => !prev)}
        onToggleSfx={() => setSfxEnabled((prev) => !prev)}
        onSetSoundProfile={setSoundProfile}
        onPlaySoundEffect={(sfx: SoundEffectId) => soundManager.play(sfx)}
        onSetIdleMode={handleSetIdleMode}
        onToggleAutonomousMovements={() => setAutonomousMovements((prev) => !prev)}
        onToggleAutonomousSounds={() => setAutonomousSounds((prev) => !prev)}
        onTriggerReminder={handleTriggerReminder}
        onCompleteReminder={handleCompleteReminder}
        onAddReminder={handleAddReminder}
        onSetViewMode={handleSetViewMode}
        onSetExplodeTarget={handleSetExplodeTarget}
        onSelectComponent={handleSelectComponent}
        onToggleIsolated={handleToggleIsolated}
        onResetCamera={handleResetCamera}
        onSetCameraPreset={(preset) => {
          setCameraPreset(preset);
          setCameraResetNonce((n) => n + 1);
        }}
        onToggleWiring={() => {
          setShowWiring((prev) => {
            const next = !prev;
            if (next && viewMode === 'external') {
              setViewMode('transparent');
            }
            return next;
          });
        }}
        onTogglePowerFocus={handleTogglePowerFocus}
        onToggleSensorFocus={handleToggleSensorFocus}
        onToggleIoTNetwork={() => setShowIoTNetwork((prev) => !prev)}
        onToggleAnnotations={() => setShowAnnotations((prev) => !prev)}
        onToggleComponentList={() => setShowComponentList((prev) => !prev)}
        onToggleAnimationBar={() => setShowAnimationBar((prev) => !prev)}
        onToggleZenMode={() => setZenMode((prev) => !prev)}
        onOpenTechSpecs={() => setTechSpecsOpen(true)}
        onOpenIoTDiagram={() => setIotModalOpen(true)}
        onSetExpression={handleSetExpression}
        onSetGesture={handleSetGesture}
        onSetHeadMotion={(m) => {
          setFunnyMode(false);
          setHeadMotion(m);
        }}
        onToggleFunnyMode={handleToggleFunnyMode}
        onTogglePlaying={() => {
          setIsPlaying((prev) => {
            if (!prev) setTimelineScrubTime(null);
            return !prev;
          });
        }}
        onScrubTimeline={(t) => {
          setTimelineScrubTime(t);
          if (t !== null) setIsPlaying(false);
        }}
      >
        <RobotScene
          viewMode={viewMode}
          explodeTarget={explodeTarget}
          selectedId={selectedId}
          isolated={isolated}
          showWiring={showWiring}
          showPowerFocus={showPowerFocus}
          showSensorFocus={showSensorFocus}
          showIoTNetwork={showIoTNetwork}
          showAnnotations={showAnnotations}
          expression={expression}
          gesture={gesture}
          headMotion={headMotion}
          funnyMode={funnyMode}
          isSpeaking={isSpeaking}
          reminderIcon={reminderIcon}
          idleMode={idleMode}
          autonomousMovements={autonomousMovements}
          isPlaying={isPlaying}
          timelineScrubTime={timelineScrubTime}
          cameraPreset={cameraPreset}
          cameraResetNonce={cameraResetNonce}
          chargingMode={chargingMode}
          chargingState={chargingState}
          dockState={dockState}
          powerFlowType={powerFlowType}
          showDockInScene={showDockInScene}
          chargingOverlay={chargingOverlay}
          armMovementLocked={batteryTelemetry.armMovementLocked}
          selectedChargingId={selectedChargingId}
          onSelectChargingComponent={handleSelectChargingComponent}
          onSelectComponent={handleSelectComponent}
          onOpenIoTDiagram={() => setIotModalOpen(true)}
        />
      </EngineeringDashboard>

      <IoTArchitectureModal
        open={iotModalOpen}
        onClose={() => setIotModalOpen(false)}
      />

      <TechSpecsModal
        open={techSpecsOpen}
        onClose={() => setTechSpecsOpen(false)}
        onInspectComponent={(id) => {
          setSelectedId(id);
          setRightPanelTab('cad');
          if (viewMode === 'external') setViewMode('transparent');
        }}
      />
    </>
  );
}

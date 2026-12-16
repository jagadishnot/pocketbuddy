import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LiveVoicePanel, type VoiceServerStatus } from './momo/components/LiveVoicePanel';
import { RobotControlDashboard } from './momo/components/RobotControlDashboard';
import { momoSoundEngine } from './momo/engines/MomoSoundEngine';
import {
  RealtimeVoiceSessionClient,
  type LiveVoiceConfig,
  type LiveVoiceConnectionState,
  type LiveVoiceProvider,
  type LiveVoiceResponseLength,
  type LiveVoiceTranscriptEntry,
  type VoiceLatencyMetrics,
} from './momo/engines/realtimeVoiceClient';
import { HeyMomoWakeWordEngine, isWakeWordSupported } from './momo/engines/wakeWordEngine';
import { buildCuteInteractionPlan } from './momo/engines/UnifiedAIResponseEngine';
import {
  applyUserReactionFeedback,
  createDefaultMomoPreferences,
  loadMomoPreferences,
  resolveEffectiveMotionProfile,
  saveMomoPreferences,
} from './momo/engines/UserPreferenceLearningEngine';
import {
  DEFAULT_IDLE_GESTURE,
  DEFAULT_POSE_TRANSITION_MS,
  getEmotionPoseDefaults,
} from './momo/engines/MomoGestureEngine';
import { MomoRobot3D } from './momo/three/MomoRobot3D';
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
  MomoHeadAction,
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
} from './momo/types';

const DEFAULT_SETTINGS: MomoAssistantSettings = {
  provider: 'gemini',
  geminiModel: 'gemini-4-hydrogen',
  openaiModel: 'gpt-4.1-mini',
  temperature: 0.7,
  responseStyle: 'cute_companion',
  cadHeightMm: 125,
  cadWidthMm: 90,
  cadDepthMm: 80,
  cadTargetWeightG: 360,
};

const DEFAULT_PROVIDER_STATUS: MomoProviderStatus = {
  geminiConfigured: false,
  openaiConfigured: false,
  recommendedProvider: null,
  availableGeminiModels: [
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Fast & Capable)' },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Ultra-Fast)' },
  ],
  availableOpenAIModels: [
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 Mini (Responses API)' },
    { id: 'gpt-4o-mini', label: 'GPT-4o Mini (Responses API)' },
    { id: 'gpt-4.1', label: 'GPT-4.1 (Responses API)' },
  ],
  verifiedProvider: null,
  verifiedModel: null,
  lastTestLatencyMs: null,
  lastTestError: null,
};

const DEFAULT_VOICE_SERVER_STATUS: VoiceServerStatus = {
  loaded: false,
  geminiLiveConfigured: false,
  openaiRealtimeConfigured: false,
  geminiLiveModel: 'gemini-4-live',
  openaiRealtimeModel: 'gpt-realtime',
  geminiVoices: [
    { id: 'Puck', label: 'Puck — Cheerful & Playful (Momo Default)' },
    { id: 'Zephyr', label: 'Zephyr — Bright & Friendly' },
    { id: 'Kore', label: 'Kore — Warm & Calm' },
    { id: 'Aoede', label: 'Aoede — Expressive & Gentle' },
    { id: 'Leda', label: 'Leda — Youthful & Crisp' },
    { id: 'Fenrir', label: 'Fenrir — Energetic & Bold' },
  ],
  openaiVoices: [
    { id: 'coral', label: 'Coral — Bright & Friendly' },
    { id: 'shimmer', label: 'Shimmer — Warm & Expressive' },
    { id: 'alloy', label: 'Alloy — Balanced & Natural' },
    { id: 'verse', label: 'Verse — Conversational & Lively' },
    { id: 'sage', label: 'Sage — Calm & Thoughtful' },
    { id: 'ballad', label: 'Ballad — Gentle & Storytelling' },
  ],
  languages: [
    { id: 'auto', label: 'Auto / Multilingual' },
    { id: 'english', label: 'English' },
    { id: 'tamil', label: 'Tamil (தமிழ்)' },
    { id: 'tanglish', label: 'Tanglish (Tamil + English)' },
    { id: 'hindi', label: 'Hindi (हिन्दी)' },
  ],
};

const DEFAULT_LIVE_VOICE_CONFIG: LiveVoiceConfig = {
  provider: 'gemini_live',
  voiceName: 'Puck',
  language: 'auto',
  personality: 'cheerful',
  responseLength: 'ultra_short',
  humorLevel: 'medium',
  speakingSpeed: 1.05,
  volume: 0.85,
  muted: false,
};

const INITIAL_LATENCY_METRICS: VoiceLatencyMetrics = {
  lastLatencyMs: null,
  avgLatencyMs: null,
  sampleCount: 0,
  interruptionCount: 0,
};

const DEFAULT_CAD_TOOLBAR: MomoCadToolbarState = {
  viewMode: 'assembled',
  transparentShell: false,
  xrayShell: false,
  isolateSelected: false,
  showWiring: false,
  showPowerSystem: false,
  showSensors: false,
  showIotNetwork: false,
  animationEnabled: true,
};

const INITIAL_WELCOME_MESSAGE: MomoChatMessage = {
  id: 'momo-welcome',
  sender: 'momo',
  text: 'Hi! I’m PocketBuddy AI — Momo, your compact mini AI companion & personal assistant. Ask me anything, use voice input, create reminders or tasks, or explore my 3D robotics architecture!',
  timestamp: Date.now(),
  plan: {
    id: 'welcome-plan',
    text: 'Hi! I’m PocketBuddy AI — Momo, your compact mini AI companion & personal assistant.',
    emotion: 'happy',
    face_expression: 'happy',
    sound_effect: 'greeting',
    gesture: 'gentle_greeting',
    head_action: 'gentle_nod',
    tail_action: 'happy_wag',
    duration_ms: 2600,
    personality_used: 'cheerful',
  },
};

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function parseDbMessage(row: {
  id: string;
  sender: 'user' | 'momo';
  text: string;
  timestamp: number;
  provider?: string | null;
  model?: string | null;
  planJson?: string | null;
  feedback?: 'liked' | 'disliked' | null;
  toolEventsJson?: string | null;
}): MomoChatMessage {
  let plan: MomoResponsePlan | undefined;
  let toolEvents: MomoChatMessage['toolEvents'];
  try {
    if (row.planJson) plan = JSON.parse(row.planJson) as MomoResponsePlan;
  } catch {
    // ignore malformed stored JSON
  }
  try {
    if (row.toolEventsJson) toolEvents = JSON.parse(row.toolEventsJson);
  } catch {
    // ignore
  }
  return {
    id: row.id,
    sender: row.sender,
    text: row.text,
    timestamp: row.timestamp,
    provider: row.provider ?? undefined,
    model: row.model ?? undefined,
    plan,
    feedback: row.feedback ?? undefined,
    toolEvents,
  };
}

export function App() {
  const [activeTab, setActiveTab] = useState<MomoDashboardTab>('ai');
  const [cameraPreset, setCameraPreset] = useState<MomoCameraPreset>('hero');
  const [cameraPresetNonce, setCameraPresetNonce] = useState(0);

  const [personality, setPersonality] = useState<MomoPersonality>('cheerful');
  const [preferences, setPreferences] = useState<MomoUserPreferences>(() => loadMomoPreferences());
  const [settings, setSettings] = useState<MomoAssistantSettings>(DEFAULT_SETTINGS);
  const [providerStatus, setProviderStatus] = useState<MomoProviderStatus>(DEFAULT_PROVIDER_STATUS);
  const [testingConnection, setTestingConnection] = useState(false);

  // Live Momo 3D multimodal robot state — default idle is relaxed standing_idle
  const [emotion, setEmotion] = useState<MomoEmotion>('happy');
  const [gesture, setGesture] = useState<MomoGesture>(DEFAULT_IDLE_GESTURE);
  const [headAction, setHeadAction] = useState<MomoHeadAction>('idle');
  const [tailAction, setTailAction] = useState<MomoTailAction>('neutral_idle');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sleepMode, setSleepMode] = useState(false);
  const [blushBoost, setBlushBoost] = useState(0);
  const [activeCuteInteraction, setActiveCuteInteraction] =
    useState<MomoCuteInteractionId | null>(null);

  // Voice & audio state
  const [volume, setVolume] = useState(0.72);
  const [muted, setMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const voiceSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  // 14-Mode CAD Toolbar & 22-Part Hardware Assembly state
  const [cadToolbar, setCadToolbar] = useState<MomoCadToolbarState>(DEFAULT_CAD_TOOLBAR);
  const [explodeTarget, setExplodeTarget] = useState(0);
  const [showHardwareLabels, setShowHardwareLabels] = useState(true);
  const [selectedHardwareId, setSelectedHardwareId] = useState<MomoHardwareComponentId | null>(
    'hw-rpi-zero2w'
  );

  // Power & Charging Simulated Telemetry state
  const [chargingMode, setChargingMode] = useState<MomoChargingMode>('none');
  const [powerFault, setPowerFault] = useState<MomoPowerFault>('none');
  const [batteryPercent, setBatteryPercent] = useState(78);

  // Real AI Chat, Tools & SQLite Memory state
  const [messages, setMessages] = useState<MomoChatMessage[]>([INITIAL_WELCOME_MESSAGE]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [pendingConfirmations, setPendingConfirmations] = useState<MomoPendingConfirmation[]>([]);
  const [reminders, setReminders] = useState<MomoReminder[]>([]);
  const [tasks, setTasks] = useState<MomoTask[]>([]);
  const [memoryNotes, setMemoryNotes] = useState<MomoMemoryNote[]>([]);
  const [activePlan, setActivePlan] = useState<MomoResponsePlan | null>(null);

  const actionTimerRef = useRef<number | null>(null);
  const chatAbortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  // Real-time two-way AI voice conversation state
  const [aiSubMode, setAiSubMode] = useState<'voice' | 'text'>('voice');
  const [travelMode, setTravelMode] = useState(false);
  const [voiceServerStatus, setVoiceServerStatus] = useState<VoiceServerStatus>(
    DEFAULT_VOICE_SERVER_STATUS
  );
  const [liveVoiceState, setLiveVoiceState] = useState<LiveVoiceConnectionState>('disconnected');
  const [liveVoiceConfig, setLiveVoiceConfig] = useState<LiveVoiceConfig>(DEFAULT_LIVE_VOICE_CONFIG);
  const [liveVoiceError, setLiveVoiceError] = useState<{
    message: string;
    code?: string;
    setupInstructions?: string;
  } | null>(null);
  const [liveInputLevel, setLiveInputLevel] = useState(0);
  const [liveOutputLevel, setLiveOutputLevel] = useState(0);
  const [liveTranscripts, setLiveTranscripts] = useState<LiveVoiceTranscriptEntry[]>([]);
  const [liveUserDraft, setLiveUserDraft] = useState('');
  const [liveMomoDraft, setLiveMomoDraft] = useState('');
  const [lastVoiceBehaviorLabel, setLastVoiceBehaviorLabel] = useState<string | null>(null);
  const [saveVoiceHistory, setSaveVoiceHistory] = useState(true);
  const [latencyMetrics, setLatencyMetrics] = useState<VoiceLatencyMetrics>(INITIAL_LATENCY_METRICS);
  const [wakeWordMode, setWakeWordMode] = useState(false);
  const [wakeWordNotice, setWakeWordNotice] = useState<string | null>(null);
  const wakeWordSupported = useMemo(() => isWakeWordSupported(), []);

  const liveAudioLevelRef = useRef(0);
  const liveVoiceClientRef = useRef<RealtimeVoiceSessionClient | null>(null);
  const wakeWordEngineRef = useRef<HeyMomoWakeWordEngine | null>(null);
  const saveVoiceHistoryRef = useRef(saveVoiceHistory);
  const liveVoiceConfigRef = useRef(liveVoiceConfig);

  useEffect(() => {
    saveVoiceHistoryRef.current = saveVoiceHistory;
  }, [saveVoiceHistory]);

  useEffect(() => {
    liveVoiceConfigRef.current = liveVoiceConfig;
  }, [liveVoiceConfig]);

  // Hydrate persistent SQLite memory & server AI provider status on mount
  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      try {
        const [statusRes, memRes, voiceRes] = await Promise.all([
          fetch('/api/ai/status'),
          fetch('/api/memory'),
          fetch('/api/voice/status'),
        ]);
        if (cancelled) return;

        if (voiceRes.ok) {
          const vs = await voiceRes.json();
          setVoiceServerStatus((prev) => ({
            ...prev,
            loaded: true,
            geminiLiveConfigured: Boolean(vs.geminiLiveConfigured),
            openaiRealtimeConfigured: Boolean(vs.openaiRealtimeConfigured),
            openaiKeyIssue: typeof vs.openaiKeyIssue === 'string' ? vs.openaiKeyIssue : null,
            geminiLiveModel: vs.geminiLiveModel ?? prev.geminiLiveModel,
            openaiRealtimeModel: vs.openaiRealtimeModel ?? prev.openaiRealtimeModel,
            geminiVoices: vs.geminiVoices ?? prev.geminiVoices,
            openaiVoices: vs.openaiVoices ?? prev.openaiVoices,
            languages: vs.languages ?? prev.languages,
          }));
        }

        if (statusRes.ok) {
          const st = await statusRes.json();
          setProviderStatus((prev) => ({
            ...prev,
            statusLoaded: true,
            geminiConfigured: Boolean(st.geminiConfigured),
            openaiConfigured: Boolean(st.openaiConfigured),
            recommendedProvider: st.recommendedProvider ?? null,
            availableGeminiModels: st.availableGeminiModels ?? prev.availableGeminiModels,
            availableOpenAIModels: st.availableOpenAIModels ?? prev.availableOpenAIModels,
          }));
          if (st.settings) {
            setSettings((prev) => ({
              ...prev,
              ...st.settings,
              cadHeightMm:
                st.settings.cadHeightMm >= 105 && st.settings.cadHeightMm <= 155
                  ? st.settings.cadHeightMm
                  : DEFAULT_SETTINGS.cadHeightMm,
              cadWidthMm:
                st.settings.cadWidthMm >= 75 && st.settings.cadWidthMm <= 115
                  ? st.settings.cadWidthMm
                  : DEFAULT_SETTINGS.cadWidthMm,
              cadDepthMm:
                st.settings.cadDepthMm >= 65 && st.settings.cadDepthMm <= 105
                  ? st.settings.cadDepthMm
                  : DEFAULT_SETTINGS.cadDepthMm,
              cadTargetWeightG:
                st.settings.cadTargetWeightG >= 250 && st.settings.cadTargetWeightG <= 400
                  ? st.settings.cadTargetWeightG
                  : DEFAULT_SETTINGS.cadTargetWeightG,
            }));
          }
        }

        if (memRes.ok) {
          const mem = await memRes.json();
          if (Array.isArray(mem.messages) && mem.messages.length > 0) {
            setMessages(mem.messages.map(parseDbMessage));
          }
          if (Array.isArray(mem.reminders)) setReminders(mem.reminders);
          if (Array.isArray(mem.tasks)) setTasks(mem.tasks);
          if (Array.isArray(mem.notes)) setMemoryNotes(mem.notes);
          if (mem.preferences && typeof mem.preferences === 'object') {
            setPreferences((prev) => ({
              ...prev,
              ...mem.preferences,
              isSimulatedAdaptation: true,
            }));
          }
          if (mem.settings) {
            setSettings((prev) => ({
              ...prev,
              ...mem.settings,
              cadHeightMm:
                mem.settings.cadHeightMm >= 105 && mem.settings.cadHeightMm <= 155
                  ? mem.settings.cadHeightMm
                  : DEFAULT_SETTINGS.cadHeightMm,
              cadWidthMm:
                mem.settings.cadWidthMm >= 75 && mem.settings.cadWidthMm <= 115
                  ? mem.settings.cadWidthMm
                  : DEFAULT_SETTINGS.cadWidthMm,
              cadDepthMm:
                mem.settings.cadDepthMm >= 65 && mem.settings.cadDepthMm <= 105
                  ? mem.settings.cadDepthMm
                  : DEFAULT_SETTINGS.cadDepthMm,
              cadTargetWeightG:
                mem.settings.cadTargetWeightG >= 250 && mem.settings.cadTargetWeightG <= 400
                  ? mem.settings.cadTargetWeightG
                  : DEFAULT_SETTINGS.cadTargetWeightG,
            }));
          }
        }
      } catch {
        // Backend may still be booting; UI remains cleanly responsive
      }
    }
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist simulated preferences to localStorage + SQLite
  useEffect(() => {
    saveMomoPreferences(preferences);
  }, [preferences]);

  const persistPreferencesToDb = useCallback((next: MomoUserPreferences) => {
    void fetch('/api/memory/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    }).catch(() => {});
  }, []);

  // Sync sound engine parameters
  useEffect(() => {
    momoSoundEngine.setVolume(volume);
    momoSoundEngine.setMuted(muted);
    momoSoundEngine.setPersonality(personality);
  }, [volume, muted, personality]);

  // Simulated battery ticker (pauses during simulated BMS faults)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (powerFault !== 'none') return;
      setBatteryPercent((prev) => {
        if (chargingMode === 'wired') return Math.min(100, prev + 0.6);
        if (chargingMode === 'wireless') return Math.min(100, prev + 0.35);
        return Math.max(12, prev - 0.03);
      });
    }, 1500);
    return () => window.clearInterval(id);
  }, [chargingMode, powerFault]);

  useEffect(() => {
    return () => {
      if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
      chatAbortRef.current?.abort();
      recognitionRef.current?.stop();
      momoSoundEngine.stopSpeech();
      wakeWordEngineRef.current?.stop();
      liveVoiceClientRef.current?.disconnect();
    };
  }, []);

  const persistVoiceTurnIfEnabled = useCallback(
    (sender: 'user' | 'momo', text: string, provider: LiveVoiceProvider, model: string) => {
      if (!saveVoiceHistoryRef.current || !text.trim()) return;
      const mappedProvider = provider === 'openai_realtime' ? 'openai' : 'gemini';
      void fetch('/api/voice/transcript', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender, text, provider: mappedProvider, model }),
      })
        .then(async (res) => {
          if (!res.ok) return;
          const saved = (await res.json()) as { id: string; timestamp: number };
          setMessages((prev) => [
            ...prev,
            {
              id: saved.id,
              sender,
              text,
              timestamp: saved.timestamp,
              provider: mappedProvider,
              model,
            },
          ]);
        })
        .catch(() => {});
    },
    []
  );

  const ensureLiveVoiceClient = useCallback(() => {
    if (liveVoiceClientRef.current) return liveVoiceClientRef.current;
    const client = new RealtimeVoiceSessionClient({
      onStateChange: (nextState) => {
        setLiveVoiceState(nextState);
        if (nextState === 'listening') {
          liveAudioLevelRef.current = 0;
          setIsSpeaking(false);
          setSleepMode(false);
          setEmotion('listening');
          setHeadAction('curious_tilt');
          setGesture(DEFAULT_IDLE_GESTURE);
          setTailAction('neutral_idle');
        } else if (nextState === 'thinking') {
          liveAudioLevelRef.current = 0;
          setIsSpeaking(false);
          setEmotion('thinking');
          setGesture('think_chin_other_on_hip');
          setHeadAction('thinking_look');
          setTailAction('thinking_curl');
        } else if (nextState === 'speaking') {
          setIsSpeaking(true);
        } else if (nextState === 'interrupted') {
          // Immediately stop speaking & active gesture safely; smoothly return to standing_idle
          if (actionTimerRef.current) {
            window.clearTimeout(actionTimerRef.current);
            actionTimerRef.current = null;
          }
          liveAudioLevelRef.current = 0;
          setIsSpeaking(false);
          setEmotion('listening');
          setGesture(DEFAULT_IDLE_GESTURE);
          setHeadAction('curious_tilt');
          setTailAction('neutral_idle');
          setLastVoiceBehaviorLabel('Interrupted — standing ready');
        } else if (nextState === 'reconnecting') {
          liveAudioLevelRef.current = 0;
          setIsSpeaking(false);
          setEmotion('thinking');
          setGesture(DEFAULT_IDLE_GESTURE);
          setHeadAction('curious_tilt');
          setTailAction('neutral_idle');
        } else if (nextState === 'disconnected' || nextState === 'wake_armed') {
          liveAudioLevelRef.current = 0;
          setIsSpeaking(false);
          setEmotion('happy');
          setGesture(DEFAULT_IDLE_GESTURE);
          setHeadAction('idle');
          setTailAction('neutral_idle');
        }
      },
      onError: (err) => {
        setLiveVoiceError(err);
      },
      onInputLevel: (lvl) => {
        setLiveInputLevel(lvl);
      },
      onOutputLevel: (lvl) => {
        liveAudioLevelRef.current = lvl;
        setLiveOutputLevel(lvl);
      },
      onUserTranscript: (text, isFinal) => {
        if (!isFinal) {
          setLiveUserDraft(text);
          return;
        }
        setLiveUserDraft('');
        const cfg = liveVoiceConfigRef.current;
        const model =
          cfg.provider === 'gemini_live'
            ? voiceServerStatus.geminiLiveModel
            : voiceServerStatus.openaiRealtimeModel;
        setLiveTranscripts((prev) => [
          ...prev,
          {
            id: `lv-u-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: 'user',
            text,
            timestamp: Date.now(),
            provider: cfg.provider,
            model,
            isFinal: true,
          },
        ]);
        persistVoiceTurnIfEnabled('user', text, cfg.provider, model);
      },
      onMomoTranscript: (text, isFinal, model) => {
        if (!isFinal) {
          setLiveMomoDraft(text);
          return;
        }
        setLiveMomoDraft('');
        const cfg = liveVoiceConfigRef.current;
        setLiveTranscripts((prev) => [
          ...prev,
          {
            id: `lv-m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: 'momo',
            text,
            timestamp: Date.now(),
            provider: cfg.provider,
            model,
            isFinal: true,
          },
        ]);
        persistVoiceTurnIfEnabled('momo', text, cfg.provider, model);
      },
      onBehaviorCue: (cue) => {
        setEmotion(cue.emotion);
        setGesture(cue.gesture);
        setHeadAction(cue.headAction);
        setTailAction(cue.tailAction);
        setLastVoiceBehaviorLabel(cue.label);
      },
      onPendingConfirmation: (conf) => {
        setPendingConfirmations((prev) => [...prev, conf]);
      },
      onToolEvent: (summary, mutatedDb) => {
        const cfg = liveVoiceConfigRef.current;
        const model =
          cfg.provider === 'gemini_live'
            ? voiceServerStatus.geminiLiveModel
            : voiceServerStatus.openaiRealtimeModel;
        setLiveTranscripts((prev) => [
          ...prev,
          {
            id: `lv-act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: 'action',
            text: summary,
            timestamp: Date.now(),
            provider: cfg.provider,
            model,
            isFinal: true,
          },
        ]);
        if (mutatedDb) {
          void fetch('/api/memory')
            .then((r) => (r.ok ? r.json() : null))
            .then((mem) => {
              if (!mem) return;
              if (Array.isArray(mem.reminders)) setReminders(mem.reminders);
              if (Array.isArray(mem.tasks)) setTasks(mem.tasks);
              if (Array.isArray(mem.notes)) setMemoryNotes(mem.notes);
            })
            .catch(() => {});
        }
      },
      onLatencyUpdate: (metrics) => {
        setLatencyMetrics(metrics);
      },
    });
    liveVoiceClientRef.current = client;
    return client;
  }, [persistVoiceTurnIfEnabled, voiceServerStatus.geminiLiveModel, voiceServerStatus.openaiRealtimeModel]);

  const handleStartLiveVoice = useCallback(
    (initialCommand = '') => {
      wakeWordEngineRef.current?.stop();
      setWakeWordMode(false);
      setWakeWordNotice(null);
      momoSoundEngine.stopSpeech();
      const client = ensureLiveVoiceClient();
      void client.connect(liveVoiceConfigRef.current, initialCommand);
    },
    [ensureLiveVoiceClient]
  );

  const handleEndLiveVoice = useCallback(() => {
    wakeWordEngineRef.current?.stop();
    setWakeWordMode(false);
    liveVoiceClientRef.current?.disconnect();
    setLiveUserDraft('');
    setLiveMomoDraft('');
  }, []);

  const handleToggleWakeWordMode = useCallback(() => {
    if (!wakeWordSupported) {
      setWakeWordNotice('Wake-word detection is not supported in this browser — tap Talk instead.');
      return;
    }

    if (wakeWordMode) {
      wakeWordEngineRef.current?.stop();
      setWakeWordMode(false);
      setWakeWordNotice(null);
      if (liveVoiceState === 'wake_armed') {
        setLiveVoiceState('disconnected');
      }
      return;
    }

    if (liveVoiceState !== 'disconnected') {
      liveVoiceClientRef.current?.disconnect();
    }

    if (!wakeWordEngineRef.current) {
      wakeWordEngineRef.current = new HeyMomoWakeWordEngine({
        onWakeDetected: (trailingCommand) => {
          momoSoundEngine.play('greeting');
          setWakeWordMode(false);
          setWakeWordNotice(null);
          handleStartLiveVoice(trailingCommand);
        },
        onError: (reason) => {
          setWakeWordMode(false);
          setWakeWordNotice(reason);
          setLiveVoiceState('disconnected');
        },
      });
    }

    const started = wakeWordEngineRef.current.start('en-US');
    if (started) {
      setWakeWordMode(true);
      setWakeWordNotice(null);
      setLiveVoiceState('wake_armed');
      setEmotion('listening');
      setHeadAction('curious_tilt');
      setGesture(DEFAULT_IDLE_GESTURE);
    }
  }, [handleStartLiveVoice, liveVoiceState, wakeWordMode, wakeWordSupported]);

  const handleSelectLiveVoiceProvider = useCallback(
    (provider: LiveVoiceProvider) => {
      wakeWordEngineRef.current?.stop();
      setWakeWordMode(false);
      if (liveVoiceState !== 'disconnected') {
        liveVoiceClientRef.current?.disconnect();
      }
      setLiveVoiceError(null);
      setLiveVoiceConfig((prev) => {
        const defaultVoice = provider === 'gemini_live' ? 'Puck' : 'coral';
        return {
          ...prev,
          provider,
          voiceName: defaultVoice,
        };
      });
    },
    [liveVoiceState]
  );

  const handleUpdateLiveVoiceConfig = useCallback((patch: Partial<LiveVoiceConfig>) => {
    setLiveVoiceConfig((prev) => {
      const next = { ...prev, ...patch };
      if (patch.personality) {
        setPersonality(patch.personality);
      }
      void liveVoiceClientRef.current?.updateSessionConfig(next);
      return next;
    });
  }, []);

  const handleSelectResponseLength = useCallback(
    (mode: LiveVoiceResponseLength) => {
      handleUpdateLiveVoiceConfig({ responseLength: mode });
      const isLiveNow =
        liveVoiceState === 'listening' ||
        liveVoiceState === 'thinking' ||
        liveVoiceState === 'speaking' ||
        liveVoiceState === 'interrupted';
      if (mode === 'explain_more' && isLiveNow) {
        liveVoiceClientRef.current?.requestExplainMore();
      }
    },
    [handleUpdateLiveVoiceConfig, liveVoiceState]
  );

  const handleToggleLiveMuteMic = useCallback(() => {
    setLiveVoiceConfig((prev) => {
      const nextMuted = !prev.muted;
      liveVoiceClientRef.current?.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const handleStopLiveSpeaking = useCallback(() => {
    liveVoiceClientRef.current?.stopSpeaking();
    liveAudioLevelRef.current = 0;
  }, []);

  const effectiveMotion = useMemo(
    () => resolveEffectiveMotionProfile(personality, preferences),
    [personality, preferences]
  );

  const jumpCamera = useCallback((preset: MomoCameraPreset) => {
    setCameraPreset(preset);
    setCameraPresetNonce((n) => n + 1);
  }, []);

  /**
   * Synchronizes OLED face, sound effect, voice TTS, arms, head & legs to an action plan.
   */
  const executeResponsePlan = useCallback((plan: MomoResponsePlan, speakText = true) => {
    if (actionTimerRef.current) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }

    const enteringSleep = plan.emotion === 'sleepy' || plan.tail_action === 'sleep_curl';
    setSleepMode(enteringSleep);
    setEmotion(plan.face_expression);
    setGesture(plan.hand_pose ?? plan.gesture);
    setHeadAction(plan.head_action);
    setTailAction(plan.tail_action);
    setActivePlan(plan);

    momoSoundEngine.play(plan.sound_effect);

    if (speakText && plan.text.trim()) {
      momoSoundEngine.speak(plan.text, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    }

    if (!enteringSleep) {
      actionTimerRef.current = window.setTimeout(() => {
        setGesture(DEFAULT_IDLE_GESTURE);
        setHeadAction('idle');
        setTailAction('neutral_idle');
        setBlushBoost(0);
        setActiveCuteInteraction(null);
      }, Math.max(2800, plan.duration_ms + 900));
    }
  }, []);

  // --- Settings Update (persisted in SQLite) ---
  const handleUpdateSettings = useCallback((patch: Partial<MomoAssistantSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    void fetch('/api/memory/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }).catch(() => {});
  }, []);

  // --- Live Provider Connection Test ---
  const handleTestConnection = useCallback(
    async (providerOverride?: AIProviderChoice) => {
      setTestingConnection(true);
      setProviderStatus((prev) => ({ ...prev, lastTestError: null }));
      try {
        const res = await fetch('/api/ai/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: providerOverride ?? settings.provider,
            geminiModel: settings.geminiModel,
            openaiModel: settings.openaiModel,
          }),
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          setProviderStatus((prev) => ({
            ...prev,
            verifiedProvider: data.provider,
            verifiedModel: data.model,
            lastTestLatencyMs: data.latencyMs,
            lastTestError: null,
          }));
          momoSoundEngine.play('happy_chirp');
        } else {
          setProviderStatus((prev) => ({
            ...prev,
            verifiedProvider: null,
            verifiedModel: null,
            lastTestLatencyMs: null,
            lastTestError:
              [data.error, data.setupInstructions].filter(Boolean).join(' ') ||
              'Connection test failed.',
          }));
          momoSoundEngine.play('bloop');
        }
      } catch (err) {
        setProviderStatus((prev) => ({
          ...prev,
          verifiedProvider: null,
          lastTestError:
            err instanceof Error ? err.message : 'Unable to reach server connection test endpoint.',
        }));
      } finally {
        setTestingConnection(false);
      }
    },
    [settings.geminiModel, settings.openaiModel, settings.provider]
  );

  // --- Real AI Chat via Server-Side OpenAI Responses API / Google Gemini API ---
  const handleSendMessage = useCallback(
    async (rawInput: string) => {
      const input = rawInput.trim();
      if (!input || isChatLoading) return;

      if (explodeTarget > 0.1) {
        setExplodeTarget(0);
        setCadToolbar((prev) => ({ ...prev, viewMode: 'assembled', transparentShell: false }));
      }

      chatAbortRef.current?.abort();
      const controller = new AbortController();
      chatAbortRef.current = controller;

      const tempUserId = `user-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: tempUserId,
          sender: 'user',
          text: input,
          timestamp: Date.now(),
        },
      ]);

      setIsChatLoading(true);
      setSleepMode(false);
      setEmotion('thinking');
      setGesture('think_chin_other_on_hip');
      setHeadAction('thinking_look');
      setTailAction('thinking_curl');
      momoSoundEngine.play('thinking');

      const dislikedGestures = Object.entries(preferences.gestureWeights)
        .filter(([, w]) => typeof w === 'number' && w < -0.25)
        .map(([g]) => g);

      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: input,
            personality,
            provider: settings.provider,
            dislikedGestures,
            animationSpeed: effectiveMotion.animationSpeed,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          const errorText =
            data.error || 'AI provider returned an error. Please check Settings and try again.';
          const errMsg: MomoChatMessage = {
            id: `err-${Date.now()}`,
            sender: 'momo',
            text: errorText,
            setupInstructions: data.setupInstructions,
            timestamp: Date.now(),
            isError: true,
          };
          setMessages((prev) => [...prev, errMsg]);
          setEmotion('confused');
          setGesture('thinking_pose');
          setHeadAction('curious_tilt');
          setTailAction('curious_curl');
          momoSoundEngine.play('bloop');
          return;
        }

        const momoMsg: MomoChatMessage = {
          id: data.momoMessageId || `momo-${Date.now()}`,
          sender: 'momo',
          text: data.replyText,
          timestamp: Date.now(),
          provider: data.provider,
          model: data.model,
          plan: data.plan,
          toolEvents: data.toolEvents,
        };

        setMessages((prev) => [...prev, momoMsg]);

        if (data.provider === 'gemini' || data.provider === 'openai') {
          setProviderStatus((prev) => ({
            ...prev,
            verifiedProvider: data.provider,
            verifiedModel: data.model ?? prev.verifiedModel,
            lastTestError: null,
          }));
        }

        if (Array.isArray(data.pendingConfirmations) && data.pendingConfirmations.length > 0) {
          setPendingConfirmations((prev) => [...prev, ...data.pendingConfirmations]);
        }

        if (data.plan) {
          executeResponsePlan(
            {
              ...data.plan,
              text: data.replyText,
            },
            true
          );
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          setEmotion('curious');
          setGesture(DEFAULT_IDLE_GESTURE);
          setHeadAction('idle');
          return;
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `net-err-${Date.now()}`,
            sender: 'momo',
            text: 'Could not reach the PocketBuddy AI backend. Please verify the server is running and try again.',
            timestamp: Date.now(),
            isError: true,
          },
        ]);
        setEmotion('confused');
        setGesture('confused_palm_up_other_on_hip');
      } finally {
        setIsChatLoading(false);
        chatAbortRef.current = null;
      }
    },
    [
      effectiveMotion.animationSpeed,
      executeResponsePlan,
      explodeTarget,
      isChatLoading,
      personality,
      preferences.gestureWeights,
      settings.provider,
    ]
  );

  const handleStopResponse = useCallback(() => {
    chatAbortRef.current?.abort();
    momoSoundEngine.stopSpeech();
    setIsChatLoading(false);
    setIsSpeaking(false);
    setGesture(DEFAULT_IDLE_GESTURE);
    setHeadAction('idle');
    setTailAction('neutral_idle');
  }, []);

  const handleRegenerateLast = useCallback(() => {
    const lastUser = [...messages].reverse().find((m) => m.sender === 'user');
    if (lastUser) {
      void handleSendMessage(lastUser.text);
    }
  }, [handleSendMessage, messages]);

  // --- Tool Confirmation Execution ---
  const handleConfirmTool = useCallback(
    async (conf: MomoPendingConfirmation) => {
      setPendingConfirmations((prev) => prev.filter((c) => c.id !== conf.id));
      try {
        const res = await fetch('/api/tools/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ toolName: conf.toolName, args: conf.args }),
        });
        const data = await res.json();
        if (Array.isArray(data.reminders)) setReminders(data.reminders);
        if (Array.isArray(data.tasks)) setTasks(data.tasks);
        if (Array.isArray(data.notes)) setMemoryNotes(data.notes);

        const summary = data.summary || `Completed ${conf.toolName}.`;
        setMessages((prev) => [
          ...prev,
          {
            id: `tool-ok-${Date.now()}`,
            sender: 'momo',
            text: `Done! ${summary}`,
            timestamp: Date.now(),
            toolEvents: [{ toolName: conf.toolName, status: 'executed', summary }],
          },
        ]);
        executeResponsePlan(
          {
            id: `tool-plan-${Date.now()}`,
            text: `Done! ${summary}`,
            assistant_text: `Done! ${summary}`,
            emotion: 'proud',
            face_expression: 'proud',
            sound_effect: 'happy_chirp',
            gesture: 'proud_hands_on_hips',
            hand_pose: 'proud_hands_on_hips',
            head_action: 'gentle_nod',
            tail_action: 'happy_wag',
            duration_ms: 2200,
            personality_used: personality,
          },
          true
        );
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `tool-err-${Date.now()}`,
            sender: 'momo',
            text: `Could not execute ${conf.toolName}.`,
            timestamp: Date.now(),
            isError: true,
          },
        ]);
      }
    },
    [executeResponsePlan, personality]
  );

  const handleCancelTool = useCallback((id: string) => {
    setPendingConfirmations((prev) => prev.filter((c) => c.id !== id));
    momoSoundEngine.play('bloop');
  }, []);

  // --- Web Speech API Voice Input ---
  const handleToggleVoiceInput = useCallback(() => {
    setVoiceError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError(
        'Voice input (Web Speech API) is not supported in this browser. Type your message below.'
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    try {
      momoSoundEngine.stopSpeech();
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onstart = () => {
        setIsListening(true);
        setSleepMode(false);
        setEmotion('listening');
        setHeadAction('curious_tilt');
        setTailAction('curious_curl');
      };
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          void handleSendMessage(transcript);
        }
      };
      rec.onerror = (ev) => {
        setVoiceError(
          ev.error === 'not-allowed'
            ? 'Microphone permission was denied. Enable mic access or type instead.'
            : `Voice recognition error (${ev.error ?? 'unavailable'}).`
        );
        setIsListening(false);
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setVoiceError('Could not start browser voice input. Please type your message.');
      setIsListening(false);
    }
  }, [handleSendMessage, isListening]);

  // --- SQLite Reminders, Tasks & Memory Notes CRUD ---
  const handleCreateReminder = useCallback(async (title: string, dueAt: string) => {
    const res = await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, dueAt }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.reminders)) setReminders(data.reminders);
      momoSoundEngine.play('happy_chirp');
    }
  }, []);

  const handleToggleReminder = useCallback(async (id: string, completed: boolean) => {
    const res = await fetch(`/api/reminders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.reminders)) setReminders(data.reminders);
    }
  }, []);

  const handleDeleteReminder = useCallback(async (id: string) => {
    const res = await fetch(`/api/reminders/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.reminders)) setReminders(data.reminders);
    }
  }, []);

  const handleCreateTask = useCallback(async (title: string, priority: 'low' | 'medium' | 'high') => {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, priority }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.tasks)) setTasks(data.tasks);
      momoSoundEngine.play('bloop');
    }
  }, []);

  const handleToggleTask = useCallback(async (id: string, completed: boolean) => {
    const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.tasks)) setTasks(data.tasks);
    }
  }, []);

  const handleDeleteTask = useCallback(async (id: string) => {
    const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.tasks)) setTasks(data.tasks);
    }
  }, []);

  const handleAddMemoryNote = useCallback(async (key: string, value: string) => {
    const res = await fetch('/api/memory/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.notes)) setMemoryNotes(data.notes);
      momoSoundEngine.play('happy_chirp');
    }
  }, []);

  const handleDeleteMemoryNote = useCallback(async (id: string) => {
    const res = await fetch(`/api/memory/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.notes)) setMemoryNotes(data.notes);
    }
  }, []);

  const handleClearChatHistory = useCallback(async () => {
    await fetch('/api/chat/history', { method: 'DELETE' }).catch(() => {});
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setPendingConfirmations([]);
    momoSoundEngine.play('bloop');
  }, []);

  const handleClearAllMemory = useCallback(async () => {
    await fetch('/api/memory', { method: 'DELETE' }).catch(() => {});
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setPendingConfirmations([]);
    setReminders([]);
    setTasks([]);
    setMemoryNotes([]);
    const fresh = createDefaultMomoPreferences();
    setPreferences(fresh);
    momoSoundEngine.play('bloop');
  }, []);

  // --- Feedback Rating (Simulated Preference Adaptation + SQLite) ---
  const handleRateMessage = useCallback(
    (messageId: string, liked: boolean) => {
      void fetch('/api/chat/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageId, feedback: liked ? 'liked' : 'disliked' }),
      }).catch(() => {});

      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === messageId);
        if (idx === -1) return prev;
        const targetMsg = prev[idx];
        if (!targetMsg.plan) return prev;

        let prompt = 'Interactive reaction';
        for (let i = idx - 1; i >= 0; i--) {
          if (prev[i].sender === 'user') {
            prompt = prev[i].text;
            break;
          }
        }

        setPreferences((currPrefs) => {
          const next = applyUserReactionFeedback(currPrefs, {
            prompt,
            plan: targetMsg.plan!,
            liked,
          });
          persistPreferencesToDb(next);
          return next;
        });

        momoSoundEngine.play(liked ? 'happy_chirp' : 'bloop');

        return prev.map((m) =>
          m.id === messageId ? { ...m, feedback: liked ? 'liked' : 'disliked' } : m
        );
      });
    },
    [persistPreferencesToDb]
  );

  // --- Local 3D Cute Interactions (distinct from LLM chat) ---
  const handleRunCuteInteraction = useCallback(
    (interactionId: MomoCuteInteractionId) => {
      if (explodeTarget > 0.1) setExplodeTarget(0);
      setCadToolbar((prev) => ({
        ...prev,
        viewMode: 'assembled',
        transparentShell: false,
        isolateSelected: false,
      }));
      setActiveCuteInteraction(interactionId);
      setBlushBoost(interactionId === 'pat_cheek' ? 0.9 : interactionId === 'shy' ? 0.65 : 0);
      const plan = buildCuteInteractionPlan(interactionId, personality, preferences);
      executeResponsePlan(plan, true);
    },
    [explodeTarget, personality, preferences, executeResponsePlan]
  );

  const handleHeadPat = useCallback(() => {
    if (explodeTarget > 0.1) return;
    handleRunCuteInteraction('pet_head');
  }, [explodeTarget, handleRunCuteInteraction]);

  const handlePatCheek = useCallback(() => {
    if (explodeTarget > 0.1) return;
    handleRunCuteInteraction('pat_cheek');
  }, [explodeTarget, handleRunCuteInteraction]);

  const handleTickleBelly = useCallback(() => {
    if (explodeTarget > 0.1) return;
    handleRunCuteInteraction('tickling');
  }, [explodeTarget, handleRunCuteInteraction]);

  // --- 14-Mode CAD Toolbar Handlers ---
  const handleSelectCadViewMode = useCallback(
    (mode: MomoCadToolbarState['viewMode']) => {
      setCadToolbar((prev) => ({
        ...prev,
        viewMode: mode,
        transparentShell:
          mode === 'internal' || mode === 'cutaway' ? true : mode === 'external' ? false : prev.transparentShell,
        isolateSelected: mode === 'assembled' || mode === 'external' ? false : prev.isolateSelected,
      }));
      if (mode === 'exploded') {
        setExplodeTarget(1);
        setChargingMode('none');
        setSleepMode(false);
        setActivePlan(null);
        jumpCamera('exploded');
      } else if (mode === 'internal') {
        setExplodeTarget(0.18);
        jumpCamera('pcb');
      } else if (mode === 'cutaway') {
        setExplodeTarget(0.32);
        jumpCamera('front');
      } else {
        setExplodeTarget(0);
        if (mode === 'external') {
          setCadToolbar((prev) => ({
            ...prev,
            viewMode: 'external',
            transparentShell: false,
            xrayShell: false,
            showWiring: false,
            showPowerSystem: false,
            showSensors: false,
            showIotNetwork: false,
            isolateSelected: false,
          }));
        }
        jumpCamera('hero');
      }
    },
    [jumpCamera]
  );

  const handleChangeExplodeTarget = useCallback(
    (val: number) => {
      setExplodeTarget(val);
      if (val > 0.25) {
        setCadToolbar((prev) => ({ ...prev, viewMode: 'exploded' }));
        setChargingMode('none');
        setSleepMode(false);
        setActivePlan(null);
        jumpCamera('exploded');
      } else if (val === 0) {
        setCadToolbar((prev) => ({ ...prev, viewMode: 'assembled' }));
        jumpCamera('hero');
      }
    },
    [jumpCamera]
  );

  // --- Dual Charging Handlers ---
  const handleSelectChargingMode = useCallback(
    (mode: MomoChargingMode) => {
      setChargingMode(mode);
      if (mode === 'wireless') {
        setExplodeTarget(0);
        setCadToolbar((prev) => ({ ...prev, viewMode: 'assembled', transparentShell: false }));
        setSleepMode(true);
        setEmotion('sleepy');
        setGesture('hands_fold');
        setHeadAction('sleep_droop');
        setTailAction('sleep_curl');
        setActivePlan({
          id: `dock-${Date.now()}`,
          text: 'Docked on my compact wireless charging cradle — seated in cozy sleep mode (simulated telemetry).',
          emotion: 'sleepy',
          face_expression: 'sleepy',
          sound_effect: 'sleep',
          gesture: 'hands_fold',
          head_action: 'sleep_droop',
          tail_action: 'sleep_curl',
          duration_ms: 3000,
          personality_used: personality,
        });
        momoSoundEngine.play('sleep');
        jumpCamera('dock');
      } else if (mode === 'wired') {
        setExplodeTarget(0);
        setCadToolbar((prev) => ({ ...prev, viewMode: 'assembled', transparentShell: false }));
        setSleepMode(false);
        setEmotion('happy');
        setGesture('thumbs_up');
        setTailAction('curious_curl');
        setActivePlan({
          id: `usbc-${Date.now()}`,
          text: 'Rear USB-C wired charging connected — simulated 5V/2A power rails active.',
          emotion: 'happy',
          face_expression: 'happy',
          sound_effect: 'bloop',
          gesture: 'thumbs_up',
          head_action: 'gentle_nod',
          tail_action: 'curious_curl',
          duration_ms: 2400,
          personality_used: personality,
        });
        momoSoundEngine.play('bloop');
        jumpCamera('rear');
      } else {
        setSleepMode(false);
        setEmotion('happy');
        setGesture('wave');
        setHeadAction('gentle_nod');
        setTailAction('happy_wag');
        setActivePlan(null);
        momoSoundEngine.play('boop');
        jumpCamera('hero');
      }
    },
    [jumpCamera, personality]
  );

  const handleToggleSleepMode = useCallback(() => {
    setSleepMode((prev) => {
      const next = !prev;
      if (next) {
        setEmotion('sleepy');
        setGesture('hands_fold');
        setHeadAction('sleep_droop');
        setTailAction('sleep_curl');
        momoSoundEngine.play('sleep');
      } else {
        setEmotion('happy');
        setGesture('gentle_greeting');
        setHeadAction('gentle_nod');
        setTailAction('happy_wag');
        momoSoundEngine.play('greeting');
      }
      return next;
    });
  }, []);

  const handleResetRobot = useCallback(() => {
    if (actionTimerRef.current) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
    momoSoundEngine.stopSpeech();
    setIsSpeaking(false);
    setSleepMode(false);
    setBlushBoost(0);
    setActiveCuteInteraction(null);
    setExplodeTarget(0);
    setCadToolbar(DEFAULT_CAD_TOOLBAR);
    setChargingMode('none');
    setPowerFault('none');
    setEmotion('happy');
    setGesture(DEFAULT_IDLE_GESTURE);
    setHeadAction('idle');
    setTailAction('neutral_idle');
    setActivePlan(null);
    jumpCamera('hero');
    momoSoundEngine.play('boop');
  }, [jumpCamera]);

  return (
    <RobotControlDashboard
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        if (tab === 'assembly' && explodeTarget === 0) {
          setCadToolbar((prev) => ({ ...prev, transparentShell: true }));
        } else if (tab === 'iot') {
          setCadToolbar((prev) => ({ ...prev, showIotNetwork: true }));
        }
      }}
      cameraPreset={cameraPreset}
      onSelectCameraPreset={(preset) => {
        jumpCamera(preset);
        if (preset === 'exploded' && explodeTarget < 0.5) {
          setExplodeTarget(1);
          setCadToolbar((prev) => ({ ...prev, viewMode: 'exploded' }));
          setChargingMode('none');
        } else if (preset === 'pcb') {
          setCadToolbar((prev) => ({ ...prev, transparentShell: true }));
        }
      }}
      cadToolbar={cadToolbar}
      onUpdateCadToolbar={(patch) => setCadToolbar((prev) => ({ ...prev, ...patch }))}
      onSelectCadViewMode={handleSelectCadViewMode}
      personality={personality}
      onSelectPersonality={(p) => {
        setPersonality(p);
        momoSoundEngine.play('bloop');
      }}
      emotion={emotion}
      onSelectEmotion={(e) => {
        if (actionTimerRef.current) {
          window.clearTimeout(actionTimerRef.current);
          actionTimerRef.current = null;
        }
        const defaults = getEmotionPoseDefaults(e);
        setSleepMode(e === 'sleepy');
        setEmotion(e);
        setGesture(defaults.gesture);
        setHeadAction(defaults.headAction);
        setTailAction(defaults.tailAction);
        momoSoundEngine.play('boop');
      }}
      gesture={gesture}
      onSelectGesture={(g) => {
        if (actionTimerRef.current) {
          window.clearTimeout(actionTimerRef.current);
          actionTimerRef.current = null;
        }
        setSleepMode(g === 'hands_fold');
        setGesture(g);
        if (g === 'hands_on_hips' || g === 'neutral_pose') {
          setHeadAction('idle');
          setTailAction('neutral_idle');
        } else if (g === 'surprised_paws_near_cheeks') {
          setEmotion('surprised');
        } else if (g === 'laugh_cover_mouth_other_on_hip') {
          setEmotion('laughing');
        } else if (g === 'proud_hands_on_hips') {
          setEmotion('proud');
        } else if (g === 'confused_palm_up_other_on_hip') {
          setEmotion('confused');
        } else if (g === 'think_chin_other_on_hip' || g === 'thinking_pose') {
          setEmotion('thinking');
        } else if (g === 'comforting_pose') {
          setEmotion('reassuring');
          setTailAction('sad_slow');
        } else if (g === 'warning_caution_other_on_hip') {
          setEmotion('focused');
        } else if (g === 'excited_both_paws_up' || g === 'celebration') {
          setEmotion('excited');
          setTailAction('excited_wave');
        }
        momoSoundEngine.play('bloop');
      }}
      tailAction={tailAction}
      onSelectTailAction={(t) => {
        setSleepMode(t === 'sleep_curl');
        setTailAction(t);
        momoSoundEngine.play('boop');
      }}
      preferences={preferences}
      onUpdatePreferences={(patch) =>
        setPreferences((prev) => {
          const next = { ...prev, ...patch };
          persistPreferencesToDb(next);
          return next;
        })
      }
      onResetPreferences={() => {
        const fresh = createDefaultMomoPreferences();
        setPreferences(fresh);
        persistPreferencesToDb(fresh);
        momoSoundEngine.play('bloop');
      }}
      volume={volume}
      onChangeVolume={setVolume}
      muted={muted}
      onToggleMuted={() => setMuted((m) => !m)}
      onPlaySound={(id: MomoSoundId) => momoSoundEngine.play(id)}
      activeCuteInteraction={activeCuteInteraction}
      onRunCuteInteraction={handleRunCuteInteraction}
      messages={messages}
      isChatLoading={isChatLoading}
      isSpeaking={isSpeaking}
      isListening={isListening}
      voiceSupported={voiceSupported}
      voiceError={voiceError}
      pendingConfirmations={pendingConfirmations}
      reminders={reminders}
      tasks={tasks}
      memoryNotes={memoryNotes}
      settings={settings}
      providerStatus={providerStatus}
      testingConnection={testingConnection}
      onSendMessage={(text) => {
        void handleSendMessage(text);
      }}
      onStopResponse={handleStopResponse}
      onRegenerateLast={handleRegenerateLast}
      onClearChatHistory={() => {
        void handleClearChatHistory();
      }}
      onClearAllMemory={() => {
        void handleClearAllMemory();
      }}
      onToggleVoiceInput={handleToggleVoiceInput}
      onRateMessage={handleRateMessage}
      onConfirmTool={(conf) => {
        void handleConfirmTool(conf);
      }}
      onCancelTool={handleCancelTool}
      onCreateReminder={(title, dueAt) => {
        void handleCreateReminder(title, dueAt);
      }}
      onToggleReminder={(id, completed) => {
        void handleToggleReminder(id, completed);
      }}
      onDeleteReminder={(id) => {
        void handleDeleteReminder(id);
      }}
      onCreateTask={(title, priority) => {
        void handleCreateTask(title, priority);
      }}
      onToggleTask={(id, completed) => {
        void handleToggleTask(id, completed);
      }}
      onDeleteTask={(id) => {
        void handleDeleteTask(id);
      }}
      onAddMemoryNote={(key, value) => {
        void handleAddMemoryNote(key, value);
      }}
      onDeleteMemoryNote={(id) => {
        void handleDeleteMemoryNote(id);
      }}
      onUpdateSettings={handleUpdateSettings}
      onTestConnection={(provider) => {
        void handleTestConnection(provider);
      }}
      activePlan={activePlan}
      explodeTarget={explodeTarget}
      onChangeExplodeTarget={handleChangeExplodeTarget}
      showHardwareLabels={showHardwareLabels}
      onToggleHardwareLabels={() => setShowHardwareLabels((v) => !v)}
      selectedHardwareId={selectedHardwareId}
      onSelectHardware={(id) => {
        setSelectedHardwareId(id);
        setActiveTab('assembly');
      }}
      chargingMode={chargingMode}
      onSelectChargingMode={handleSelectChargingMode}
      powerFault={powerFault}
      onSelectPowerFault={(fault) => {
        setPowerFault(fault);
        if (fault !== 'none') {
          setEmotion('surprised');
          momoSoundEngine.play('funny_reaction');
        }
      }}
      sleepMode={sleepMode}
      onToggleSleepMode={handleToggleSleepMode}
      batteryPercent={batteryPercent}
      onChangeBatteryPercent={setBatteryPercent}
      onResetRobot={handleResetRobot}
      aiSubMode={aiSubMode}
      onSelectAiSubMode={(mode) => {
        if (mode === 'text' && liveVoiceState !== 'disconnected') {
          handleEndLiveVoice();
        }
        setAiSubMode(mode);
      }}
      onQuickSwitchVoiceProvider={(provider) => {
        handleSelectLiveVoiceProvider(provider);
        setAiSubMode('voice');
      }}
      travelMode={travelMode}
      liveVoiceNode={
        <LiveVoicePanel
          voiceStatus={voiceServerStatus}
          connectionState={liveVoiceState}
          config={liveVoiceConfig}
          inputLevel={liveInputLevel}
          outputLevel={liveOutputLevel}
          latencyMetrics={latencyMetrics}
          wakeWordMode={wakeWordMode}
          wakeWordSupported={wakeWordSupported}
          wakeWordNotice={wakeWordNotice}
          error={liveVoiceError}
          transcripts={liveTranscripts}
          liveUserDraft={liveUserDraft}
          liveMomoDraft={liveMomoDraft}
          lastBehaviorLabel={lastVoiceBehaviorLabel}
          saveHistoryEnabled={saveVoiceHistory}
          travelMode={travelMode}
          pendingConfirmations={pendingConfirmations}
          onSwitchToTextChat={() => {
            if (liveVoiceState !== 'disconnected') handleEndLiveVoice();
            setAiSubMode('text');
          }}
          onSelectVoiceProvider={handleSelectLiveVoiceProvider}
          onUpdateConfig={handleUpdateLiveVoiceConfig}
          onSelectResponseLength={handleSelectResponseLength}
          onToggleWakeWordMode={handleToggleWakeWordMode}
          onStartConversation={() => handleStartLiveVoice()}
          onEndConversation={handleEndLiveVoice}
          onReconnect={() => handleStartLiveVoice()}
          onToggleMuteMic={handleToggleLiveMuteMic}
          onStopSpeaking={handleStopLiveSpeaking}
          onSendVoiceTextPrompt={(text) => liveVoiceClientRef.current?.sendTextPrompt(text)}
          onToggleSaveHistory={() => setSaveVoiceHistory((v) => !v)}
          onToggleTravelMode={() => setTravelMode((v) => !v)}
          onClearTranscripts={() => {
            setLiveTranscripts([]);
            setLiveUserDraft('');
            setLiveMomoDraft('');
          }}
          onDeleteSavedHistory={() => {
            setLiveTranscripts([]);
            void handleClearChatHistory();
          }}
          onConfirmTool={(conf) => {
            void handleConfirmTool(conf);
          }}
          onCancelTool={handleCancelTool}
        />
      }
    >
      <MomoRobot3D
        emotion={emotion}
        gesture={gesture}
        headAction={headAction}
        tailAction={tailAction}
        gestureIntensity={effectiveMotion.gestureIntensity}
        animationSpeed={effectiveMotion.animationSpeed}
        poseTransitionMs={preferences.poseTransitionMs ?? DEFAULT_POSE_TRANSITION_MS}
        tailSpeed={effectiveMotion.tailSpeed}
        tailRange={effectiveMotion.tailRange}
        tailIntensity={effectiveMotion.tailIntensity}
        isSpeaking={isSpeaking}
        liveAudioLevelRef={liveAudioLevelRef}
        sleepMode={sleepMode}
        travelMode={travelMode}
        blushBoost={blushBoost}
        explodeTarget={explodeTarget}
        cadToolbar={cadToolbar}
        showHardwareLabels={showHardwareLabels}
        selectedHardwareId={selectedHardwareId}
        chargingMode={chargingMode}
        powerFault={powerFault}
        batteryPercent={batteryPercent}
        cameraPreset={cameraPreset}
        cameraPresetNonce={cameraPresetNonce}
        onHeadPat={handleHeadPat}
        onPatCheek={handlePatCheek}
        onTickleBelly={handleTickleBelly}
        onSelectHardware={(id) => {
          setSelectedHardwareId(id);
          setActiveTab('assembly');
        }}
      />
    </RobotControlDashboard>
  );
}

export default App;

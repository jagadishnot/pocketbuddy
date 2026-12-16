export type MomoEmotion =
  | 'happy'
  | 'excited'
  | 'laughing'
  | 'curious'
  | 'confused'
  | 'thinking'
  | 'sleepy'
  | 'sad'
  | 'angry'
  | 'shy'
  | 'surprised'
  | 'love'
  | 'listening'
  | 'talking'
  | 'sarcastic'
  | 'reassuring'
  | 'proud'
  | 'bored'
  | 'playful'
  | 'focused'
  | 'scared'
  | 'relaxed'
  | 'celebrating'
  | 'crying'
  | 'mischievous';

export type MomoPersonality =
  | 'cheerful'
  | 'calm'
  | 'funny'
  | 'study_buddy'
  | 'personalized';

export type MomoGesture =
  | 'standing_idle'
  | 'sitting_idle'
  | 'walking'
  | 'happy_bounce'
  | 'happy_foot_wiggle'
  | 'excited_jump'
  | 'hands_on_hips'
  | 'wave_one_hand_other_on_hip'
  | 'excited_both_paws_up'
  | 'laugh_cover_mouth_other_on_hip'
  | 'think_chin_other_on_hip'
  | 'explain_open_palm_other_on_hip'
  | 'confused_palm_up_other_on_hip'
  | 'proud_hands_on_hips'
  | 'surprised_paws_near_cheeks'
  | 'greeting_wave_other_on_hip'
  | 'goodbye_slow_wave_other_on_hip'
  | 'warning_caution_other_on_hip'
  | 'wave'
  | 'thumbs_up'
  | 'pointing'
  | 'open_palm'
  | 'celebration'
  | 'gentle_greeting'
  | 'simulated_handshake'
  | 'thinking_pose'
  | 'comforting_pose'
  | 'dance'
  | 'hands_fold'
  | 'hug'
  | 'peekaboo'
  | 'heart_gesture'
  | 'clapping'
  | 'petting'
  | 'holding_object'
  | 'shy_pose'
  | 'baby_bounce'
  | 'tickle_laugh'
  | 'neutral_pose';

export type MomoCuteInteractionId =
  | 'pet_head'
  | 'pat_cheek'
  | 'tickling'
  | 'hug'
  | 'peekaboo'
  | 'baby_monkey'
  | 'funny'
  | 'comfort'
  | 'sleep'
  | 'dance'
  | 'happy'
  | 'laugh'
  | 'shy'
  | 'curious'
  | 'thinking'
  | 'celebration'
  | 'greeting'
  | 'listening';

export type MomoTailAction =
  | 'happy_wag'
  | 'curious_curl'
  | 'thinking_curl'
  | 'excited_wave'
  | 'sleep_curl'
  | 'sad_slow'
  | 'playful_rotation'
  | 'neutral_idle'
  | 'greeting_wave';

export type MomoHeadAction =
  | 'idle'
  | 'excited_nod'
  | 'gentle_nod'
  | 'curious_tilt'
  | 'laugh_bounce'
  | 'thinking_look'
  | 'sleep_droop'
  | 'dance_groove'
  | 'reassuring_tilt';

export type MomoSoundId =
  | 'boop'
  | 'bloop'
  | 'happy_chirp'
  | 'laughing'
  | 'thinking'
  | 'excited'
  | 'greeting'
  | 'sleep'
  | 'celebration'
  | 'funny_reaction';

export interface MomoResponsePlan {
  id: string;
  text: string;
  assistant_text?: string;
  emotion: MomoEmotion;
  face_expression: MomoEmotion;
  sound_effect: MomoSoundId;
  gesture: MomoGesture;
  hand_pose?: MomoGesture;
  head_action: MomoHeadAction;
  tail_action: MomoTailAction;
  mouth_animation?: 'talking' | 'smile' | 'idle';
  duration_ms: number;
  personality_used: MomoPersonality;
  provider?: string;
  model?: string;
  safety_note?: string;
}

export interface MomoFeedbackEntry {
  id: string;
  timestamp: number;
  prompt: string;
  planSummary: string;
  emotion: MomoEmotion;
  gesture: MomoGesture;
  tailAction: MomoTailAction;
  personality: MomoPersonality;
  liked: boolean;
}

export interface MomoUserPreferences {
  preferredPersonality: Exclude<MomoPersonality, 'personalized'>;
  gestureIntensity: number; // 0.35 .. 1.5
  animationSpeed: number; // 0.5 .. 1.8
  poseTransitionMs?: number; // 300 .. 700 ms smooth pose blend duration
  tailSpeed: number; // 0.4 .. 1.8
  tailRange: number; // 0.4 .. 1.5
  tailIntensity: number; // 0.4 .. 1.5
  expressionWarmth: number; // 0 .. 1
  reactionFrequency: number; // 0.4 .. 1.4
  likesCount: number;
  dislikesCount: number;
  gestureWeights: Partial<Record<MomoGesture, number>>;
  tailWeights: Partial<Record<MomoTailAction, number>>;
  expressionWeights?: Partial<Record<MomoEmotion, number>>;
  history: MomoFeedbackEntry[];
  isSimulatedAdaptation: true;
}

export interface MomoHandJoints {
  thumbCurl: number;
  thumbOppose?: number;
  indexCurl: number;
  middleCurl: number;
  ringCurl?: number;
  pinkyCurl?: number;
  spread: number;
}

export interface MomoArmJoints {
  shoulderPitch: number;
  shoulderYaw?: number;
  shoulderRoll: number;
  elbowFlex: number;
  elbowRoll?: number;
  wristRoll: number;
  wristPitch?: number;
  wristTilt?: number;
  hand: MomoHandJoints;
}

export interface MomoLegJoints {
  hipPitch: number;
  hipRoll: number;
  kneeFlex: number;
  anklePitch: number;
  ankleRoll?: number;
  footYaw?: number;
}

export interface MomoTailSegmentPose {
  pitch: number;
  yaw: number;
  roll: number;
}

export interface MomoAnimationState {
  headYaw: number;
  headPitch: number;
  headRoll: number;
  leftArm: MomoArmJoints;
  rightArm: MomoArmJoints;
  leftLeg: MomoLegJoints;
  rightLeg: MomoLegJoints;
  postureMode: 'standing' | 'sitting';
  tailSegments: MomoTailSegmentPose[];
  bodyBobY: number;
  bodyLeanX: number;
  bodyPitchX?: number;
  chestLift?: number;
  breathScale?: number;
  hairBounceY?: number;
  hairTiltZ?: number;
  hairPitchX?: number;
  earWiggle: number;
  blinkFactor: number;
  mouthOpen: number;
  pupilOffsetX: number;
  pupilOffsetY: number;
  blushBoost: number;
  activeEmotion: MomoEmotion;
  activeGesture: MomoGesture;
  isSpeaking: boolean;
  sleepMode: boolean;
  chargingMode: MomoChargingMode;
  batteryPercent: number;
}

export type MomoHardwareComponentId =
  | 'hw-outer-shell'
  | 'hw-oled-display'
  | 'hw-head-chassis'
  | 'hw-camera'
  | 'hw-mic-array'
  | 'hw-head-servo'
  | 'hw-rpi-zero2w'
  | 'hw-esp32-s3'
  | 'hw-main-pcb'
  | 'hw-arm-servos'
  | 'hw-hand-actuators'
  | 'hw-leg-actuators'
  | 'hw-speaker'
  | 'hw-battery-pack'
  | 'hw-bms-circuit'
  | 'hw-power-pcb'
  | 'hw-usbc-port'
  | 'hw-rx-coil'
  | 'hw-sensors'
  | 'hw-internal-frame'
  | 'hw-charging-dock'
  | 'hw-thermal-cooling';

export interface MomoHardwareComponent {
  id: MomoHardwareComponentId;
  layerNumber: number;
  name: string;
  shortName: string;
  category: 'compute' | 'display_io' | 'actuators' | 'power' | 'structure' | 'thermal';
  purpose: string;
  dimensions: string;
  connections: string;
  voltageSpec: string;
  currentSpec: string;
  powerConsumption: string;
  powerRequirement: string;
  massGrams: number;
  validationStatus: 'Conceptual (Not Validated)' | 'Reference Spec (Not Validated)';
  basePosition: [number, number, number];
  explodeOffset: [number, number, number];
  calloutSide: 'left' | 'right';
}

export type MomoChargingMode = 'none' | 'wired' | 'wireless';
export type MomoPowerFault = 'none' | 'overtemp' | 'overcurrent' | 'misaligned_coil';

export type MomoCameraPreset =
  | 'hero'
  | 'front'
  | 'face'
  | 'hands'
  | 'legs'
  | 'side'
  | 'rear'
  | 'top'
  | 'pcb'
  | 'exploded'
  | 'dock';

export type MomoDashboardTab =
  | 'prototype'
  | 'assembly'
  | 'power'
  | 'iot'
  | 'specs'
  | 'ai'
  | 'personalization'
  | 'settings';

export type MomoCadViewMode = 'assembled' | 'exploded' | 'external' | 'internal' | 'cutaway';

export interface MomoCadToolbarState {
  viewMode: MomoCadViewMode;
  transparentShell: boolean;
  xrayShell: boolean;
  isolateSelected: boolean;
  showWiring: boolean;
  showPowerSystem: boolean;
  showSensors: boolean;
  showIotNetwork: boolean;
  animationEnabled: boolean;
}

export type AIProviderChoice = 'auto' | 'gemini' | 'openai';

export interface MomoToolEvent {
  toolName: string;
  status: 'executed' | 'confirmation_required' | 'rejected';
  summary: string;
}

export interface MomoPendingConfirmation {
  id: string;
  toolName: string;
  args: Record<string, unknown>;
  summary: string;
  riskLevel: 'low' | 'medium';
}

export interface MomoChatMessage {
  id: string;
  sender: 'user' | 'momo';
  text: string;
  timestamp: number;
  provider?: string;
  model?: string;
  plan?: MomoResponsePlan;
  feedback?: 'liked' | 'disliked';
  toolEvents?: MomoToolEvent[];
  isError?: boolean;
  setupInstructions?: string;
}

export interface MomoReminder {
  id: string;
  title: string;
  dueAt: string;
  notes: string;
  completed: boolean;
  createdAt: number;
}

export interface MomoTask {
  id: string;
  title: string;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  createdAt: number;
  completedAt: number | null;
}

export interface MomoMemoryNote {
  id: string;
  key: string;
  value: string;
  updatedAt: number;
}

export interface MomoAssistantSettings {
  provider: AIProviderChoice;
  geminiModel: string;
  openaiModel: string;
  temperature: number;
  responseStyle: 'cute_companion' | 'concise_engineer' | 'study_coach';
  cadHeightMm: number;
  cadWidthMm: number;
  cadDepthMm: number;
  cadTargetWeightG: number;
}

export interface MomoProviderStatus {
  statusLoaded?: boolean;
  geminiConfigured: boolean;
  openaiConfigured: boolean;
  recommendedProvider: 'gemini' | 'openai' | null;
  availableGeminiModels: { id: string; label: string }[];
  availableOpenAIModels: { id: string; label: string }[];
  verifiedProvider?: 'gemini' | 'openai' | null;
  verifiedModel?: string | null;
  lastTestLatencyMs?: number | null;
  lastTestError?: string | null;
}

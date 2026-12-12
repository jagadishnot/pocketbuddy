export type ComponentCategory =
  | 'enclosure'
  | 'head-display'
  | 'actuators'
  | 'compute'
  | 'audio'
  | 'sensors'
  | 'power'
  | 'structure';

export type ValidationStatus = 'Reference Spec' | 'Estimated' | 'To be validated';

export type SubsystemTag = 'external' | 'internal' | 'power' | 'sensors' | 'wiring' | 'iot';

export type ViewMode = 'external' | 'internal' | 'transparent' | 'cutaway';

export type FaceExpression =
  | 'neutral'
  | 'happy'
  | 'cute'
  | 'laughing'
  | 'sleepy'
  | 'sad'
  | 'angry'
  | 'confused'
  | 'surprised'
  | 'excited'
  | 'shy'
  | 'thinking'
  | 'listening'
  | 'talking'
  | 'sarcastic'
  | 'love'
  | 'greeting'
  | 'crying-laughing'
  | 'error'
  | 'low-battery'
  | 'celebration'
  | 'funny';

export type ArmGesture =
  | 'idle'
  | 'greeting'
  | 'goodbye'
  | 'happy'
  | 'laughing'
  | 'thumbs-up'
  | 'thinking'
  | 'confused'
  | 'sad'
  | 'celebrate'
  | 'listening'
  | 'dance'
  | 'handshake'
  | 'supportive'
  | 'reminder-point'
  | 'wave-left'
  | 'wave-right'
  | 'pointing'
  | 'open-palm'
  | 'rps-rock'
  | 'rps-paper'
  | 'rps-scissors'
  | 'funny-dance';

export type HeadAction =
  | 'idle'
  | 'nod'
  | 'happy_nod'
  | 'tilt'
  | 'slow_tilt'
  | 'turn'
  | 'thinking_up'
  | 'dance_bob'
  | 'shy_down'
  | 'bow';

export type RobotEmotion =
  | 'neutral'
  | 'happy'
  | 'cute'
  | 'playful'
  | 'excited'
  | 'supportive'
  | 'confident'
  | 'helpful'
  | 'thinking'
  | 'confused'
  | 'sad'
  | 'sleepy'
  | 'angry'
  | 'surprised'
  | 'shy'
  | 'love'
  | 'sarcastic'
  | 'listening'
  | 'reminder'
  | 'error';

export type SoundEffectId =
  | 'startup'
  | 'greeting'
  | 'happy'
  | 'laughing'
  | 'sad'
  | 'confused'
  | 'thinking'
  | 'sleepy'
  | 'surprise'
  | 'celebration'
  | 'error'
  | 'low-battery'
  | 'button'
  | 'hand-movement'
  | 'funny'
  | 'confirmation'
  | 'goodbye'
  | 'listening'
  | 'reminder'
  | 'urgent-reminder'
  | 'dance'
  | 'charging-wired'
  | 'charging-dock'
  | 'charging-complete';

export type VoiceStyle = 'cute' | 'funny' | 'calm' | 'professional' | 'robotic';

export type IdleMode = 'cute' | 'funny' | 'calm' | 'sleep' | 'professional';

export type ActionPriority = 'idle' | 'normal' | 'high' | 'urgent';

export type ChargingViewMode =
  | 'none'
  | 'wired'
  | 'wireless'
  | 'battery-view'
  | 'dock-view'
  | 'power-flow'
  | 'exploded-charging';

export type ChargingState =
  | 'disconnected'
  | 'connected'
  | 'charging'
  | 'fully-charged'
  | 'low-battery'
  | 'error';

export type DockConnectionState =
  | 'undocked'
  | 'approaching'
  | 'aligned-docked'
  | 'fault';

export type ChargingComponentId =
  | 'chg-robot-shell'
  | 'chg-battery-cover'
  | 'chg-battery-pack'
  | 'chg-bms-protection'
  | 'chg-wired-pcb'
  | 'chg-usbc-port'
  | 'chg-usbc-cable'
  | 'chg-rx-coil'
  | 'chg-rx-ferrite'
  | 'chg-rx-pcb'
  | 'chg-pdb'
  | 'chg-dock-shell'
  | 'chg-dock-tx-coil'
  | 'chg-dock-ferrite'
  | 'chg-dock-tx-pcb'
  | 'chg-dock-usbc'
  | 'chg-dock-cable'
  | 'chg-dock-alignment';

export interface ChargingComponentSpec {
  id: ChargingComponentId;
  layerNumber: number;
  name: string;
  shortName: string;
  subsystem: 'wired' | 'wireless' | 'battery' | 'dock';
  purpose: string;
  dimensions: string;
  electricalSpec: string;
  mountingPosition: string;
  safetyNote: string;
  validationStatus: 'Conceptual — Electrical Validation Required' | 'Reference Spec';
  explodeVector: [number, number, number];
  calloutAnchor: [number, number, number];
}

export interface AIActionCommand {
  id?: string;
  action_name: string;
  response_text: string;
  emotion: RobotEmotion;
  face_expression: FaceExpression;
  sound_effect: SoundEffectId;
  gesture: ArmGesture;
  head_action: HeadAction;
  mouth_animation: 'talking' | 'smile' | 'none';
  duration_ms: number;
  priority: ActionPriority;
  voice_style_override?: VoiceStyle;
  reminder_icon?: 'none' | 'bell' | 'urgent';
  safety_note?: string;
  follow_up?: Omit<AIActionCommand, 'follow_up'>;
}

export interface ReminderItem {
  id: string;
  title: string;
  dueLabel: string;
  urgent: boolean;
  completed: boolean;
}

export type CameraPreset =
  | 'default'
  | 'front'
  | 'rear'
  | 'side'
  | 'top'
  | 'internal-closeup'
  | 'dock-closeup'
  | 'charging-exploded';

export type ComponentId =
  | 'front-shell'
  | 'display-module'
  | 'head-chassis'
  | 'camera-mic-module'
  | 'head-servo-assembly'
  | 'robotic-arms'
  | 'hand-assemblies'
  | 'main-controller-pcb'
  | 'esp32-s3-board'
  | 'raspberry-pi-board'
  | 'audio-system'
  | 'sensor-suite'
  | 'battery-bms-pack'
  | 'power-distribution-board'
  | 'internal-chassis'
  | 'rear-cover';

export interface RobotComponentSpec {
  id: ComponentId;
  layerNumber: number;
  name: string;
  shortName: string;
  category: ComponentCategory;
  purpose: string;
  dimensions: string;
  massGrams: number;
  mountingPosition: string;
  powerRequirement: string;
  protocol: string;
  connections: string[];
  validationStatus: ValidationStatus;
  explodeVector: [number, number, number];
  calloutAnchor: [number, number, number];
  subsystemTags: SubsystemTag[];
  subParts: string[];
}

export interface WireSpec {
  id: string;
  label: string;
  colorHex: string;
  colorName: 'Red' | 'Black' | 'Yellow' | 'Blue' | 'Green';
  category: 'power' | 'ground' | 'signal' | 'comm' | 'sensor';
  from: string;
  to: string;
  points: [number, number, number][];
  radius?: number;
}

export interface IoTNodeSpec {
  id: string;
  label: string;
  role: string;
  protocol: string;
  position3D: [number, number, number];
  accentColor: string;
  description: string;
  diagramX: number;
  diagramY: number;
}

export interface IoTLinkSpec {
  id: string;
  from: string;
  to: string;
  protocol: string;
  dataType: string;
  bidirectional: boolean;
}

export interface HandPose {
  thumbCurl: number;
  indexCurl: number;
  middleCurl: number;
  ringCurl: number;
}

export interface ArmPose {
  shoulderPitch: number;
  shoulderRoll: number;
  elbowFlex: number;
  wristRoll: number;
  hand: HandPose;
}

export interface ChargingDisplayOverlay {
  mode: 'none' | 'wired' | 'wireless' | 'full' | 'low' | 'error';
  percentage: number;
}

export interface RobotKinematicPose {
  headYaw: number;
  headPitch: number;
  headRoll: number;
  leftArm: ArmPose;
  rightArm: ArmPose;
  blinkFactor: number;
  mouthOpen: number;
  pupilOffsetX: number;
  pupilOffsetY: number;
  activeExpression: FaceExpression;
  bodyBobY: number;
  isSpeaking?: boolean;
  reminderIcon?: 'none' | 'bell' | 'urgent';
  chargingOverlay?: ChargingDisplayOverlay;
}

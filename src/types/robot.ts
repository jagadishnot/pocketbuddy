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
  | 'sad'
  | 'sleepy'
  | 'angry'
  | 'confused'
  | 'laughing'
  | 'talking'
  | 'funny';

export type ArmGesture =
  | 'idle'
  | 'wave-left'
  | 'wave-right'
  | 'celebrate'
  | 'thumbs-up'
  | 'pointing'
  | 'open-palm'
  | 'rps-rock'
  | 'rps-paper'
  | 'rps-scissors'
  | 'greeting'
  | 'funny-dance';

export type CameraPreset = 'default' | 'front' | 'rear' | 'side' | 'top' | 'internal-closeup';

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
}

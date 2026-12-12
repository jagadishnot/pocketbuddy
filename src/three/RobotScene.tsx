import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  getCameraPreset,
  resolveComponentRenderStyle,
} from '../engine/explodedLayout';
import { shouldShowChargingDock } from '../engine/ChargingSystemEngine';
import { dampRobotPose, evaluateSynchronizedPose } from '../engine/GestureController';
import type {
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
  RobotKinematicPose,
  ViewMode,
} from '../types/robot';
import { BatteryPack } from './components/BatteryPack';
import { ChargingDock } from './components/ChargingDock';
import { ChargingExplodedOverlay } from './components/ChargingExplodedOverlay';
import { ESP32Module } from './components/ESP32Module';
import { ExplodedViewController } from './components/ExplodedViewController';
import { IoTVisualization } from './components/IoTVisualization';
import { MainController } from './components/MainController';
import { PowerDistributionBoard } from './components/PowerDistributionBoard';
import { PowerFlowVisualization } from './components/PowerFlowVisualization';
import { RaspberryPiModule } from './components/RaspberryPiModule';
import { RobotArms } from './components/RobotArms';
import { RobotBody } from './components/RobotBody';
import { RobotHead } from './components/RobotHead';
import { Sensors } from './components/Sensors';
import { SpeakerModule } from './components/SpeakerModule';
import { WiredChargingSystem } from './components/WiredChargingSystem';
import { WirelessReceiverModule } from './components/WirelessReceiverModule';
import { WiringSystem } from './components/WiringSystem';
import { detectSoftwareGl } from './geometryUtils';
import { createContactShadowTexture } from './proceduralTextures';

export interface RobotSceneProps {
  viewMode: ViewMode;
  explodeTarget: number;
  selectedId: ComponentId | null;
  isolated: boolean;
  showWiring: boolean;
  showPowerFocus: boolean;
  showSensorFocus: boolean;
  showIoTNetwork: boolean;
  showAnnotations: boolean;
  expression: FaceExpression;
  gesture: ArmGesture;
  headMotion: HeadAction;
  funnyMode: boolean;
  isSpeaking: boolean;
  reminderIcon: 'none' | 'bell' | 'urgent';
  idleMode: IdleMode;
  autonomousMovements: boolean;
  isPlaying: boolean;
  timelineScrubTime: number | null;
  cameraPreset: CameraPreset;
  cameraResetNonce: number;
  // Turn 3 Dual Charging & Dock Engineering Props
  chargingMode: ChargingViewMode;
  chargingState: ChargingState;
  dockState: DockConnectionState;
  powerFlowType: 'wired' | 'wireless';
  showDockInScene: boolean;
  chargingOverlay: ChargingDisplayOverlay;
  armMovementLocked: boolean;
  selectedChargingId: ChargingComponentId | null;
  onSelectChargingComponent: (id: ChargingComponentId) => void;
  onSelectComponent: (id: ComponentId | null) => void;
  onOpenIoTDiagram: () => void;
}

/**
 * Generates zero-dependency procedural RoomEnvironment studio reflections on every device
 * and configures local clipping planes for CAD cutaway mode.
 */
const StudioEnvironmentAndSetup: React.FC<{ isSoftwareGl: boolean }> = ({
  isSoftwareGl,
}) => {
  const { gl, scene } = useThree();

  useEffect(() => {
    gl.localClippingEnabled = true;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.08;
    gl.outputColorSpace = THREE.SRGBColorSpace;

    const pmrem = new THREE.PMREMGenerator(gl);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    return () => {
      envTarget.dispose();
      scene.environment = null;
    };
  }, [gl, scene, isSoftwareGl]);

  return null;
};

/**
 * Paces software WebGL (SwiftShader/llvmpipe) cleanly using gl.fenceSync + 80ms rest
 * so headless browsers and CPU renderers never freeze or starve DOM interactions.
 */
const SoftwareGlFramePacer: React.FC<{
  enabled: boolean;
  activeLoop: boolean;
  triggerKey: string;
}> = ({ enabled, activeLoop, triggerKey }) => {
  const { gl, invalidate } = useThree();

  useEffect(() => {
    if (!enabled) return;
    invalidate();
  }, [enabled, triggerKey, invalidate]);

  useEffect(() => {
    if (!enabled || !activeLoop) return;
    let cancelled = false;
    let timerId = 0;

    const scheduleAfterDraw = () => {
      if (cancelled) return;
      const ctx = gl.getContext() as WebGL2RenderingContext;
      const sync = ctx.fenceSync ? ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      ctx.flush();

      const poll = () => {
        if (cancelled) {
          if (sync && ctx.deleteSync) ctx.deleteSync(sync);
          return;
        }
        const status =
          sync && ctx.getSyncParameter
            ? ctx.getSyncParameter(sync, ctx.SYNC_STATUS)
            : ctx.SIGNALED;
        if (status === ctx.UNSIGNALED) {
          timerId = window.setTimeout(poll, 8);
        } else {
          if (sync && ctx.deleteSync) ctx.deleteSync(sync);
          timerId = window.setTimeout(() => {
            if (!cancelled) {
              invalidate();
              scheduleAfterDraw();
            }
          }, 95);
        }
      };

      timerId = window.setTimeout(poll, 8);
    };

    invalidate();
    scheduleAfterDraw();

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [enabled, activeLoop, gl, invalidate]);

  return null;
};

/**
 * Studio Ground Plinth, Precision Metric CAD Grid, and Soft Radial Contact Shadow Disc.
 */
const StudioWorkbenchFloor: React.FC = () => {
  const shadowTex = useMemo(() => createContactShadowTexture(), []);

  useEffect(() => {
    return () => {
      shadowTex.dispose();
    };
  }, [shadowTex]);

  return (
    <group position={[0, 0, 0]}>
      {/* Grounded radial contact shadow directly beneath PocketBuddy AI */}
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <circleGeometry args={[0.92, 40]} />
        <meshBasicMaterial
          map={shadowTex}
          transparent
          opacity={0.78}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle CAD measurement grid (1 cell = 25 mm) */}
      <gridHelper
        args={[8, 32, '#1e3a5f', '#131d2e']}
        position={[0, 0.001, 0]}
      />

      {/* Matte obsidian workbench floor receiving soft shadows */}
      <mesh position={[0, -0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color="#0b0f17" roughness={0.88} metalness={0.08} />
      </mesh>
    </group>
  );
};

/**
 * Inner Three.js Scene Orchestrator managing smooth damped explosion, kinematics,
 * and OrbitControls with non-fighting camera presets.
 */
const RobotAssemblyStage: React.FC<RobotSceneProps & { isSoftwareGl: boolean }> = (props) => {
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
    expression,
    gesture,
    headMotion,
    funnyMode,
    isSpeaking,
    reminderIcon,
    idleMode,
    autonomousMovements,
    isPlaying,
    timelineScrubTime,
    cameraPreset,
    cameraResetNonce,
    chargingMode,
    chargingState,
    dockState,
    powerFlowType,
    showDockInScene,
    chargingOverlay,
    armMovementLocked,
    selectedChargingId,
    onSelectChargingComponent,
    onSelectComponent,
    onOpenIoTDiagram,
    isSoftwareGl,
  } = props;

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const rootBobRef = useRef<THREE.Group>(null);
  const explodeCurrentRef = useRef(explodeTarget);
  const chargingExplodeRef = useRef(chargingMode === 'exploded-charging' ? 1 : 0);
  const robotPosXRef = useRef(0);
  const robotPosYRef = useRef(0);
  const robotTiltXRef = useRef(0);
  const elapsedRef = useRef(0);
  const transitionActiveRef = useRef(false);
  const desiredCamPosRef = useRef(new THREE.Vector3(1.88, 1.28, 2.82));
  const desiredCamTargetRef = useRef(new THREE.Vector3(0, 0.74, 0));

  const poseRef = useRef<RobotKinematicPose>(
    evaluateSynchronizedPose({
      time: 0,
      expression,
      gesture,
      headAction: headMotion,
      funnyMode,
      isExploded: explodeTarget > 0.1 || chargingMode === 'exploded-charging',
      isSpeaking,
      reminderIcon,
      chargingOverlay,
      armMovementLocked,
      idleMode,
      autonomousMovements,
    })
  );

  // Trigger smooth camera preset glide whenever preset, Reset Camera, Explode, Charging Mode, or IoT changes
  useEffect(() => {
    const cam = getCameraPreset(cameraPreset, explodeTarget > 0.4, showIoTNetwork);
    desiredCamPosRef.current.set(...cam.position);
    desiredCamTargetRef.current.set(...cam.target);
    transitionActiveRef.current = true;
  }, [cameraPreset, cameraResetNonce, explodeTarget, showIoTNetwork]);

  const { camera } = useThree();

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.08);

    // Advance procedural animation clock or apply manual scrubber timestamp
    if (timelineScrubTime !== null) {
      elapsedRef.current = timelineScrubTime;
    } else if (isPlaying) {
      elapsedRef.current += dt;
    }

    // Smoothly damp robot CAD explosion factor and 17-layer Charging Explosion factor
    explodeCurrentRef.current = THREE.MathUtils.damp(
      explodeCurrentRef.current,
      explodeTarget,
      6.5,
      dt
    );
    if (Math.abs(explodeCurrentRef.current - explodeTarget) < 0.002) {
      explodeCurrentRef.current = explodeTarget;
    }

    const chargingExplodeTarget = chargingMode === 'exploded-charging' ? 1 : 0;
    chargingExplodeRef.current = THREE.MathUtils.damp(
      chargingExplodeRef.current,
      chargingExplodeTarget,
      6.5,
      dt
    );
    if (Math.abs(chargingExplodeRef.current - chargingExplodeTarget) < 0.002) {
      chargingExplodeRef.current = chargingExplodeTarget;
    }

    // Smooth wireless docking approach & seating glide
    const isDockedOnCenter =
      dockState === 'aligned-docked' ||
      (chargingMode === 'power-flow' && powerFlowType === 'wireless');
    const targetRobotX =
      chargingMode === 'dock-view'
        ? -2.15
        : dockState === 'approaching'
          ? -0.45
          : 0;
    const targetRobotY =
      chargingMode === 'exploded-charging'
        ? 1.05
        : isDockedOnCenter
          ? 0.128
          : dockState === 'approaching'
            ? 0.05
            : 0;
    const targetTiltX =
      dockState === 'aligned-docked' && chargingMode !== 'exploded-charging' ? -0.055 : 0;

    robotPosXRef.current = THREE.MathUtils.damp(robotPosXRef.current, targetRobotX, 5.5, dt);
    robotPosYRef.current = THREE.MathUtils.damp(robotPosYRef.current, targetRobotY, 5.5, dt);
    robotTiltXRef.current = THREE.MathUtils.damp(robotTiltXRef.current, targetTiltX, 5.5, dt);

    // Evaluate target kinematic pose for head, bilateral arms, hands, gaze, and face
    const targetPose = evaluateSynchronizedPose({
      time: elapsedRef.current,
      expression,
      gesture,
      headAction: headMotion,
      funnyMode,
      isExploded: explodeCurrentRef.current > 0.08 || chargingExplodeRef.current > 0.08,
      isSpeaking,
      reminderIcon,
      chargingOverlay,
      armMovementLocked,
      idleMode,
      autonomousMovements,
    });

    // Smoothly damp transitions between actions & idle (instant on manual timeline scrub)
    poseRef.current =
      timelineScrubTime !== null || isSoftwareGl
        ? targetPose
        : dampRobotPose(poseRef.current, targetPose, dt, 9.0);

    if (rootBobRef.current) {
      rootBobRef.current.position.set(
        robotPosXRef.current,
        robotPosYRef.current + poseRef.current.bodyBobY,
        0
      );
      rootBobRef.current.rotation.x = robotTiltXRef.current;
    }

    // Smoothly interpolate camera presets; automatically stops upon arrival or user drag
    if (transitionActiveRef.current && controlsRef.current) {
      const alpha = 1 - Math.exp(-6.5 * dt);
      camera.position.lerp(desiredCamPosRef.current, alpha);
      controlsRef.current.target.lerp(desiredCamTargetRef.current, alpha);
      controlsRef.current.update();
      if (
        camera.position.distanceTo(desiredCamPosRef.current) < 0.015 &&
        controlsRef.current.target.distanceTo(desiredCamTargetRef.current) < 0.015
      ) {
        camera.position.copy(desiredCamPosRef.current);
        controlsRef.current.target.copy(desiredCamTargetRef.current);
        controlsRef.current.update();
        transitionActiveRef.current = false;
      }
    }
  });

  const getStyle = useCallback(
    (id: ComponentId) => {
      // In Battery View, Power Flow, or Exploded Charging View, auto-make outer shells translucent so internal charging hardware shines clearly
      const effectiveViewMode: ViewMode =
        chargingMode === 'battery-view' ||
        chargingMode === 'power-flow' ||
        chargingMode === 'exploded-charging'
          ? 'transparent'
          : viewMode;
      return resolveComponentRenderStyle({
        id,
        viewMode: effectiveViewMode,
        selectedId,
        isolated,
        showPowerFocus:
          showPowerFocus ||
          chargingMode === 'battery-view' ||
          chargingMode === 'power-flow',
        showSensorFocus,
      });
    },
    [viewMode, selectedId, isolated, showPowerFocus, showSensorFocus, chargingMode]
  );

  const dockVisible = shouldShowChargingDock(chargingMode, showDockInScene);
  const isDockCentered =
    chargingMode === 'wireless' ||
    chargingMode === 'dock-view' ||
    chargingMode === 'exploded-charging' ||
    (chargingMode === 'power-flow' && powerFlowType === 'wireless');
  const dockPositionX = isDockCentered ? 0 : 1.48;

  const isWirelessTransferActive =
    (chargingMode === 'wireless' &&
      dockState === 'aligned-docked' &&
      chargingState === 'charging') ||
    (chargingMode === 'power-flow' && powerFlowType === 'wireless');

  const showPowerFlow3D =
    chargingMode === 'power-flow' ||
    (chargingMode === 'wired' && chargingState === 'charging') ||
    (chargingMode === 'wireless' &&
      dockState === 'aligned-docked' &&
      chargingState === 'charging');

  const activePowerFlowPath: 'wired' | 'wireless' =
    chargingMode === 'wired'
      ? 'wired'
      : chargingMode === 'wireless'
        ? 'wireless'
        : powerFlowType;

  const showInternalChargingHardware =
    viewMode !== 'external' ||
    showPowerFocus ||
    chargingMode !== 'none' ||
    explodeTarget > 0.05;

  const triggerKey = `${viewMode}-${explodeTarget}-${selectedId}-${isolated}-${showWiring}-${showPowerFocus}-${showSensorFocus}-${showIoTNetwork}-${showAnnotations}-${expression}-${gesture}-${headMotion}-${funnyMode}-${isSpeaking}-${reminderIcon}-${idleMode}-${autonomousMovements}-${chargingMode}-${chargingState}-${dockState}-${powerFlowType}-${showDockInScene}-${selectedChargingId}-${chargingOverlay.percentage}-${timelineScrubTime}-${cameraPreset}-${cameraResetNonce}`;

  return (
    <>
      <color attach="background" args={['#0b0f17']} />
      <fog attach="fog" args={['#0b0f17', 7.5, 19]} />

      <StudioEnvironmentAndSetup isSoftwareGl={isSoftwareGl} />
      <SoftwareGlFramePacer
        enabled={isSoftwareGl}
        activeLoop={isPlaying || showIoTNetwork || Math.abs(explodeCurrentRef.current - explodeTarget) > 0.01}
        triggerKey={triggerKey}
      />

      {/* 3-Point Warm/Cool Studio Lighting Rig */}
      <hemisphereLight args={['#bae6fd', '#1e293b', 0.62]} />
      <directionalLight
        position={[3.4, 5.2, 4.0]}
        intensity={1.55}
        color="#fff7ed"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-camera-left={-2.5}
        shadow-camera-right={2.5}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-1.2}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      {/* Cool studio rim light for crisp silhouette separation */}
      <directionalLight position={[-3.2, 3.0, -3.5]} intensity={0.78} color="#38bdf8" />
      <directionalLight position={[-2.4, 1.4, 2.2]} intensity={0.42} color="#e2e8f0" />

      <StudioWorkbenchFloor />

      {/* Grounded PocketBuddy AI Full 3D Engineering Assembly */}
      <group ref={rootBobRef} name="pocketbuddy-ai-root">
        <RobotHead
          poseRef={poseRef}
          elapsedRef={elapsedRef}
          explodeCurrentRef={explodeCurrentRef}
          getStyle={getStyle}
          onSelect={(id) => onSelectComponent(id)}
        />

        <RobotBody
          explodeCurrentRef={explodeCurrentRef}
          chargingExplodeRef={chargingExplodeRef}
          getStyle={getStyle}
          onSelect={(id) => onSelectComponent(id)}
        />

        <RobotArms
          poseRef={poseRef}
          explodeCurrentRef={explodeCurrentRef}
          getStyle={getStyle}
          onSelect={(id) => onSelectComponent(id)}
        />

        {/* Internal Electronic Subsystems */}
        <MainController
          explodeCurrentRef={explodeCurrentRef}
          style={getStyle('main-controller-pcb')}
          onSelect={() => onSelectComponent('main-controller-pcb')}
        />
        <ESP32Module
          explodeCurrentRef={explodeCurrentRef}
          style={getStyle('esp32-s3-board')}
          onSelect={() => onSelectComponent('esp32-s3-board')}
        />
        <RaspberryPiModule
          explodeCurrentRef={explodeCurrentRef}
          style={getStyle('raspberry-pi-board')}
          onSelect={() => onSelectComponent('raspberry-pi-board')}
        />
        <SpeakerModule
          explodeCurrentRef={explodeCurrentRef}
          style={getStyle('audio-system')}
          onSelect={() => onSelectComponent('audio-system')}
        />
        <Sensors
          explodeCurrentRef={explodeCurrentRef}
          style={getStyle('sensor-suite')}
          onSelect={() => onSelectComponent('sensor-suite')}
        />
        <BatteryPack
          explodeCurrentRef={explodeCurrentRef}
          chargingExplodeRef={chargingExplodeRef}
          style={getStyle('battery-bms-pack')}
          onSelect={() => onSelectComponent('battery-bms-pack')}
        />
        <PowerDistributionBoard
          explodeCurrentRef={explodeCurrentRef}
          chargingExplodeRef={chargingExplodeRef}
          style={getStyle('power-distribution-board')}
          onSelect={() => onSelectComponent('power-distribution-board')}
        />

        {/* Color-Coded 3D Internal Wiring Harness */}
        <WiringSystem
          visible={showWiring || showPowerFocus || showSensorFocus || viewMode === 'internal'}
          highlightPower={showPowerFocus}
          highlightSensors={showSensorFocus}
          explodeFactor={explodeTarget}
        />

        {/* Robot-Side Dual Charging Subsystems (Wired USB-C + Qi Wireless Receiver) */}
        <WiredChargingSystem
          chargingMode={chargingMode}
          chargingState={chargingState}
          chargingExplodeRef={chargingExplodeRef}
          selectedChargingId={selectedChargingId}
          showInternalDetails={showInternalChargingHardware}
          onSelectChargingComponent={onSelectChargingComponent}
        />

        <WirelessReceiverModule
          visible={showInternalChargingHardware}
          chargingExplodeRef={chargingExplodeRef}
          selectedChargingId={selectedChargingId}
          isWirelessCharging={isWirelessTransferActive}
          onSelectChargingComponent={onSelectChargingComponent}
        />

        {/* Numbered 16-Layer Assembly Labels & Leader Lines */}
        <ExplodedViewController
          explodeTarget={explodeTarget}
          selectedId={selectedId}
          isolated={isolated}
          showAnnotations={showAnnotations && chargingMode !== 'exploded-charging'}
          onSelect={(id) => onSelectComponent(id)}
        />

        {/* 3D Spatial IoT System Connectivity Links */}
        <IoTVisualization
          visible={showIoTNetwork}
          elapsedRef={elapsedRef}
          onOpenDiagram={onOpenIoTDiagram}
        />
      </group>

      {/* Separate Premium Futuristic Wireless Charging Dock */}
      <ChargingDock
        visible={dockVisible}
        dockPositionX={dockPositionX}
        chargingState={chargingState}
        isWirelessTransferActive={isWirelessTransferActive}
        transparentShell={
          viewMode === 'transparent' ||
          viewMode === 'internal' ||
          chargingMode === 'dock-view' ||
          chargingMode === 'power-flow' ||
          chargingMode === 'exploded-charging'
        }
        chargingExplodeRef={chargingExplodeRef}
        selectedChargingId={selectedChargingId}
        onSelectChargingComponent={onSelectChargingComponent}
      />

      {/* Dynamic 3D Wired (8-Stage) & Wireless (12-Stage) Power Flow Arrows */}
      <PowerFlowVisualization
        visible={showPowerFlow3D}
        pathType={activePowerFlowPath}
        robotOffsetX={0}
        robotOffsetY={isDockCentered ? 0.128 : 0}
        showStageLabels={chargingMode === 'power-flow'}
      />

      {/* 17-Layer Exploded Charging Assembly Labels & Leader Lines */}
      <ChargingExplodedOverlay
        visible={chargingMode === 'exploded-charging'}
        selectedChargingId={selectedChargingId}
        onSelectChargingComponent={onSelectChargingComponent}
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={[0, 0.74, 0]}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.07}
        minDistance={1.05}
        maxDistance={9.2}
        maxPolarAngle={Math.PI * 0.495}
        onStart={() => {
          transitionActiveRef.current = false;
        }}
      />
    </>
  );
};

export const RobotScene: React.FC<RobotSceneProps> = (props) => {
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const [contextLost, setContextLost] = useState(false);

  return (
    <div
      className="relative w-full h-full bg-[#0b0f17]"
      data-testid="robot-3d-viewport"
    >
      {contextLost ? (
        <div className="w-full h-full flex flex-col items-center justify-center text-center p-6">
          <p className="text-base font-medium text-slate-200">
            WebGL rendering context interrupted
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Click below to reinitialize the PocketBuddy AI 3D viewport.
          </p>
          <button
            type="button"
            onClick={() => setContextLost(false)}
            className="mt-4 px-4 py-2 text-xs font-medium rounded-md bg-sky-500 text-slate-950 hover:bg-sky-400 cursor-pointer"
          >
            Restore 3D Viewport
          </button>
        </div>
      ) : (
        <Canvas
          frameloop={isSoftwareGl ? 'demand' : 'always'}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          shadows={!isSoftwareGl}
          camera={{ position: [1.88, 1.28, 2.82], fov: 36, near: 0.05, far: 45 }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            alpha: false,
          }}
          onPointerMissed={() => props.onSelectComponent(null)}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => setContextLost(false);
            canvas.addEventListener('webglcontextlost', handleLost, false);
            canvas.addEventListener('webglcontextrestored', handleRestored, false);
          }}
        >
          <RobotAssemblyStage {...props} isSoftwareGl={isSoftwareGl} />
        </Canvas>
      )}
    </div>
  );
};

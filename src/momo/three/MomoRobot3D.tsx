import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  blendMomoAnimationState,
  clampPoseTransitionMs,
  dampMomoAnimationState,
  evaluateMomoAnimationState,
} from '../engines/MomoGestureEngine';
import type {
  MomoAnimationState,
  MomoCameraPreset,
  MomoChargingMode,
  MomoEmotion,
  MomoGesture,
  MomoHardwareComponentId,
  MomoHeadAction,
  MomoTailAction,
} from '../types';
import { ChargingDock3D } from './ChargingDock3D';
import { HardwareExplodedView } from './HardwareExplodedView';
import { MomoArms } from './MomoArms';
import { MomoBody } from './MomoBody';
import { MomoHead } from './MomoHead';
import { MomoLegs } from './MomoLegs';
import {
  createMomoContactShadowTexture,
  detectMomoSoftwareGl,
  MOMO_PALETTE,
} from './MomoMaterials';

export interface MomoRobot3DProps {
  emotion: MomoEmotion;
  gesture: MomoGesture;
  headAction: MomoHeadAction;
  tailAction: MomoTailAction;
  gestureIntensity: number;
  animationSpeed: number;
  poseTransitionMs?: number;
  tailSpeed: number;
  tailRange: number;
  tailIntensity: number;
  isSpeaking: boolean;
  liveAudioLevelRef?: React.MutableRefObject<number>;
  sleepMode: boolean;
  travelMode?: boolean;
  blushBoost: number;
  explodeTarget: number;
  cadToolbar: import('../types').MomoCadToolbarState;
  showHardwareLabels: boolean;
  selectedHardwareId: MomoHardwareComponentId | null;
  chargingMode: MomoChargingMode;
  powerFault: import('../types').MomoPowerFault;
  batteryPercent: number;
  cameraPreset: MomoCameraPreset;
  cameraPresetNonce: number;
  onHeadPat: () => void;
  onPatCheek: () => void;
  onTickleBelly: () => void;
  onSelectHardware: (id: MomoHardwareComponentId) => void;
}

const CAMERA_PRESETS: Record<
  MomoCameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [-1.08, 1.14, 3.18], target: [0.04, 0.72, 0.0] },
  front: { pos: [0, 0.86, 3.12], target: [0.0, 0.72, 0] },
  face: { pos: [0.12, 1.18, 1.96], target: [0, 1.11, 0.22] },
  hands: { pos: [0.28, 0.48, 1.38], target: [0, 0.38, 0.12] },
  legs: { pos: [1.05, 0.28, 1.48], target: [0, 0.12, 0.04] },
  side: { pos: [3.28, 0.86, 0.22], target: [0, 0.72, -0.02] },
  rear: { pos: [-0.34, 0.86, -3.28], target: [0, 0.72, -0.08] },
  top: { pos: [0.18, 3.22, 1.08], target: [0, 0.70, -0.04] },
  pcb: { pos: [1.05, 0.68, 1.45], target: [0, 0.46, 0.02] },
  exploded: { pos: [3.05, 1.78, 4.95], target: [0, 0.82, 0] },
  dock: { pos: [-1.26, 1.16, 3.32], target: [0.04, 0.72, -0.02] },
};

const StudioEnvironment: React.FC = () => {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    return () => {
      scene.environment = null;
      envTex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
};

/**
 * Keeps software WebGL (SwiftShader) smooth & responsive without freezing the main thread.
 */
const SoftwareGlFramePacer: React.FC = () => {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    let rafId = 0;
    let timerId = 0;
    let disposed = false;

    const scheduleNext = () => {
      if (disposed) return;
      timerId = window.setTimeout(() => {
        if (disposed) return;
        invalidate();
        const ctx = gl.getContext();
        if (typeof WebGL2RenderingContext !== 'undefined' && ctx instanceof WebGL2RenderingContext) {
          const sync = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0);
          if (sync) {
            ctx.flush();
            const poll = () => {
              if (disposed) {
                ctx.deleteSync(sync);
                return;
              }
              const res = ctx.clientWaitSync(sync, 0, 0);
              if (res === ctx.ALREADY_SIGNALED || res === ctx.CONDITION_SATISFIED) {
                ctx.deleteSync(sync);
                scheduleNext();
              } else if (res === ctx.WAIT_FAILED) {
                ctx.deleteSync(sync);
                scheduleNext();
              } else {
                rafId = requestAnimationFrame(poll);
              }
            };
            rafId = requestAnimationFrame(poll);
            return;
          }
        }
        scheduleNext();
      }, 90);
    };

    invalidate();
    scheduleNext();
    return () => {
      disposed = true;
      window.clearTimeout(timerId);
      cancelAnimationFrame(rafId);
    };
  }, [gl, invalidate]);

  return null;
};

interface CameraRigProps {
  preset: MomoCameraPreset;
  nonce: number;
}

const CameraRig: React.FC<CameraRigProps> = ({ preset, nonce }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const transitioningRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.hero.pos));
  const desiredTargetRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.hero.target));

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset] ?? CAMERA_PRESETS.hero;
    desiredPosRef.current.set(...cfg.pos);
    desiredTargetRef.current.set(...cfg.target);
    transitioningRef.current = true;
  }, [preset, nonce]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (transitioningRef.current) {
      const alpha = 1 - Math.exp(-5.5 * Math.min(delta, 0.08));
      camera.position.lerp(desiredPosRef.current, alpha);
      controls.target.lerp(desiredTargetRef.current, alpha);
      if (
        camera.position.distanceTo(desiredPosRef.current) < 0.015 &&
        controls.target.distanceTo(desiredTargetRef.current) < 0.015
      ) {
        transitioningRef.current = false;
      }
    }
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      minDistance={1.25}
      maxDistance={7.0}
      maxPolarAngle={Math.PI * 0.485}
      onStart={() => {
        transitioningRef.current = false;
      }}
    />
  );
};

interface MomoSceneContentProps extends MomoRobot3DProps {
  isSoftwareGl: boolean;
}

const MomoSceneContent: React.FC<MomoSceneContentProps> = ({
  emotion,
  gesture,
  headAction,
  tailAction,
  gestureIntensity,
  animationSpeed,
  poseTransitionMs = 480,
  tailSpeed,
  tailRange,
  tailIntensity,
  isSpeaking,
  liveAudioLevelRef,
  sleepMode,
  travelMode = false,
  blushBoost,
  explodeTarget,
  cadToolbar,
  showHardwareLabels,
  selectedHardwareId,
  chargingMode,
  powerFault,
  batteryPercent,
  cameraPreset,
  cameraPresetNonce,
  onHeadPat,
  onPatCheek,
  onTickleBelly,
  onSelectHardware,
  isSoftwareGl,
}) => {
  const { invalidate } = useThree();
  const robotRootRef = useRef<THREE.Group>(null);
  const explodeRef = useRef(explodeTarget);
  const elapsedRef = useRef(0);
  const dockLiftRef = useRef(chargingMode === 'wireless' ? 0.088 : 0);

  useEffect(() => {
    invalidate();
  }, [
    invalidate,
    emotion,
    gesture,
    headAction,
    tailAction,
    sleepMode,
    travelMode,
    blushBoost,
    explodeTarget,
    cadToolbar,
    chargingMode,
    powerFault,
    cameraPreset,
    cameraPresetNonce,
  ]);

  const animStateRef = useRef<MomoAnimationState>(
    evaluateMomoAnimationState({
      time: 0,
      emotion,
      gesture,
      headAction,
      tailAction,
      gestureIntensity,
      animationSpeed,
      tailSpeed,
      tailRange,
      tailIntensity,
      isSpeaking,
      sleepMode,
      travelMode,
      isExploded: explodeTarget > 0.25,
      chargingMode,
      batteryPercent,
      blushBoost,
    })
  );

  // Timed cubic pose transition blender (300-700 ms, adjustable, wall-clock accurate)
  const poseKey = `${gesture}|${sleepMode ? 1 : 0}|${travelMode ? 1 : 0}|${explodeTarget > 0.25 ? 1 : 0}`;
  const lastPoseKeyRef = useRef(poseKey);
  const blendFromRef = useRef<MomoAnimationState | null>(null);
  const blendStartMsRef = useRef(0);
  const blendDurationMsRef = useRef(clampPoseTransitionMs(poseTransitionMs));

  const shadowTexture = useMemo(() => createMomoContactShadowTexture(), []);
  useEffect(() => {
    return () => shadowTexture.dispose();
  }, [shadowTexture]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.08);
    if (cadToolbar.animationEnabled && !travelMode) {
      elapsedRef.current += dt;
    }

    const expAlpha = 1 - Math.exp(-6.5 * dt);
    const effectiveExplodeTarget =
      cadToolbar.viewMode === 'cutaway' ? Math.max(explodeTarget, 0.28) : explodeTarget;
    explodeRef.current += (effectiveExplodeTarget - explodeRef.current) * expAlpha;

    const targetLift = chargingMode === 'wireless' && effectiveExplodeTarget < 0.15 ? 0.088 : 0;
    dockLiftRef.current += (targetLift - dockLiftRef.current) * expAlpha;

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const currentKey = `${gesture}|${sleepMode ? 1 : 0}|${travelMode ? 1 : 0}|${effectiveExplodeTarget > 0.25 ? 1 : 0}`;
    if (currentKey !== lastPoseKeyRef.current) {
      lastPoseKeyRef.current = currentKey;
      blendFromRef.current = animStateRef.current;
      blendStartMsRef.current = nowMs;
      blendDurationMsRef.current = clampPoseTransitionMs(poseTransitionMs);
    }

    const targetPose = evaluateMomoAnimationState({
      time: elapsedRef.current,
      emotion,
      gesture,
      headAction,
      tailAction,
      gestureIntensity,
      animationSpeed,
      tailSpeed,
      tailRange,
      tailIntensity,
      isSpeaking,
      liveAudioLevel: liveAudioLevelRef ? liveAudioLevelRef.current : undefined,
      sleepMode,
      travelMode,
      isExploded: effectiveExplodeTarget > 0.25,
      chargingMode,
      batteryPercent,
      blushBoost,
    });

    if (blendFromRef.current) {
      const progress = (nowMs - blendStartMsRef.current) / Math.max(300, blendDurationMsRef.current);
      if (progress >= 1) {
        blendFromRef.current = null;
        animStateRef.current = targetPose;
      } else {
        animStateRef.current = blendMomoAnimationState(blendFromRef.current, targetPose, progress);
      }
    } else {
      animStateRef.current = dampMomoAnimationState(animStateRef.current, targetPose, dt, 10.5);
    }

    if (robotRootRef.current) {
      const st = animStateRef.current;
      robotRootRef.current.position.y = dockLiftRef.current + st.bodyBobY;
      robotRootRef.current.rotation.x = st.bodyPitchX ?? 0;
      robotRootRef.current.rotation.z = st.bodyLeanX;
    }
  });

  const shellTransparent =
    cadToolbar.transparentShell ||
    cadToolbar.xrayShell ||
    cadToolbar.viewMode === 'internal' ||
    cadToolbar.viewMode === 'cutaway' ||
    cadToolbar.showWiring ||
    cadToolbar.showPowerSystem;

  const hideOuterBodyForInternal = cadToolbar.viewMode === 'internal' || cadToolbar.isolateSelected;

  return (
    <>
      <color attach="background" args={[MOMO_PALETTE.studioBg]} />
      <fog attach="fog" args={[MOMO_PALETTE.studioBg, 7.5, 16]} />

      <StudioEnvironment />
      {isSoftwareGl && <SoftwareGlFramePacer />}
      <CameraRig preset={cameraPreset} nonce={cameraPresetNonce} />

      <ambientLight intensity={0.44} color="#dbeafe" />
      <hemisphereLight args={['#f8fafc', '#1e293b', 0.56]} />
      <directionalLight
        position={[3.4, 4.8, 3.2]}
        intensity={1.75}
        color="#fff4e6"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-3.2, 2.4, -2.6]} intensity={0.95} color="#38bdf8" />
      <pointLight position={[0.4, 2.2, 2.1]} intensity={0.62} color="#ffe8d6" distance={6} />

      {/* Studio Floor & Contact Shadow Plinth at Y = 0 */}
      <group name="momo-studio-floor">
        <mesh position={[0, -0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[5.2, 64]} />
          <meshStandardMaterial color="#0e131e" roughness={0.82} metalness={0.14} />
        </mesh>
        <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.28, 1.31, 72]} />
          <meshStandardMaterial
            color={powerFault !== 'none' ? '#fb7185' : MOMO_PALETTE.warmCopper}
            emissive={powerFault !== 'none' ? '#fb7185' : '#000000'}
            emissiveIntensity={powerFault !== 'none' ? 1.1 : 0}
            roughness={0.35}
            metalness={0.75}
            transparent
            opacity={powerFault !== 'none' ? 0.72 : 0.32}
          />
        </mesh>
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.1, 2.1]} />
          <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} opacity={0.85} />
        </mesh>
      </group>

      {/* Dual Charging System (Compact Wireless Charging Cradle + Wired USB-C Assembly) */}
      <ChargingDock3D
        chargingMode={chargingMode}
        showDockAlways={cameraPreset === 'dock' || cadToolbar.showPowerSystem}
        batteryPercent={batteryPercent}
      />

      {/* POCKETBUDDY AI – MOMO (COMPACT MINI AI COMPANION 3D ASSEMBLY) */}
      <group ref={robotRootRef} name="pocketbuddy-momo-root">
        {!hideOuterBodyForInternal && (
          <>
            <MomoHead
              animStateRef={animStateRef}
              elapsedRef={elapsedRef}
              explodeRef={explodeRef}
              transparentShell={shellTransparent}
              onHeadPat={onHeadPat}
              onPatCheek={onPatCheek}
            />
            <MomoBody
              animStateRef={animStateRef}
              explodeRef={explodeRef}
              transparentShell={shellTransparent}
              sleepMode={sleepMode}
              chargingMode={chargingMode}
              onSelectChest={onTickleBelly}
            />
            <MomoArms animStateRef={animStateRef} explodeRef={explodeRef} />
            <MomoLegs animStateRef={animStateRef} explodeRef={explodeRef} />
          </>
        )}
        <HardwareExplodedView
          explodeRef={explodeRef}
          explodeTarget={cadToolbar.viewMode === 'cutaway' ? Math.max(explodeTarget, 0.28) : explodeTarget}
          cadToolbar={cadToolbar}
          showLabels={showHardwareLabels}
          selectedId={selectedHardwareId}
          powerFault={powerFault}
          onSelectComponent={onSelectHardware}
        />
      </group>
    </>
  );
};

export const MomoRobot3D: React.FC<MomoRobot3DProps> = (props) => {
  const isSoftwareGl = useMemo(() => detectMomoSoftwareGl(), []);
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#0c1018] p-6 text-center text-slate-300">
        <p className="text-sm font-medium text-white">3D Viewport Context Interrupted</p>
        <p className="mt-1 text-xs text-slate-400">
          Click below to reinitialize Momo’s WebGL product studio.
        </p>
        <button
          type="button"
          onClick={() => setContextLost(false)}
          className="mt-3 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
        >
          Restore 3D Viewport
        </button>
      </div>
    );
  }

  return (
    <div
      className="h-full w-full"
      data-testid="momo-3d-viewport"
      data-gesture={props.travelMode ? 'hands_fold' : props.sleepMode ? 'hands_fold' : props.gesture}
      data-emotion={props.sleepMode ? 'sleepy' : props.emotion}
      data-travel-mode={props.travelMode ? 'true' : 'false'}
    >
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        camera={{ position: CAMERA_PRESETS.hero.pos, fov: 36, near: 0.1, far: 45 }}
        gl={{
          antialias: !isSoftwareGl,
          alpha: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
        onCreated={({ gl }) => {
          const handleLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
          };
          gl.domElement.addEventListener('webglcontextlost', handleLost, false);
        }}
      >
        <MomoSceneContent {...props} isSoftwareGl={isSoftwareGl} />
      </Canvas>
    </div>
  );
};

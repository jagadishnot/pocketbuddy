/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { EngineeringDashboard } from './components/EngineeringDashboard';
import { IoTArchitectureModal } from './components/IoTArchitectureModal';
import { TechSpecsModal } from './components/TechSpecsModal';
import { RobotScene } from './three/RobotScene';
import type {
  ArmGesture,
  CameraPreset,
  ComponentId,
  FaceExpression,
  ViewMode,
} from './types/robot';

export default function App() {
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

  const [expression, setExpression] = useState<FaceExpression>('happy');
  const [gesture, setGesture] = useState<ArmGesture>('idle');
  const [headMotion, setHeadMotion] = useState<'idle' | 'nod' | 'tilt' | 'turn'>('idle');
  const [funnyMode, setFunnyMode] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timelineScrubTime, setTimelineScrubTime] = useState<number | null>(null);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('default');
  const [cameraResetNonce, setCameraResetNonce] = useState<number>(0);

  const [techSpecsOpen, setTechSpecsOpen] = useState<boolean>(false);
  const [iotModalOpen, setIotModalOpen] = useState<boolean>(false);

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

  const handleSelectComponent = useCallback((id: ComponentId | null) => {
    setSelectedId(id);
    if (!id) {
      setIsolated(false);
    }
  }, []);

  const handleToggleIsolated = useCallback(() => {
    setIsolated((prev) => {
      if (!prev && !selectedId) {
        setSelectedId('esp32-s3-board');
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
      }
      return next;
    });
  }, []);

  const handleSetExpression = useCallback((expr: FaceExpression) => {
    setFunnyMode(false);
    setExpression(expr);
  }, []);

  const handleSetGesture = useCallback((g: ArmGesture) => {
    setFunnyMode(false);
    setGesture(g);
    if (explodeTarget > 0) setExplodeTarget(0);
  }, [explodeTarget]);

  const handleToggleFunnyMode = useCallback(() => {
    setFunnyMode((prev) => {
      const next = !prev;
      if (next) {
        setExplodeTarget(0);
        setIsPlaying(true);
        setTimelineScrubTime(null);
      }
      return next;
    });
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
          isPlaying={isPlaying}
          timelineScrubTime={timelineScrubTime}
          cameraPreset={cameraPreset}
          cameraResetNonce={cameraResetNonce}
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
          if (viewMode === 'external') setViewMode('transparent');
        }}
      />
    </>
  );
}

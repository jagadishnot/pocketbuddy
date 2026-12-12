import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { WIRING_HARNESS } from '../../data/componentsCatalog';

interface WiringSystemProps {
  visible: boolean;
  highlightPower: boolean;
  highlightSensors: boolean;
  explodeFactor: number;
}

/**
 * Color-coded 3D Internal Wiring Harness using TubeGeometry along CatmullRomCurve3 paths:
 * - Red: Positive Power (Battery -> BMS -> Power Dist -> Pi / ESP32 / Display / Servo Rail / Audio)
 * - Black: Ground Return
 * - Yellow: PWM Servo Control Signals
 * - Blue: UART / SPI / I2S Digital Communication Buses
 * - Green: Sensor Data & Telemetry (I2C / Touch / INA219)
 */
export const WiringSystem: React.FC<WiringSystemProps> = ({
  visible,
  highlightPower,
  highlightSensors,
  explodeFactor,
}) => {
  const wireMeshes = useMemo(() => {
    return WIRING_HARNESS.map((wire) => {
      const vecs = wire.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(vecs);
      const geometry = new THREE.TubeGeometry(curve, 20, wire.radius ?? 0.006, 8, false);
      return { wire, geometry };
    });
  }, []);

  useEffect(() => {
    return () => {
      wireMeshes.forEach(({ geometry }) => geometry.dispose());
    };
  }, [wireMeshes]);

  // Hide static harness smoothly when heavily exploded so wires do not float detached between separated layers
  if (!visible || explodeFactor > 0.35) return null;

  const fadeOpacity = explodeFactor > 0.05 ? Math.max(0.15, 1 - explodeFactor * 2.5) : 1;

  return (
    <group name="wiring-harness-system">
      {wireMeshes.map(({ wire, geometry }) => {
        const isPowerWire = wire.category === 'power' || wire.category === 'ground';
        const isSensorWire = wire.category === 'sensor';
        const focusActive = highlightPower || highlightSensors;
        const isEmphasized =
          (highlightPower && isPowerWire) || (highlightSensors && isSensorWire);

        const opacity = focusActive
          ? isEmphasized
            ? fadeOpacity
            : 0.14 * fadeOpacity
          : fadeOpacity;

        return (
          <mesh key={wire.id} geometry={geometry}>
            <meshStandardMaterial
              color={wire.colorHex}
              roughness={0.48}
              metalness={0.18}
              emissive={isEmphasized ? wire.colorHex : '#000000'}
              emissiveIntensity={isEmphasized ? 0.55 : 0}
              transparent={opacity < 0.99}
              opacity={opacity}
            />
          </mesh>
        );
      })}
    </group>
  );
};

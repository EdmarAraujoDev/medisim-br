import { type ComponentRef, useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  type CameraPresetId,
  useClinicalUiStore,
} from '../stores/clinical-ui.store';

export const DEFAULT_CAMERA_POSITION: [number, number, number] = [
  -1.55, 1.92, 1.85,
];
export const DEFAULT_CAMERA_TARGET: [number, number, number] = [0, 0.96, 0.0];

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  {
    label: string;
    position: [number, number, number];
    target: [number, number, number];
  }
> = {
  overview: {
    label: 'Corpo Inteiro',
    position: DEFAULT_CAMERA_POSITION,
    target: DEFAULT_CAMERA_TARGET,
  },
  head: {
    label: 'Rosto / Cabeça',
    position: [-0.72, 1.62, -0.32],
    target: [0, 1.06, -0.68],
  },
  chest: {
    label: 'Tórax',
    position: [-0.88, 1.78, 0.15],
    target: [0, 1.02, -0.3],
  },
  lesion: {
    label: 'Membro com Lesão',
    position: [-0.86, 1.48, 0.42],
    target: [-0.25, 0.98, 0.02],
  },
};

export function ClinicalCameraControls() {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const { camera, invalidate } = useThree();
  const cameraPreset = useClinicalUiStore((state) => state.cameraPreset);
  const cameraPresetTick = useClinicalUiStore(
    (state) => state.cameraPresetTick,
  );

  const isTransitioningRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(...DEFAULT_CAMERA_POSITION));
  const desiredTargetRef = useRef(new THREE.Vector3(...DEFAULT_CAMERA_TARGET));

  useEffect(() => {
    if (cameraPresetTick === 0) {
      return;
    }
    const preset = CAMERA_PRESETS[cameraPreset];
    desiredPosRef.current.set(...preset.position);
    desiredTargetRef.current.set(...preset.target);
    isTransitioningRef.current = true;
    invalidate();
  }, [cameraPreset, cameraPresetTick, invalidate]);

  useFrame((_, delta) => {
    if (!isTransitioningRef.current || !controlsRef.current) {
      return;
    }

    const alpha = Math.min(1, delta * 7.5);
    camera.position.lerp(desiredPosRef.current, alpha);
    controlsRef.current.target.lerp(desiredTargetRef.current, alpha);
    controlsRef.current.update();

    const posDone =
      camera.position.distanceToSquared(desiredPosRef.current) < 0.0004;
    const targetDone =
      controlsRef.current.target.distanceToSquared(desiredTargetRef.current) <
      0.0004;

    if (posDone && targetDone) {
      camera.position.copy(desiredPosRef.current);
      controlsRef.current.target.copy(desiredTargetRef.current);
      controlsRef.current.update();
      isTransitioningRef.current = false;
    }

    invalidate();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={DEFAULT_CAMERA_TARGET}
      enableDamping={false}
      enablePan={false}
      minDistance={0.9}
      maxDistance={4.2}
      minPolarAngle={0.15}
      maxPolarAngle={Math.PI * 0.46}
      onStart={() => {
        isTransitioningRef.current = false;
      }}
      onChange={() => invalidate()}
    />
  );
}

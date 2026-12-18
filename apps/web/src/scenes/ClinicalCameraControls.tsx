import { type ComponentRef, useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useClinicalUiStore } from '../stores/clinical-ui.store';

export const DEFAULT_CAMERA_POSITION: [number, number, number] = [
  -1.45, 1.85, 1.75,
];
export const DEFAULT_CAMERA_TARGET: [number, number, number] = [0, 0.95, 0.0];

export function ClinicalCameraControls() {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const { camera, invalidate } = useThree();
  const cameraResetTick = useClinicalUiStore((state) => state.cameraResetTick);

  useEffect(() => {
    if (cameraResetTick === 0 || !controlsRef.current) {
      return;
    }

    camera.position.set(...DEFAULT_CAMERA_POSITION);
    controlsRef.current.target.set(...DEFAULT_CAMERA_TARGET);
    controlsRef.current.update();
    invalidate();
  }, [camera, cameraResetTick, invalidate]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={DEFAULT_CAMERA_TARGET}
      enableDamping={false}
      enablePan={false}
      minDistance={1.1}
      maxDistance={4.0}
      minPolarAngle={0.15}
      maxPolarAngle={Math.PI * 0.46}
      onChange={() => invalidate()}
    />
  );
}

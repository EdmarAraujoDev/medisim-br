import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface SceneHotspotProps {
  position: [number, number, number];
  label: string;
  ariaLabel: string;
  variant?: 'lesion' | 'exam';
  onClick: () => void;
}

const TEMP_WORLD_POS = new THREE.Vector3();

export function SceneHotspot({
  position,
  label,
  ariaLabel,
  variant = 'exam',
  onClick,
}: SceneHotspotProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const lastCoordsRef = useRef<{ x: number; y: number; visible: boolean }>({
    x: -9999,
    y: -9999,
    visible: false,
  });
  const onClickRef = useRef(onClick);
  onClickRef.current = onClick;

  const { gl, camera, scene, size, events, invalidate } = useThree();
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const target = events.connected || gl.domElement.parentNode;
    if (!target || typeof document === 'undefined') {
      return;
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '+';
    button.title = label;
    button.setAttribute('aria-label', ariaLabel);
    button.className =
      variant === 'lesion'
        ? 'absolute top-0 left-0 z-15 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-rose-600 text-xs font-bold text-white shadow-lg transition-transform hover:scale-125 hover:bg-rose-700'
        : 'absolute top-0 left-0 z-15 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-white bg-blue-600/90 text-[11px] font-bold text-white shadow-md transition-transform hover:scale-125 hover:bg-blue-700';
    button.style.display = 'none';
    button.style.willChange = 'transform';

    const handleClick = (event: MouseEvent) => {
      event.stopPropagation();
      onClickRef.current();
    };
    button.addEventListener('click', handleClick);

    target.appendChild(button);
    buttonRef.current = button;
    invalidate();

    return () => {
      button.removeEventListener('click', handleClick);
      if (button.parentNode === target) {
        target.removeChild(button);
      }
      buttonRef.current = null;
      lastCoordsRef.current = { x: -9999, y: -9999, visible: false };
    };
  }, [ariaLabel, events.connected, gl.domElement, invalidate, label, variant]);

  useFrame(() => {
    const group = groupRef.current;
    const button = buttonRef.current;
    if (!group || !button) {
      return;
    }

    scene.updateMatrixWorld();
    TEMP_WORLD_POS.setFromMatrixPosition(group.matrixWorld);
    TEMP_WORLD_POS.project(camera);

    const visible = TEMP_WORLD_POS.z >= -1 && TEMP_WORLD_POS.z <= 1;
    const x = (TEMP_WORLD_POS.x * 0.5 + 0.5) * size.width;
    const y = (-TEMP_WORLD_POS.y * 0.5 + 0.5) * size.height;

    const prev = lastCoordsRef.current;
    if (
      prev.visible === visible &&
      Math.abs(prev.x - x) < 0.25 &&
      Math.abs(prev.y - y) < 0.25
    ) {
      return;
    }

    lastCoordsRef.current = { x, y, visible };
    button.style.display = visible ? 'flex' : 'none';
    if (visible) {
      button.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  });

  return <group ref={groupRef} position={position} />;
}

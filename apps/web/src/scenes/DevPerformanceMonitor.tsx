import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';

interface PerformanceWithMemory extends Performance {
  memory?: {
    usedJSHeapSize: number;
    jsHeapSizeLimit: number;
  };
}

/**
 * Monitor discreto exibido apenas em desenvolvimento (import.meta.env.DEV).
 * Atualiza o DOM diretamente via ref para não causar re-renders React nem quebrar frameloop="demand".
 */
export function DevPerformanceHud({
  outputRef,
}: {
  outputRef: { current: HTMLDivElement | null };
}) {
  const { gl } = useThree();
  const renderCountRef = useRef(0);
  const lastSampleTimeRef = useRef<number>(performance.now());

  useEffect(() => {
    if (!import.meta.env.DEV) {
      return;
    }

    const originalRender = gl.render.bind(gl);
    gl.render = ((scene, camera) => {
      renderCountRef.current += 1;
      originalRender(scene, camera);
    }) as typeof gl.render;

    const timer = window.setInterval(() => {
      if (!outputRef.current) {
        return;
      }

      const now = performance.now();
      const elapsedSeconds = Math.max(
        0.1,
        (now - lastSampleTimeRef.current) / 1000,
      );
      const rendersPerSec = Math.round(renderCountRef.current / elapsedSeconds);
      renderCountRef.current = 0;
      lastSampleTimeRef.current = now;

      const geoCount = gl.info.memory.geometries;
      const texCount = gl.info.memory.textures;
      const mem = (performance as PerformanceWithMemory).memory;
      const heapMb = mem
        ? `${Math.round(mem.usedJSHeapSize / (1024 * 1024))} MB`
        : 'N/D';

      outputRef.current.textContent = `DEV 3D • ${rendersPerSec} FPS (demand) • Geo: ${geoCount} • Tex: ${texCount} • Heap: ${heapMb}`;
    }, 1000);

    return () => {
      window.clearInterval(timer);
      gl.render = originalRender;
    };
  }, [gl, outputRef]);

  return null;
}

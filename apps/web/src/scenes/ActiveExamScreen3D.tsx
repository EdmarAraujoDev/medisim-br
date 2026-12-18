import { useEffect, useMemo } from 'react';
import { type ThreeEvent, useThree } from '@react-three/fiber';
import type { ExaminationResultDto } from '@medisim/shared-types';
import * as THREE from 'three';

interface ActiveExamScreen3DProps {
  geometry: THREE.BufferGeometry;
  position: [number, number, number];
  rotation?: [number, number, number];
  latestImageExam?: ExaminationResultDto;
  patientName: string;
  onExpandImage?: (url: string, alt: string, title: string) => void;
  hoverLabelRef?: { current: HTMLSpanElement | null };
}

function drawStandbyScreen(canvas: HTMLCanvasElement, patientName: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#091426';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#0f3057';
  ctx.fillRect(0, 0, w, 46);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 18px Inter, Arial, sans-serif';
  ctx.fillText('MEDISIM BR • IMAGEM', 18, 30);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < w; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 46);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 46; gy < h; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 20px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Aguardando exame', w / 2, h / 2 - 4);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px Inter, Arial, sans-serif';
  ctx.fillText(patientName, w / 2, h / 2 + 24);
  ctx.textAlign = 'left';
}

export function ActiveExamScreen3D({
  geometry,
  position,
  rotation = [0, 0, 0],
  latestImageExam,
  patientName,
  onExpandImage,
  hoverLabelRef,
}: ActiveExamScreen3DProps) {
  const { invalidate } = useThree();

  const { canvas, texture, material } = useMemo(() => {
    const offscreen = document.createElement('canvas');
    offscreen.width = 512;
    offscreen.height = 384;

    const canvasTexture = new THREE.CanvasTexture(offscreen);
    canvasTexture.colorSpace = THREE.SRGBColorSpace;
    canvasTexture.minFilter = THREE.LinearFilter;

    const mat = new THREE.MeshBasicMaterial({ map: canvasTexture });
    return { canvas: offscreen, texture: canvasTexture, material: mat };
  }, []);

  useEffect(() => {
    let cancelled = false;
    drawStandbyScreen(canvas, patientName);
    texture.needsUpdate = true;
    invalidate();

    if (latestImageExam?.imageUrl) {
      const img = new Image();
      img.onload = () => {
        if (cancelled) {
          return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return;
        }
        const w = canvas.width;
        const h = canvas.height;
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#0f3057';
        ctx.fillRect(0, 0, w, 40);
        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 16px Inter, Arial, sans-serif';
        ctx.fillText(latestImageExam.name.slice(0, 34), 14, 26);

        ctx.drawImage(img, 16, 46, w - 32, h - 60);
        texture.needsUpdate = true;
        invalidate();
      };
      img.src = latestImageExam.imageUrl;
    }

    return () => {
      cancelled = true;
    };
  }, [canvas, invalidate, latestImageExam, patientName, texture]);

  useEffect(() => {
    return () => {
      texture.dispose();
      material.dispose();
    };
  }, [material, texture]);

  const hasImage = Boolean(latestImageExam?.imageUrl);

  return (
    <mesh
      geometry={geometry}
      material={material}
      position={position}
      rotation={rotation}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        if (typeof document !== 'undefined') {
          document.body.style.cursor = 'pointer';
        }
        if (hoverLabelRef?.current) {
          hoverLabelRef.current.textContent = hasImage
            ? `Visualizar imagem: ${latestImageExam?.name}`
            : 'Tela de Imagem (clique para solicitar exame)';
          hoverLabelRef.current.dataset.active = 'true';
        }
      }}
      onPointerOut={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        if (typeof document !== 'undefined') {
          document.body.style.cursor = 'auto';
        }
        if (hoverLabelRef?.current) {
          hoverLabelRef.current.textContent = '';
          hoverLabelRef.current.dataset.active = 'false';
        }
      }}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        if (latestImageExam?.imageUrl) {
          onExpandImage?.(
            latestImageExam.imageUrl,
            latestImageExam.imageAlt ?? latestImageExam.name,
            latestImageExam.name,
          );
        } else {
          onExpandImage?.('', '', '');
        }
        invalidate();
      }}
    />
  );
}

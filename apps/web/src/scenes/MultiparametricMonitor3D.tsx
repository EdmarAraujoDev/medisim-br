import { useEffect, useMemo } from 'react';
import { type ThreeEvent, useThree } from '@react-three/fiber';
import type { VitalSigns } from '@medisim/shared-types';
import * as THREE from 'three';

interface MultiparametricMonitor3DProps {
  vitalSigns: VitalSigns;
  clinicalStatus?: string;
  isActive?: boolean;
  onActivateMonitor?: () => void;
  hoverLabelRef?: { current: HTMLSpanElement | null };
}

const STAND_GEOMETRY_BASE = new THREE.CylinderGeometry(0.18, 0.2, 0.04, 20);
const STAND_GEOMETRY_POLE = new THREE.CylinderGeometry(0.022, 0.026, 1.22, 12);
const MONITOR_CASE_GEOMETRY = new THREE.BoxGeometry(0.42, 0.28, 0.1);
const MONITOR_SCREEN_GEOMETRY = new THREE.PlaneGeometry(0.37, 0.22);

const STAND_MATERIAL = new THREE.MeshStandardMaterial({
  color: '#64748b',
  roughness: 0.25,
  metalness: 0.85,
});

const CASE_MATERIAL = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  roughness: 0.35,
  metalness: 0.05,
});

function drawMonitorScreen(
  canvas: HTMLCanvasElement,
  vitalSigns: VitalSigns,
  clinicalStatus: string,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  const w = canvas.width;
  const h = canvas.height;

  // Fundo escuro clínico
  ctx.fillStyle = '#09111e';
  ctx.fillRect(0, 0, w, h);

  // Barra superior
  ctx.fillStyle = '#0f3057';
  ctx.fillRect(0, 0, w, 40);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 16px Inter, Arial, sans-serif';
  ctx.fillText('MONITOR MULTIPARAMÉTRICO', 16, 26);

  const isDeceased =
    vitalSigns.heartRate === 0 ||
    clinicalStatus.toLowerCase().includes('óbito');
  const isCritical =
    !isDeceased &&
    (clinicalStatus.toLowerCase().includes('crítico') ||
      clinicalStatus.toLowerCase().includes('parada'));
  const isAlert =
    isCritical || clinicalStatus.toLowerCase().includes('aten');
  ctx.fillStyle = isDeceased
    ? '#475569'
    : isCritical
      ? '#dc2626'
      : isAlert
        ? '#b45309'
        : '#047857';
  ctx.fillRect(w - 154, 8, 140, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    (isDeceased ? 'ÓBITO SIMULADO' : clinicalStatus.toUpperCase()).slice(0, 18),
    w - 84,
    24,
  );
  ctx.textAlign = 'left';

  // Linha ECG estilizada estática (frameloop="demand")
  ctx.strokeStyle = isDeceased ? '#ef4444' : '#22c55e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const baseY = 82;
  ctx.moveTo(16, baseY);
  if (isDeceased) {
    ctx.lineTo(w - 180, baseY);
  } else {
    for (let x = 16; x < w - 180; x += 72) {
      ctx.lineTo(x + 14, baseY);
      ctx.lineTo(x + 20, baseY - 6);
      ctx.lineTo(x + 26, baseY);
      ctx.lineTo(x + 31, baseY + 5);
      ctx.lineTo(x + 36, baseY - 26);
      ctx.lineTo(x + 41, baseY + 10);
      ctx.lineTo(x + 46, baseY);
      ctx.lineTo(x + 56, baseY - 8);
      ctx.lineTo(x + 66, baseY);
    }
  }
  ctx.stroke();

  // FC
  ctx.fillStyle = isDeceased ? '#94a3b8' : '#4ade80';
  ctx.font = 'bold 14px Inter, Arial, sans-serif';
  ctx.fillText('FC (bpm)', w - 160, 68);
  ctx.font = 'bold 42px Inter, Arial, sans-serif';
  ctx.fillText(String(isDeceased ? 0 : vitalSigns.heartRate), w - 160, 110);

  // Separador
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 134);
  ctx.lineTo(w - 16, 134);
  ctx.stroke();

  // PA
  ctx.fillStyle = isDeceased ? '#94a3b8' : '#fbbf24';
  ctx.font = 'bold 14px Inter, Arial, sans-serif';
  ctx.fillText('PA (mmHg)', 18, 162);
  ctx.font = 'bold 34px Inter, Arial, sans-serif';
  ctx.fillText(
    isDeceased
      ? '--/--'
      : `${vitalSigns.bloodPressureSystolic}/${vitalSigns.bloodPressureDiastolic}`,
    18,
    202,
  );

  // SpO2
  ctx.fillStyle = isDeceased ? '#94a3b8' : '#38bdf8';
  ctx.font = 'bold 14px Inter, Arial, sans-serif';
  ctx.fillText('SpO₂ (%)', 210, 162);
  ctx.font = 'bold 34px Inter, Arial, sans-serif';
  ctx.fillText(
    isDeceased ? '0%' : `${vitalSigns.oxygenSaturation}%`,
    210,
    202,
  );

  // Temp
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 14px Inter, Arial, sans-serif';
  ctx.fillText('TEMP (°C)', 355, 162);
  ctx.font = 'bold 34px Inter, Arial, sans-serif';
  ctx.fillText(
    vitalSigns.temperatureCelsius.toFixed(1).replace('.', ','),
    355,
    202,
  );

  // Rodapé FR + EVA
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(16, 232, w - 32, 66);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 16px Inter, Arial, sans-serif';
  ctx.fillText(`FR: ${vitalSigns.respiratoryRate} irpm`, 30, 268);
  ctx.fillText(`DOR (EVA): ${vitalSigns.painScale}/10`, 210, 268);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px Inter, Arial, sans-serif';
  const timeText = new Date(vitalSigns.recordedAt).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  ctx.fillText(`Atualizado: ${timeText}`, 380, 268);
}

export function MultiparametricMonitor3D({
  vitalSigns,
  clinicalStatus = 'Estável',
  isActive = true,
  onActivateMonitor,
  hoverLabelRef,
}: MultiparametricMonitor3DProps) {
  const { invalidate } = useThree();

  const { canvas, texture, screenMaterial } = useMemo(() => {
    const offscreenCanvas = document.createElement('canvas');
    offscreenCanvas.width = 512;
    offscreenCanvas.height = 320;

    const canvasTexture = new THREE.CanvasTexture(offscreenCanvas);
    canvasTexture.colorSpace = THREE.SRGBColorSpace;
    canvasTexture.minFilter = THREE.LinearFilter;

    const material = new THREE.MeshBasicMaterial({
      map: canvasTexture,
    });

    return {
      canvas: offscreenCanvas,
      texture: canvasTexture,
      screenMaterial: material,
    };
  }, []);

  useEffect(() => {
    drawMonitorScreen(
      canvas,
      vitalSigns,
      isActive ? clinicalStatus : 'Monitor em espera',
    );
    texture.needsUpdate = true;
    invalidate();
  }, [canvas, clinicalStatus, invalidate, isActive, texture, vitalSigns]);

  useEffect(() => {
    return () => {
      texture.dispose();
      screenMaterial.dispose();
    };
  }, [screenMaterial, texture]);

  return (
    <group
      name="multiparametric_monitor"
      position={[0.76, 0, -0.78]}
      rotation={[0, -0.58, 0]}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        if (typeof document !== 'undefined') {
          document.body.style.cursor = 'pointer';
        }
        if (hoverLabelRef?.current) {
          hoverLabelRef.current.textContent =
            'Aparelho: Monitor Multiparamétrico (clique para alternar)';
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
        onActivateMonitor?.();
        invalidate();
      }}
    >
      {/* Base e pedestal */}
      <mesh
        geometry={STAND_GEOMETRY_BASE}
        material={STAND_MATERIAL}
        position={[0, 0.02, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={STAND_GEOMETRY_POLE}
        material={STAND_MATERIAL}
        position={[0, 0.63, 0]}
        castShadow
      />

      {/* Corpo e tela do monitor */}
      <group position={[0, 1.32, 0]}>
        <mesh
          geometry={MONITOR_CASE_GEOMETRY}
          material={CASE_MATERIAL}
          castShadow
        />
        <mesh
          geometry={MONITOR_SCREEN_GEOMETRY}
          material={screenMaterial}
          position={[0, 0, 0.052]}
        />
      </group>
    </group>
  );
}

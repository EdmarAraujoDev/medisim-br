import { useEffect, useRef } from 'react';
import { Activity, HeartPulse, Wind } from 'lucide-react';
import type { SessionDetail } from '@medisim/shared-types';
import { useSessionEquipments } from '../../services/use-session-equipments';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

interface MultiparametricHudCardProps {
  session: SessionDetail;
}

function getEcgSample(phase: number): number {
  // Complexo P-QRS-T normalizado [-1, 1]
  if (phase > 0.12 && phase < 0.22) {
    const t = (phase - 0.12) / 0.1;
    return -0.14 * Math.sin(t * Math.PI);
  }
  if (phase >= 0.3 && phase < 0.34) {
    return 0.14; // onda Q
  }
  if (phase >= 0.34 && phase < 0.39) {
    const t = (phase - 0.34) / 0.05;
    return -0.92 * Math.sin(t * Math.PI); // pico R
  }
  if (phase >= 0.39 && phase < 0.44) {
    const t = (phase - 0.39) / 0.05;
    return 0.28 * Math.sin(t * Math.PI); // onda S
  }
  if (phase >= 0.56 && phase < 0.72) {
    const t = (phase - 0.56) / 0.16;
    return -0.22 * Math.sin(t * Math.PI); // onda T
  }
  return 0;
}

function EcgWaveformCanvas({
  heartRate,
  isActive,
  isPaused,
}: {
  heartRate: number;
  isActive: boolean;
  isPaused: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const width = canvas.width;
    const height = canvas.height;
    const midY = height * 0.56;
    const amplitude = height * 0.38;

    const drawGrid = () => {
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < width; gx += 20) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += 16) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }
    };

    const drawStaticTrace = (active: boolean) => {
      drawGrid();
      ctx.strokeStyle = active ? '#22c55e' : '#475569';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      if (!active) {
        ctx.moveTo(0, midY);
        ctx.lineTo(width, midY);
      } else {
        const pixelsPerBeat = 86;
        for (let x = 0; x < width; x++) {
          const phase = (x % pixelsPerBeat) / pixelsPerBeat;
          const y = midY + getEcgSample(phase) * amplitude;
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
      }
      ctx.stroke();
    };

    if (!isActive || isPaused) {
      drawStaticTrace(isActive);
      return;
    }

    let rafId = 0;
    let cursorX = 0;
    let lastTime = performance.now();
    const beatsPerSec = Math.max(0.6, Math.min(2.6, heartRate / 60));
    const pixelsPerBeat = 86;
    const speedPxPerSec = beatsPerSec * pixelsPerBeat;

    drawGrid();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const nextX = cursorX + speedPxPerSec * dt;
      const clearAhead = 14;

      // Limpa faixa à frente do feixe de varredura sem atualizar estado do React
      ctx.fillStyle = '#020617';
      const clearStart = cursorX % width;
      ctx.fillRect(clearStart, 0, clearAhead + speedPxPerSec * dt, height);

      // Redesenha grade sutil na área limpa
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
      ctx.lineWidth = 1;
      for (
        let gx = Math.floor(clearStart / 20) * 20;
        gx <= clearStart + clearAhead + 20;
        gx += 20
      ) {
        const wx = gx % width;
        ctx.beginPath();
        ctx.moveTo(wx, 0);
        ctx.lineTo(wx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += 16) {
        ctx.beginPath();
        ctx.moveTo(clearStart, gy);
        ctx.lineTo(clearStart + clearAhead + 8, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const steps = Math.max(2, Math.ceil(nextX - cursorX));
      for (let i = 0; i <= steps; i++) {
        const x = (cursorX + i) % width;
        const phase = (x % pixelsPerBeat) / pixelsPerBeat;
        const y = midY + getEcgSample(phase) * amplitude;
        if (i === 0 || x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      cursorX = nextX % width;
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [heartRate, isActive, isPaused]);

  return (
    <canvas
      ref={canvasRef}
      width={256}
      height={64}
      aria-label="Traçado visual de ECG Derivação II"
      className="h-16 w-full rounded-lg border border-slate-800/90 bg-slate-950"
    />
  );
}

export function MultiparametricHudCard({
  session,
}: MultiparametricHudCardProps) {
  const isSimulationPaused = useClinicalUiStore(
    (state) => state.isSimulationPaused,
  );
  const { isMonitorActive } = useSessionEquipments(session.id);

  const { vitalSigns, clinicalStatus } = session.currentState;
  const resolvedStatus = clinicalStatus ?? 'Estável';
  const isAttention = resolvedStatus.toLowerCase().includes('aten');
  const patientWeight = session.patient.weightKg ?? 78;

  return (
    <aside
      aria-label="Monitor multiparamétrico flutuante"
      className="pointer-events-auto flex w-[278px] flex-col gap-2.5"
    >
      {/* Card Principal de Sinais Vitais */}
      <section className="rounded-2xl border border-slate-800/90 bg-slate-950/90 p-3.5 text-white shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-1.5">
            <HeartPulse
              className="h-3.5 w-3.5 text-emerald-400"
              aria-hidden="true"
            />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Monitor Clínico
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              isAttention
                ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isAttention ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
            />
            {resolvedStatus}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {/* PA em vermelho/âmbar */}
          <div className="rounded-xl border border-slate-800/90 bg-slate-900/75 px-2.5 py-2">
            <span className="text-[10px] font-bold uppercase tracking-wide text-rose-400">
              PA
            </span>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="text-xl font-bold leading-none tabular-nums text-amber-300">
                {vitalSigns.bloodPressureSystolic}/
                {vitalSigns.bloodPressureDiastolic}
              </span>
              <span className="text-[10px] text-slate-500">mmHg</span>
            </div>
          </div>

          {/* FC em verde */}
          <div className="rounded-xl border border-slate-800/90 bg-slate-900/75 px-2.5 py-2">
            <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-400">
              FC
            </span>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="text-2xl font-bold leading-none tabular-nums text-emerald-400">
                {vitalSigns.heartRate}
              </span>
              <span className="text-[10px] text-slate-500">bpm</span>
            </div>
          </div>

          {/* FR em branco */}
          <div className="rounded-xl border border-slate-800/90 bg-slate-900/75 px-2.5 py-2">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-300">
              <Wind className="h-3 w-3 text-slate-400" aria-hidden="true" />
              FR
            </span>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="text-xl font-bold leading-none tabular-nums text-white">
                {vitalSigns.respiratoryRate}
              </span>
              <span className="text-[10px] text-slate-500">irpm</span>
            </div>
          </div>

          {/* SpO2 em ciano */}
          <div className="rounded-xl border border-slate-800/90 bg-slate-900/75 px-2.5 py-2">
            <span className="text-[10px] font-bold uppercase tracking-wide text-cyan-400">
              SpO₂
            </span>
            <div className="mt-0.5 flex items-baseline gap-1">
              <span className="text-xl font-bold leading-none tabular-nums text-cyan-300">
                {vitalSigns.oxygenSaturation}%
              </span>
            </div>
          </div>
        </div>

        {/* Rodapé do monitor: Temp/Dor + Nome e Peso fictício */}
        <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px]">
          <div className="truncate font-medium text-slate-300">
            <span>{session.patient.name}</span>
            <span className="ml-1.5 tabular-nums text-slate-400">
              • {patientWeight} kg
            </span>
          </div>
          <span className="shrink-0 tabular-nums text-[10px] font-semibold text-sky-300">
            {vitalSigns.temperatureCelsius.toFixed(1).replace('.', ',')} °C
          </span>
        </div>
      </section>

      {/* Segundo Card: Traçado Visual ECG (Derivação II) */}
      <section className="rounded-2xl border border-slate-800/90 bg-slate-950/90 p-3 text-white shadow-xl backdrop-blur-md">
        <div className="mb-1.5 flex items-center justify-between text-[10px]">
          <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-400">
            <Activity className="h-3 w-3" aria-hidden="true" />
            ECG • Derivação II
          </span>
          <span
            className={`font-medium ${
              !isMonitorActive
                ? 'text-slate-500'
                : isSimulationPaused
                  ? 'text-amber-400'
                  : 'text-emerald-300'
            }`}
          >
            {!isMonitorActive
              ? 'Em espera'
              : isSimulationPaused
                ? 'Pausado'
                : '25 mm/s'}
          </span>
        </div>
        <EcgWaveformCanvas
          heartRate={vitalSigns.heartRate}
          isActive={isMonitorActive}
          isPaused={isSimulationPaused}
        />
      </section>
    </aside>
  );
}

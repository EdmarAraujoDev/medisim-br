import { Box, Eye } from 'lucide-react';
import type { SessionDetail } from '@medisim/shared-types';
import {
  type Quality3DLevel,
  useClinicalUiStore,
} from '../stores/clinical-ui.store';

interface SceneViewportPlaceholderProps {
  session: SessionDetail;
}

const QUALITY_LABELS: Record<Quality3DLevel, string> = {
  economica: 'Econômica',
  equilibrada: 'Equilibrada',
  alta: 'Alta',
};

export function SceneViewportPlaceholder({
  session,
}: SceneViewportPlaceholderProps) {
  const isExamMode = useClinicalUiStore((state) => state.isExamMode);
  const quality3D = useClinicalUiStore((state) => state.quality3D);
  const cameraResetTick = useClinicalUiStore((state) => state.cameraResetTick);

  const primaryLesion = session.currentState.activeLesions[0];

  return (
    <main
      aria-label="Área central reservada para o Canvas 3D"
      className="relative flex h-full min-h-[340px] flex-col justify-between overflow-hidden bg-gradient-to-b from-slate-100 via-clinical-50 to-slate-200/80 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-medium text-clinical-900 shadow-xs">
          <Eye className="h-3.5 w-3.5 text-clinical-700" aria-hidden="true" />
          <span>
            Modo Examinar:{' '}
            <strong className={isExamMode ? 'text-clinical-900' : 'text-slate-500'}>
              {isExamMode ? 'Ativo' : 'Pausado'}
            </strong>
          </span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-1.5 text-xs text-slate-700 shadow-xs">
          <span>
            Qualidade 3D: <strong>{QUALITY_LABELS[quality3D]}</strong>
          </span>
          {cameraResetTick > 0 ? (
            <span className="border-l border-slate-200 pl-2 text-[11px] text-clinical-700">
              Câmera resetada ({cameraResetTick}x)
            </span>
          ) : null}
        </div>
      </div>

      <div className="mx-auto my-auto flex max-w-md flex-col items-center rounded-2xl border border-dashed border-clinical-700/35 bg-white/85 p-6 text-center shadow-sm backdrop-blur-xs">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-clinical-900 text-white">
          <Box className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-base font-semibold text-clinical-900">
          Área Reservada para o Canvas 3D
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          Este container receberá na próxima etapa a cena Three.js / React Three
          Fiber com maca hospitalar, modelo humanoide segmentado e seleção
          anatômica por raycasting.
        </p>

        {primaryLesion ? (
          <div className="mt-4 w-full rounded-lg border border-slate-200 bg-clinical-50 px-3 py-2 text-left text-xs">
            <p className="font-semibold text-clinical-900">
              Alvo clínico da sessão: {primaryLesion.label}
            </p>
            <p className="mt-0.5 text-slate-600">{primaryLesion.description}</p>
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span>Paciente em cena: {session.patient.name}</span>
        <span>Renderização 3D: sob demanda (frameloop="demand")</span>
      </div>
    </main>
  );
}

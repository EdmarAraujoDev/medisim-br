import { AlertTriangle } from 'lucide-react';
import type { BodyRegion } from '@medisim/shared-types';
import { CLICKABLE_HUMANOID_REGIONS } from './scene-resources';

interface WebGL2FallbackProps {
  onSelectRegion: (region: BodyRegion) => void;
}

export function WebGL2Fallback({ onSelectRegion }: WebGL2FallbackProps) {
  return (
    <div
      role="region"
      aria-label="Fallback sem suporte a WebGL 2"
      className="flex h-full min-h-[340px] flex-col items-center justify-center bg-slate-100 p-6 text-center"
    >
      <div className="max-w-lg rounded-xl border border-amber-200 bg-white p-6 shadow-sm">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-sm font-semibold text-slate-900">
          WebGL 2 não disponível neste navegador ou dispositivo
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          A visualização 3D requer aceleração gráfica WebGL 2. Você ainda pode
          continuar o exame selecionando diretamente uma região anatômica abaixo
          para abrir a Ficha de Observação.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CLICKABLE_HUMANOID_REGIONS.map((item) => (
            <button
              key={item.meshName}
              type="button"
              onClick={() => onSelectRegion(item.bodyRegion)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-clinical-900 transition-colors hover:border-clinical-600 hover:bg-clinical-50"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

import {
  FlaskConical,
  MessageSquare,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  type Quality3DLevel,
  useClinicalUiStore,
} from '../../stores/clinical-ui.store';

const QUALITY_OPTIONS: Array<{ id: Quality3DLevel; label: string }> = [
  { id: 'economica', label: 'Econômica' },
  { id: 'equilibrada', label: 'Equilibrada' },
  { id: 'alta', label: 'Alta' },
];

export function ClinicalActionBar() {
  const isExamMode = useClinicalUiStore((state) => state.isExamMode);
  const toggleExamMode = useClinicalUiStore((state) => state.toggleExamMode);
  const isChatOpen = useClinicalUiStore((state) => state.isChatOpen);
  const toggleChat = useClinicalUiStore((state) => state.toggleChat);
  const isExamCatalogOpen = useClinicalUiStore(
    (state) => state.isExamCatalogOpen,
  );
  const toggleExamCatalog = useClinicalUiStore(
    (state) => state.toggleExamCatalog,
  );
  const requestCameraReset = useClinicalUiStore(
    (state) => state.requestCameraReset,
  );
  const quality3D = useClinicalUiStore((state) => state.quality3D);
  const setQuality3D = useClinicalUiStore((state) => state.setQuality3D);

  return (
    <footer
      aria-label="Barra de ações clínicas"
      className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={toggleExamMode}
          aria-pressed={isExamMode}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            isExamMode
              ? 'bg-clinical-900 text-white shadow-xs hover:bg-clinical-800'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          Examinar
        </button>

        <button
          type="button"
          onClick={toggleChat}
          aria-pressed={isChatOpen}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            isChatOpen
              ? 'bg-clinical-900 text-white shadow-xs hover:bg-clinical-800'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          Conversar
        </button>

        <button
          type="button"
          onClick={toggleExamCatalog}
          aria-pressed={isExamCatalogOpen}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            isExamCatalogOpen
              ? 'bg-clinical-900 text-white shadow-xs hover:bg-clinical-800'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
          Solicitar exames
        </button>

        <button
          type="button"
          onClick={requestCameraReset}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Resetar Câmera
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          Qualidade 3D:
        </span>
        <div
          role="group"
          aria-label="Qualidade 3D"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
        >
          {QUALITY_OPTIONS.map((option) => {
            const isSelected = quality3D === option.id;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setQuality3D(option.id)}
                aria-pressed={isSelected}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-clinical-900 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </footer>
  );
}

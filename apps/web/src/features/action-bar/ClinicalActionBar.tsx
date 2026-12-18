import {
  Award,
  ClipboardCheck,
  FlaskConical,
  MessageSquare,
  Pill,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Syringe,
} from 'lucide-react';
import type { SessionStatus } from '@medisim/shared-types';
import {
  type Quality3DLevel,
  useClinicalUiStore,
} from '../../stores/clinical-ui.store';

interface ClinicalActionBarProps {
  sessionStatus?: SessionStatus;
}

const QUALITY_OPTIONS: Array<{ id: Quality3DLevel; label: string }> = [
  { id: 'economica', label: 'Econômica' },
  { id: 'equilibrada', label: 'Equilibrada' },
  { id: 'alta', label: 'Alta' },
];

export function ClinicalActionBar({ sessionStatus }: ClinicalActionBarProps) {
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
  const isMedicationModalOpen = useClinicalUiStore(
    (state) => state.isMedicationModalOpen,
  );
  const setMedicationModalOpen = useClinicalUiStore(
    (state) => state.setMedicationModalOpen,
  );
  const isInterventionModalOpen = useClinicalUiStore(
    (state) => state.isInterventionModalOpen,
  );
  const setInterventionModalOpen = useClinicalUiStore(
    (state) => state.setInterventionModalOpen,
  );
  const isDiagnosisModalOpen = useClinicalUiStore(
    (state) => state.isDiagnosisModalOpen,
  );
  const setDiagnosisModalOpen = useClinicalUiStore(
    (state) => state.setDiagnosisModalOpen,
  );
  const isEvaluationReportOpen = useClinicalUiStore(
    (state) => state.isEvaluationReportOpen,
  );
  const setEvaluationReportOpen = useClinicalUiStore(
    (state) => state.setEvaluationReportOpen,
  );
  const requestCameraReset = useClinicalUiStore(
    (state) => state.requestCameraReset,
  );
  const quality3D = useClinicalUiStore((state) => state.quality3D);
  const setQuality3D = useClinicalUiStore((state) => state.setQuality3D);

  return (
    <footer
      aria-label="Barra de ações clínicas"
      className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-white px-4 py-2.5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleExamMode}
          aria-pressed={isExamMode}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            isExamMode
              ? 'bg-clinical-900 text-white shadow-xs hover:bg-clinical-800'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          Examinar
        </button>

        <button
          type="button"
          onClick={toggleChat}
          aria-pressed={isChatOpen}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            isChatOpen
              ? 'bg-clinical-900 text-white shadow-xs hover:bg-clinical-800'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          Conversar
        </button>

        <button
          type="button"
          onClick={toggleExamCatalog}
          aria-pressed={isExamCatalogOpen}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            isExamCatalogOpen
              ? 'bg-clinical-900 text-white shadow-xs hover:bg-clinical-800'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          Solicitar exames
        </button>

        <button
          type="button"
          onClick={() => setMedicationModalOpen(!isMedicationModalOpen)}
          aria-pressed={isMedicationModalOpen}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            isMedicationModalOpen
              ? 'bg-clinical-900 text-white shadow-xs hover:bg-clinical-800'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Pill className="h-3.5 w-3.5" aria-hidden="true" />
          Medicação
        </button>

        <button
          type="button"
          onClick={() => setInterventionModalOpen(!isInterventionModalOpen)}
          aria-pressed={isInterventionModalOpen}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            isInterventionModalOpen
              ? 'bg-clinical-900 text-white shadow-xs hover:bg-clinical-800'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Syringe className="h-3.5 w-3.5" aria-hidden="true" />
          Intervenção
        </button>

        <button
          type="button"
          onClick={() => setDiagnosisModalOpen(true)}
          aria-pressed={isDiagnosisModalOpen}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            isDiagnosisModalOpen
              ? 'bg-clinical-900 text-white shadow-xs hover:bg-clinical-800'
              : 'border border-clinical-600 bg-clinical-50 text-clinical-900 hover:bg-clinical-100'
          }`}
        >
          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Diagnóstico / Alta
        </button>

        <button
          type="button"
          onClick={() => setEvaluationReportOpen(true)}
          aria-pressed={isEvaluationReportOpen}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            sessionStatus === 'COMPLETED'
              ? 'bg-emerald-700 text-white shadow-xs hover:bg-emerald-800'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Award className="h-3.5 w-3.5" aria-hidden="true" />
          Relatório Final
        </button>

        <button
          type="button"
          onClick={requestCameraReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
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
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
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

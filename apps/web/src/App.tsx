import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { ClinicalHeader } from './components/ClinicalHeader';
import { ClinicalActionBar } from './features/action-bar/ClinicalActionBar';
import { DiagnosisDischargeModal } from './features/care-closure/DiagnosisDischargeModal';
import { EvaluationReportModal } from './features/care-closure/EvaluationReportModal';
import { InterventionModal } from './features/care-closure/InterventionModal';
import { MedicationModal } from './features/care-closure/MedicationModal';
import { ExaminationCatalogModal } from './features/examinations/ExaminationCatalogModal';
import { ObservationSheetModal } from './features/findings/ObservationSheetModal';
import { PatientChatPanel } from './features/patient-chat/PatientChatPanel';
import { PatientRecordPanel } from './features/patient-record/PatientRecordPanel';
import { VitalSignsPanel } from './features/vitals/VitalSignsPanel';
import { ClinicalSceneCanvas } from './scenes/ClinicalSceneCanvas';
import { useClinicalSession } from './services/use-clinical-session';
import { useClinicalUiStore } from './stores/clinical-ui.store';

export function App() {
  const { session, isLoading, isError, errorMessage, retry } =
    useClinicalSession();
  const selectedRegion = useClinicalUiStore((state) => state.selectedRegion);
  const setSelectedRegion = useClinicalUiStore(
    (state) => state.setSelectedRegion,
  );
  const isChatOpen = useClinicalUiStore((state) => state.isChatOpen);
  const setChatOpen = useClinicalUiStore((state) => state.setChatOpen);
  const isExamCatalogOpen = useClinicalUiStore(
    (state) => state.isExamCatalogOpen,
  );
  const setExamCatalogOpen = useClinicalUiStore(
    (state) => state.setExamCatalogOpen,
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

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-slate-900">
      <ClinicalHeader session={session} />

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex max-w-sm flex-col items-center rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <Loader2
              className="h-8 w-8 animate-spin text-clinical-800"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-semibold text-clinical-900">
              Iniciando simulação clínica...
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Conectando à API para carregar o prontuário e a sessão do paciente.
            </p>
          </div>
        </div>
      ) : null}

      {!isLoading && isError ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div
            role="alert"
            className="flex max-w-md flex-col items-center rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm"
          >
            <AlertCircle
              className="h-8 w-8 text-red-600"
              aria-hidden="true"
            />
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              Não foi possível carregar a sessão clínica
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {errorMessage ??
                'Verifique se a API está em execução na porta 3000 e se o banco PostgreSQL foi inicializado.'}
            </p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-clinical-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-clinical-800"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Tentar novamente
            </button>
          </div>
        </div>
      ) : null}

      {!isLoading && !isError && session ? (
        <>
          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[340px_1fr_320px] lg:overflow-hidden">
            <PatientRecordPanel session={session} />
            <ClinicalSceneCanvas session={session} />
            <VitalSignsPanel session={session} />
          </div>
          <ClinicalActionBar sessionStatus={session.status} />
          <PatientChatPanel
            session={session}
            isOpen={isChatOpen}
            onClose={() => setChatOpen(false)}
          />
          <ExaminationCatalogModal
            sessionId={session.id}
            isOpen={isExamCatalogOpen}
            onClose={() => setExamCatalogOpen(false)}
          />
          <MedicationModal
            session={session}
            isOpen={isMedicationModalOpen}
            onClose={() => setMedicationModalOpen(false)}
          />
          <InterventionModal
            session={session}
            isOpen={isInterventionModalOpen}
            onClose={() => setInterventionModalOpen(false)}
          />
          <DiagnosisDischargeModal
            sessionId={session.id}
            isOpen={isDiagnosisModalOpen}
            onClose={() => setDiagnosisModalOpen(false)}
          />
          <EvaluationReportModal
            sessionId={session.id}
            isOpen={isEvaluationReportOpen}
            onClose={() => setEvaluationReportOpen(false)}
          />
          {selectedRegion ? (
            <ObservationSheetModal
              sessionId={session.id}
              selectedRegion={selectedRegion}
              onClose={() => setSelectedRegion(null)}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

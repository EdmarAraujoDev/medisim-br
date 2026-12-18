import { useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { ClinicalHeader } from './components/ClinicalHeader';
import { ClinicalActionBar } from './features/action-bar/ClinicalActionBar';
import { DiagnosisDischargeModal } from './features/care-closure/DiagnosisDischargeModal';
import { EvaluationReportModal } from './features/care-closure/EvaluationReportModal';
import { InterventionModal } from './features/care-closure/InterventionModal';
import { MedicationModal } from './features/care-closure/MedicationModal';
import { ExaminationCatalogModal } from './features/examinations/ExaminationCatalogModal';
import { ObservationSheetModal } from './features/findings/ObservationSheetModal';
import { RightFloatingCards } from './features/hud/RightFloatingCards';
import { PatientChatPanel } from './features/patient-chat/PatientChatPanel';
import { PatientRecordPanel } from './features/patient-record/PatientRecordPanel';
import { MultiparametricHudCard } from './features/vitals/MultiparametricHudCard';
import { ClinicalSceneCanvas } from './scenes/ClinicalSceneCanvas';
import { useClinicalSession } from './services/use-clinical-session';
import {
  type ClinicalAccessoriesState,
  type PatientPoseId,
  useClinicalUiStore,
} from './stores/clinical-ui.store';

function getPrefsStorageKey(sessionId: string): string {
  return `medisim_br_scene_prefs_${sessionId}`;
}

export function App() {
  const { session, isLoading, isError, errorMessage, retry } =
    useClinicalSession();
  const patientPose = useClinicalUiStore((state) => state.patientPose);
  const setPatientPose = useClinicalUiStore((state) => state.setPatientPose);
  const accessories = useClinicalUiStore((state) => state.accessories);
  const setAccessories = useClinicalUiStore((state) => state.setAccessories);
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
  const toast = useClinicalUiStore((state) => state.toast);
  const clearToast = useClinicalUiStore((state) => state.clearToast);

  // Restaura preferências da cena 3D (pose e acessórios) por sessão após F5
  useEffect(() => {
    if (!session?.id || typeof window === 'undefined') {
      return;
    }
    try {
      const raw = window.localStorage.getItem(getPrefsStorageKey(session.id));
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as {
        patientPose?: PatientPoseId;
        accessories?: ClinicalAccessoriesState;
      };
      if (parsed.patientPose === 'supine' || parsed.patientPose === 'elevated') {
        setPatientPose(parsed.patientPose);
      }
      if (
        parsed.accessories &&
        typeof parsed.accessories.oxygenMask === 'boolean' &&
        typeof parsed.accessories.ivAccess === 'boolean'
      ) {
        setAccessories(parsed.accessories);
      }
    } catch {
      // Ignora estado inválido no storage local
    }
  }, [session?.id, setAccessories, setPatientPose]);

  useEffect(() => {
    if (!session?.id || typeof window === 'undefined') {
      return;
    }
    try {
      window.localStorage.setItem(
        getPrefsStorageKey(session.id),
        JSON.stringify({ patientPose, accessories }),
      );
    } catch {
      // Ignora falha de escrita em storage
    }
  }, [accessories, patientPose, session?.id]);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => {
      clearToast();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [clearToast, toast]);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-slate-100 text-slate-900">
      <ClinicalHeader session={session} />

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex max-w-sm flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <Loader2
              className="h-8 w-8 animate-spin text-blue-600"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              Iniciando simulação clínica...
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Conectando à API para carregar o prontuário e a sala 3D do
              paciente.
            </p>
          </div>
        </div>
      ) : null}

      {!isLoading && isError ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div
            role="alert"
            className="flex max-w-md flex-col items-center rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm"
          >
            <AlertCircle
              className="h-8 w-8 text-rose-600"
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
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Tentar novamente
            </button>
          </div>
        </div>
      ) : null}

      {!isLoading && !isError && session ? (
        <>
          {/* Viewport 3D em tela cheia com HUD clínico flutuante */}
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <ClinicalSceneCanvas session={session} />

            {/* Esquerda: Monitor multiparamétrico flutuante + ECG Derivação II */}
            <div className="pointer-events-none fixed top-16 left-4 z-20 hidden sm:block">
              <MultiparametricHudCard session={session} />
            </div>

            {/* Direita: Cartões flutuantes sob demanda (Exames e Achados) */}
            <RightFloatingCards session={session} />

            {/* Barra inferior circular em 3 blocos */}
            <ClinicalActionBar
              sessionId={session.id}
              sessionStatus={session.status}
            />
          </div>

          {/* Fichário do Prontuário com abas coloridas */}
          <PatientRecordPanel session={session} />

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

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 bottom-24 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-xl ${
            toast.kind === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <CheckCircle2
            className={`h-4 w-4 shrink-0 ${
              toast.kind === 'error' ? 'text-rose-600' : 'text-emerald-600'
            }`}
            aria-hidden="true"
          />
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Fechar notificação"
            className="ml-1 rounded p-0.5 text-slate-500 hover:bg-black/5 hover:text-slate-800"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ClipboardCheck,
  FileCheck2,
  FlaskConical,
  LogOut,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  Stethoscope,
} from 'lucide-react';
import type { SessionDetail } from '@medisim/shared-types';
import { useAuth } from '../features/auth/AuthContext';
import {
  type Quality3DLevel,
  useClinicalUiStore,
} from '../stores/clinical-ui.store';

interface ClinicalHeaderProps {
  session?: SessionDetail;
}

const QUALITY_OPTIONS: Array<{ id: Quality3DLevel; label: string }> = [
  { id: 'economica', label: 'Econômica' },
  { id: 'equilibrada', label: 'Equilibrada' },
  { id: 'alta', label: 'Alta' },
];

function formatElapsedMmSs(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function SimulationTimer({ startedAt }: { startedAt: string }) {
  const isPaused = useClinicalUiStore((state) => state.isSimulationPaused);
  const toggleSimulationPaused = useClinicalUiStore(
    (state) => state.toggleSimulationPaused,
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() => {
    const startMs = Date.parse(startedAt);
    if (Number.isNaN(startMs)) {
      return 0;
    }
    return Math.max(0, Math.floor((Date.now() - startMs) / 1000));
  });
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!pausedRef.current) {
        setElapsedSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/90 bg-slate-950/80 px-2.5 py-1 text-xs">
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${
          isPaused ? 'bg-amber-400' : 'bg-emerald-400'
        }`}
      />
      <span
        aria-label="Cronômetro da simulação"
        className="font-mono font-semibold tabular-nums text-slate-100"
      >
        {formatElapsedMmSs(elapsedSeconds)}
      </span>
      <button
        type="button"
        onClick={toggleSimulationPaused}
        aria-label={isPaused ? 'Retomar simulação' : 'Pausar simulação'}
        title={isPaused ? 'Retomar simulação' : 'Pausar simulação'}
        className="ml-0.5 rounded-full p-1 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
      >
        {isPaused ? (
          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
        ) : (
          <Pause className="h-3 w-3" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export function ClinicalHeader({ session }: ClinicalHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const quality3D = useClinicalUiStore((state) => state.quality3D);
  const setQuality3D = useClinicalUiStore((state) => state.setQuality3D);
  const requestCameraReset = useClinicalUiStore(
    (state) => state.requestCameraReset,
  );
  const setDiagnosisModalOpen = useClinicalUiStore(
    (state) => state.setDiagnosisModalOpen,
  );
  const setEvaluationReportOpen = useClinicalUiStore(
    (state) => state.setEvaluationReportOpen,
  );
  const setExamsFloatingOpen = useClinicalUiStore(
    (state) => state.setExamsFloatingOpen,
  );
  const setFindingsFloatingOpen = useClinicalUiStore(
    (state) => state.setFindingsFloatingOpen,
  );

  const isCompleted = session?.status === 'COMPLETED';

  return (
    <header className="pointer-events-auto relative z-40 flex h-13 shrink-0 items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-900/95 px-3 text-white shadow-sm backdrop-blur-md sm:px-4">
      {/* Esquerda: Menu rápido (...), marca, paciente e badge educacional */}
      <div className="relative flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={() => setIsMenuOpen((prev) => !prev)}
          aria-label="Menu rápido"
          aria-expanded={isMenuOpen}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-white"
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </button>

        {isMenuOpen && session ? (
          <div
            role="menu"
            aria-label="Opções rápidas da simulação"
            className="absolute top-11 left-0 z-50 w-64 rounded-xl border border-slate-200 bg-white p-1.5 text-xs text-slate-800 shadow-2xl"
          >
            <div className="border-b border-slate-100 px-3 py-2">
              <p className="font-semibold text-slate-900">
                {session.patient.name}
              </p>
              <p className="tabular-nums text-[11px] text-slate-500">
                {session.patient.age} anos • Prontuário{' '}
                {session.patient.medicalRecordCode}
              </p>
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setExamsFloatingOpen(true);
                setIsMenuOpen(false);
              }}
              className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-medium hover:bg-slate-100"
            >
              <FlaskConical className="h-3.5 w-3.5 text-cyan-600" />
              Cartão flutuante de Exames
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setFindingsFloatingOpen(true);
                setIsMenuOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-medium hover:bg-slate-100"
            >
              <Activity className="h-3.5 w-3.5 text-rose-600" />
              Cartão flutuante de Achados
            </button>
            <div className="my-1 border-t border-slate-100" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                if (isCompleted) {
                  setEvaluationReportOpen(true);
                } else {
                  setDiagnosisModalOpen(true);
                }
                setIsMenuOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold text-blue-700 hover:bg-blue-50"
            >
              {isCompleted ? (
                <>
                  <FileCheck2 className="h-3.5 w-3.5" />
                  Abrir Relatório Final
                </>
              ) : (
                <>
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Diagnosticar e Encerrar
                </>
              )}
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => navigate('/plantao')}
          className="hidden items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-white sm:inline-flex"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Central de Plantão</span>
        </button>

        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-inner">
          <Stethoscope className="h-4 w-4" aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-semibold tracking-tight text-white">
              MEDISIM BR
            </h1>
            <span className="hidden rounded-full border border-blue-400/30 bg-blue-500/15 px-2 py-0.5 text-[10px] font-medium text-blue-200 sm:inline-flex">
              Simulação Educacional
            </span>
          </div>
          {session ? (
            <p className="truncate text-[11px] text-slate-300">
              <span className="font-semibold text-white">
                {session.patient.name}
              </span>{' '}
              <span className="tabular-nums text-slate-400">
                • {session.patient.age} anos • {session.patient.medicalRecordCode}
              </span>
            </p>
          ) : null}
        </div>
      </div>

      {/* Centro: Cronômetro da simulação + Resetar Câmera */}
      <div className="hidden items-center gap-2 md:flex">
        {session ? <SimulationTimer startedAt={session.startedAt} /> : null}

        <button
          type="button"
          onClick={requestCameraReset}
          title="Resetar Câmera"
          aria-label="Resetar Câmera"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>Resetar Câmera</span>
        </button>

        {session ? (
          <button
            type="button"
            onClick={() =>
              isCompleted
                ? setEvaluationReportOpen(true)
                : setDiagnosisModalOpen(true)
            }
            aria-label={isCompleted ? 'Relatório Final' : 'Diagnóstico / Alta'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              isCompleted
                ? 'border border-emerald-400/40 bg-emerald-600/25 text-emerald-200 hover:bg-emerald-600/35'
                : 'border border-blue-400/40 bg-blue-600 text-white hover:bg-blue-500'
            }`}
          >
            {isCompleted ? (
              <>
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Relatório</span>
              </>
            ) : (
              <>
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Encerrar</span>
              </>
            )}
          </button>
        ) : null}
      </div>

      {/* Direita: Seletor segmentado de qualidade 3D + menu do usuário */}
      <div className="flex items-center gap-2">
        <div
          role="group"
          aria-label="Qualidade 3D"
          className="flex items-center rounded-lg border border-slate-800 bg-slate-950/90 p-0.5"
        >
          {QUALITY_OPTIONS.map((option) => {
            const isActive = quality3D === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setQuality3D(option.id)}
                aria-pressed={isActive}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors sm:px-2.5 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsUserMenuOpen((prev) => !prev)}
              aria-label="Menu do usuário"
              aria-expanded={isUserMenuOpen}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/90 px-2 py-1 text-xs font-semibold text-slate-200 hover:border-slate-600 hover:text-white"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                {user.avatarInitials}
              </span>
              <span className="hidden max-w-[110px] truncate xl:inline">
                {user.name}
              </span>
            </button>

            {isUserMenuOpen ? (
              <div
                role="menu"
                aria-label="Conta do usuário"
                className="absolute top-10 right-0 z-50 w-56 rounded-xl border border-slate-200 bg-white p-1.5 text-xs text-slate-800 shadow-2xl"
              >
                <div className="border-b border-slate-100 px-3 py-2">
                  <p className="font-semibold text-slate-900">{user.name}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    navigate('/plantao');
                  }}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-medium hover:bg-slate-100"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-blue-600" />
                  Central de Plantão
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sair
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </header>
  );
}

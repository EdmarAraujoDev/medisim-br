import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowLeft,
  ClipboardList,
  Clock,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type { SessionDetail } from '@medisim/shared-types';
import { createSession } from '../../services/api-client';
import { setStoredSessionId } from '../../services/session-storage';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

interface DeceasedModalProps {
  session: SessionDetail;
  isOpen: boolean;
  onOpenReport: () => void;
}

export function DeceasedModal({
  session,
  isOpen,
  onOpenReport,
}: DeceasedModalProps) {
  const navigate = useNavigate();
  const showToast = useClinicalUiStore((state) => state.showToast);
  const [isRestarting, setIsRestarting] = useState(false);

  if (!isOpen) {
    return null;
  }

  const deceasedEvent = [...session.events]
    .reverse()
    .find((event) => event.type === 'PATIENT_DECEASED');
  const eventCause =
    deceasedEvent?.payload &&
    typeof deceasedEvent.payload.causeOfDeath === 'string'
      ? deceasedEvent.payload.causeOfDeath
      : null;

  const causeOfDeath =
    session.currentState.causeOfDeath ??
    eventCause ??
    'Parada cardiorrespiratória não revertida durante o atendimento simulado.';

  const criticalNotes = session.currentState.evolutionNotes
    .filter(
      (note) =>
        note.includes('ERRO') ||
        note.includes('PCR') ||
        note.includes('Óbito') ||
        note.includes('Alerta Crítico') ||
        note.includes('Resgate'),
    )
    .slice(-5);

  const handleTryAgain = async () => {
    setIsRestarting(true);
    try {
      const nextSession = await createSession({
        scenarioId: session.scenarioId,
      });
      setStoredSessionId(nextSession.id);
      navigate(`/simulador/${nextSession.id}`);
    } catch (error) {
      showToast(
        'error',
        error instanceof Error
          ? error.message
          : 'Não foi possível iniciar uma nova tentativa do caso.',
      );
      setIsRestarting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deceased-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl">
        <header className="border-b border-slate-800 bg-slate-900 px-6 py-5 text-white">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-950/70 text-rose-300">
              <AlertOctagon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="inline-block rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                Encerramento Clínico • Simulação Educacional
              </span>
              <h2
                id="deceased-modal-title"
                className="mt-1.5 text-base font-semibold text-white"
              >
                Óbito Simulado — {session.patient.name}
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">
                A sessão foi encerrada após ausência de reversão da deterioração
                crítica.
              </p>
            </div>
          </div>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <section className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-800">
              Causa Determinante Registrada
            </p>
            <p className="mt-1.5 text-sm font-semibold leading-relaxed text-rose-950">
              {causeOfDeath}
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700">
              <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Linha do Tempo da Deterioração
            </h3>
            {criticalNotes.length > 0 ? (
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700">
                {criticalNotes.map((note, index) => (
                  <li
                    key={`${index}-${note.slice(0, 24)}`}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-slate-600">
                Evento terminal registrado no histórico da sessão clínica.
              </p>
            )}
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={() => navigate('/plantao')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Voltar à Central de Plantão
          </button>

          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            Ver Relatório Completo
          </button>

          <button
            type="button"
            disabled={isRestarting}
            onClick={() => void handleTryAgain()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            {isRestarting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Tentar Caso Novamente
          </button>
        </footer>
      </div>
    </div>
  );
}

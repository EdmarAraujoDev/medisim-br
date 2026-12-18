import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Pill,
  X,
} from 'lucide-react';
import type { SessionDetail } from '@medisim/shared-types';
import {
  ApiError,
  administerMedication,
  fetchMedicationCatalog,
} from '../../services/api-client';

interface MedicationModalProps {
  session: SessionDetail;
  isOpen: boolean;
  onClose: () => void;
}

export function MedicationModal({
  session,
  isOpen,
  onClose,
}: MedicationModalProps) {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingCode, setPendingCode] = useState<string | null>(null);

  const catalogQuery = useQuery({
    queryKey: ['medication-catalog', session.id],
    queryFn: () => fetchMedicationCatalog(session.id),
    enabled: isOpen,
  });

  const administerMutation = useMutation({
    mutationFn: (medicationCode: string) =>
      administerMedication(session.id, { medicationCode }),
    onMutate: (code) => {
      setPendingCode(code);
      setFeedback(null);
    },
    onSuccess: async (result) => {
      queryClient.setQueryData<SessionDetail>(
        ['session', session.id],
        (current) => {
          if (!current) {
            return current;
          }
          return {
            ...current,
            currentState: result.currentState,
            events: [...current.events, result.event],
          };
        },
      );
      setFeedback({
        kind: 'success',
        text: `Medicação administrada: ${result.medication.name}.`,
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['medication-catalog', session.id],
        }),
        queryClient.invalidateQueries({ queryKey: ['session', session.id] }),
      ]);
    },
    onError: (error: unknown) => {
      const text =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Não foi possível administrar a medicação.';
      setFeedback({ kind: 'error', text });
    },
    onSettled: () => {
      setPendingCode(null);
    },
  });

  if (!isOpen) {
    return null;
  }

  const allergies = session.patient.record?.allergies ?? [];
  const medications = catalogQuery.data ?? [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="medication-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-clinical-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <Pill className="h-4 w-4 text-sky-200" aria-hidden="true" />
            <div>
              <h2 id="medication-modal-title" className="text-sm font-semibold">
                Prescrição e Administração de Medicação
              </h2>
              <p className="text-xs text-sky-200">
                Verificação automática de alergias e segurança do cenário
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de medicação"
            className="rounded-md p-1 text-sky-100 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {allergies.length > 0 ? (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Alergias registradas no prontuário:</p>
                <p className="mt-0.5">{allergies.join(' • ')}</p>
              </div>
            </div>
          ) : null}

          {feedback ? (
            <div
              role={feedback.kind === 'error' ? 'alert' : 'status'}
              className={`rounded-lg border px-3 py-2 text-xs ${
                feedback.kind === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {feedback.text}
            </div>
          ) : null}

          {catalogQuery.isLoading ? (
            <div className="flex items-center justify-center py-8 text-xs text-slate-600">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-clinical-800" />
              Carregando medicações disponíveis...
            </div>
          ) : (
            <ul className="space-y-2.5">
              {medications.map((med) => {
                const isPendingThis =
                  administerMutation.isPending && pendingCode === med.code;

                return (
                  <li
                    key={med.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xs font-semibold text-slate-900">
                          {med.name}
                        </h3>
                        <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                          {med.dosage} • {med.route}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {med.description}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {med.alreadyAdministered ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Administrada
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={administerMutation.isPending}
                          onClick={() => administerMutation.mutate(med.code)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-clinical-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-clinical-800 disabled:opacity-60"
                        >
                          {isPendingThis ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Aplicando...
                            </>
                          ) : (
                            'Administrar'
                          )}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

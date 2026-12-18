import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Loader2,
  Syringe,
  X,
} from 'lucide-react';
import type { SessionDetail } from '@medisim/shared-types';
import {
  ApiError,
  fetchInterventionCatalog,
  performIntervention,
} from '../../services/api-client';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

interface InterventionModalProps {
  session: SessionDetail;
  isOpen: boolean;
  onClose: () => void;
}

export function InterventionModal({
  session,
  isOpen,
  onClose,
}: InterventionModalProps) {
  const queryClient = useQueryClient();
  const preselectedInterventionCode = useClinicalUiStore(
    (state) => state.preselectedInterventionCode,
  );
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingCode, setPendingCode] = useState<string | null>(null);

  const catalogQuery = useQuery({
    queryKey: ['intervention-catalog', session.id],
    queryFn: () => fetchInterventionCatalog(session.id),
    enabled: isOpen,
  });

  const interventionMutation = useMutation({
    mutationFn: (interventionCode: string) =>
      performIntervention(session.id, { interventionCode }),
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
        text: `Procedimento realizado: ${result.intervention.name}.`,
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['intervention-catalog', session.id],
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
            : 'Não foi possível realizar o procedimento.';
      setFeedback({ kind: 'error', text });
    },
    onSettled: () => {
      setPendingCode(null);
    },
  });

  if (!isOpen) {
    return null;
  }

  const interventions = catalogQuery.data ?? [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="intervention-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-clinical-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <Syringe className="h-4 w-4 text-sky-200" aria-hidden="true" />
            <div>
              <h2
                id="intervention-modal-title"
                className="text-sm font-semibold"
              >
                Intervenções e Procedimentos Clínicos
              </h2>
              <p className="text-xs text-sky-200">
                Selecione cuidados e procedimentos seguros para o paciente
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de intervenções"
            className="rounded-md p-1 text-sky-100 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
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
              Carregando procedimentos...
            </div>
          ) : (
            <ul className="space-y-2.5">
              {interventions.map((item) => {
                const isPendingThis =
                  interventionMutation.isPending && pendingCode === item.code;
                const isPreselected = preselectedInterventionCode === item.code;

                return (
                  <li
                    key={item.id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                      isPreselected
                        ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20'
                        : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xs font-semibold text-slate-900">
                          {item.name}
                        </h3>
                        <span className="rounded bg-clinical-100 px-2 py-0.5 text-[10px] font-medium text-clinical-900">
                          {item.category}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {item.description}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {item.alreadyPerformed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Realizado
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={interventionMutation.isPending}
                          onClick={() => interventionMutation.mutate(item.code)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-clinical-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-clinical-800 disabled:opacity-60"
                        >
                          {isPendingThis ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Executando...
                            </>
                          ) : (
                            'Executar'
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

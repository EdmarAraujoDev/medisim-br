import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  FlaskConical,
  HeartPulse,
  ImageIcon,
  Loader2,
  X,
} from 'lucide-react';
import type {
  ExaminationCatalogItem,
  ExaminationCategory,
} from '@medisim/shared-types';
import {
  ApiError,
  fetchExaminationCatalog,
  requestExamination,
} from '../../services/api-client';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

interface ExaminationCatalogModalProps {
  sessionId: string;
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_META: Record<
  ExaminationCategory,
  { label: string; badgeClass: string }
> = {
  LABORATORY: {
    label: 'Laboratorial',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  IMAGING: {
    label: 'Imagem',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  CARDIOLOGY: {
    label: 'Cardiologia',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

function CategoryIcon({ category }: { category: ExaminationCategory }) {
  if (category === 'IMAGING') {
    return <ImageIcon className="h-4 w-4 text-indigo-700" aria-hidden="true" />;
  }
  if (category === 'CARDIOLOGY') {
    return <HeartPulse className="h-4 w-4 text-rose-700" aria-hidden="true" />;
  }
  return <FlaskConical className="h-4 w-4 text-clinical-700" aria-hidden="true" />;
}

export function ExaminationCatalogModal({
  sessionId,
  isOpen,
  onClose,
}: ExaminationCatalogModalProps) {
  const queryClient = useQueryClient();
  const setActiveRightTab = useClinicalUiStore(
    (state) => state.setActiveRightTab,
  );
  const setExamsFloatingOpen = useClinicalUiStore(
    (state) => state.setExamsFloatingOpen,
  );
  const [requestError, setRequestError] = useState<string | null>(null);
  const [pendingCode, setPendingCode] = useState<string | null>(null);

  const catalogQuery = useQuery({
    queryKey: ['examination-catalog', sessionId],
    queryFn: () => fetchExaminationCatalog(sessionId),
    enabled: isOpen,
  });

  const requestMutation = useMutation({
    mutationFn: (examinationCode: string) =>
      requestExamination(sessionId, { examinationCode }),
    onMutate: (examinationCode) => {
      setPendingCode(examinationCode);
      setRequestError(null);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['examination-catalog', sessionId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['examinations', sessionId],
        }),
        queryClient.invalidateQueries({ queryKey: ['session', sessionId] }),
      ]);
      setActiveRightTab('exames');
      setExamsFloatingOpen(true);
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        setRequestError(error.message);
        return;
      }
      setRequestError(
        error instanceof Error
          ? error.message
          : 'Erro ao solicitar exame complementar.',
      );
    },
    onSettled: () => {
      setPendingCode(null);
    },
  });

  if (!isOpen) {
    return null;
  }

  const catalog: ExaminationCatalogItem[] = catalogQuery.data ?? [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-catalog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-clinical-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="h-4 w-4 text-sky-200" aria-hidden="true" />
            <div>
              <h2 id="exam-catalog-title" className="text-sm font-semibold">
                Catálogo de Exames Complementares
              </h2>
              <p className="text-xs text-sky-200">
                Solicite exames disponíveis para o caso clínico atual
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar catálogo de exames"
            className="rounded-md p-1 text-sky-100 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {requestError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
            >
              {requestError}
            </div>
          ) : null}

          {catalogQuery.isLoading ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-600">
              <Loader2
                className="mr-2 h-4 w-4 animate-spin text-clinical-800"
                aria-hidden="true"
              />
              Carregando exames disponíveis...
            </div>
          ) : null}

          {catalogQuery.isError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-800"
            >
              Não foi possível carregar o catálogo de exames.
            </div>
          ) : null}

          {!catalogQuery.isLoading && !catalogQuery.isError ? (
            <ul className="space-y-2.5">
              {catalog.map((item) => {
                const category = CATEGORY_META[item.category];
                const isSubmittingThis =
                  requestMutation.isPending && pendingCode === item.code;

                return (
                  <li
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CategoryIcon category={item.category} />
                        <h3 className="text-xs font-semibold text-slate-900">
                          {item.name}
                        </h3>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${category.badgeClass}`}
                        >
                          {category.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {item.alreadyRequested ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Já solicitado
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={requestMutation.isPending}
                          onClick={() => requestMutation.mutate(item.code)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-clinical-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-clinical-800 disabled:opacity-60"
                        >
                          {isSubmittingThis ? (
                            <>
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                              Solicitando...
                            </>
                          ) : (
                            'Solicitar'
                          )}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
          <p className="text-[11px] text-slate-500">
            Os resultados aparecem na aba <strong>Exames</strong> do painel direito
            após o processamento.
          </p>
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

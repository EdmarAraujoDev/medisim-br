import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ClipboardList,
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
  return <FlaskConical className="h-4 w-4 text-cyan-700" aria-hidden="true" />;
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
  const preselectedExamCode = useClinicalUiStore(
    (state) => state.preselectedExamCode,
  );
  const showToast = useClinicalUiStore((state) => state.showToast);

  const [requestError, setRequestError] = useState<string | null>(null);
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [checkedCodes, setCheckedCodes] = useState<string[]>([]);
  const [isBatchPending, setIsBatchPending] = useState(false);

  const catalogQuery = useQuery({
    queryKey: ['examination-catalog', sessionId],
    queryFn: () => fetchExaminationCatalog(sessionId),
    enabled: isOpen,
  });

  useEffect(() => {
    if (isOpen && preselectedExamCode) {
      setCheckedCodes((prev) =>
        prev.includes(preselectedExamCode)
          ? prev
          : [...prev, preselectedExamCode],
      );
    }
  }, [isOpen, preselectedExamCode]);

  const requestMutation = useMutation({
    mutationFn: (examinationCode: string) =>
      requestExamination(sessionId, { examinationCode }),
    onMutate: (examinationCode) => {
      setPendingCode(examinationCode);
      setRequestError(null);
    },
    onSuccess: async (_res, code) => {
      setCheckedCodes((prev) => prev.filter((item) => item !== code));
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
          : 'Não foi possível solicitar o exame.',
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

  const toggleChecked = (code: string) => {
    setCheckedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleRequestSelected = async () => {
    const eligible = checkedCodes.filter((code) => {
      const item = catalog.find((c) => c.code === code);
      return item && !item.alreadyRequested;
    });
    if (eligible.length === 0) {
      return;
    }
    setIsBatchPending(true);
    setRequestError(null);
    try {
      for (const code of eligible) {
        await requestExamination(sessionId, { examinationCode: code });
      }
      setCheckedCodes([]);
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
      showToast(
        'success',
        `${eligible.length} exame(s) solicitado(s) com sucesso.`,
      );
    } catch (error: unknown) {
      setRequestError(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : 'Erro ao solicitar exames selecionados.',
      );
    } finally {
      setIsBatchPending(false);
    }
  };

  const categories: ExaminationCategory[] = [
    'LABORATORY',
    'IMAGING',
    'CARDIOLOGY',
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-catalog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    >
      {/* Prancheta Clínica Realista */}
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border-4 border-amber-900/35 bg-amber-950/15 p-2.5 pt-6 shadow-2xl">
        {/* Presilha metálica no topo */}
        <div
          aria-hidden="true"
          className="absolute top-1 left-1/2 flex h-6 w-36 -translate-x-1/2 items-center justify-center rounded-t-lg border border-slate-400 bg-gradient-to-b from-slate-200 to-slate-400 shadow-md"
        >
          <span className="h-1.5 w-16 rounded-full bg-slate-600/50" />
        </div>

        {/* Folha da Prancheta */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-inner">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <ClipboardList
                className="h-4.5 w-4.5 text-cyan-300"
                aria-hidden="true"
              />
              <div>
                <h2 id="exam-catalog-title" className="text-sm font-semibold">
                  Catálogo de Exames Complementares
                </h2>
                <p className="text-xs text-slate-300">
                  Prancheta de solicitação • Marque os exames ou solicite
                  individualmente
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar catálogo de exames"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {requestError ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                {requestError}
              </div>
            ) : null}

            {catalogQuery.isLoading ? (
              <div className="flex items-center justify-center py-8 text-xs text-slate-600">
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin text-blue-600"
                  aria-hidden="true"
                />
                Carregando prancheta de exames...
              </div>
            ) : null}

            {!catalogQuery.isLoading && !catalogQuery.isError
              ? categories.map((cat) => {
                  const items = catalog.filter((item) => item.category === cat);
                  if (items.length === 0) {
                    return null;
                  }
                  const meta = CATEGORY_META[cat];
                  return (
                    <section key={cat} className="space-y-2">
                      <h3 className="border-b border-slate-200 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        {meta.label}
                      </h3>
                      <ul className="space-y-2">
                        {items.map((item) => {
                          const isSubmittingThis =
                            requestMutation.isPending &&
                            pendingCode === item.code;
                          const isPreselected =
                            preselectedExamCode === item.code;
                          const isChecked = checkedCodes.includes(item.code);

                          return (
                            <li
                              key={item.id}
                              className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                                isPreselected
                                  ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20'
                                  : 'border-slate-200 bg-slate-50/70'
                              }`}
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                {!item.alreadyRequested ? (
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleChecked(item.code)}
                                    aria-label={`Selecionar ${item.name}`}
                                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                                  />
                                ) : null}
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <CategoryIcon category={item.category} />
                                    <span className="text-xs font-semibold text-slate-900">
                                      {item.name}
                                    </span>
                                    <span
                                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                                    >
                                      {meta.label}
                                    </span>
                                    {item.matchedAllergy ? (
                                      <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                        Alergia: {item.matchedAllergy}
                                      </span>
                                    ) : null}
                                  </div>
                                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                    {item.description}
                                  </p>
                                </div>
                              </div>

                              <div className="shrink-0">
                                {item.alreadyRequested ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                                    <CheckCircle2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    Já solicitado
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={
                                      requestMutation.isPending || isBatchPending
                                    }
                                    onClick={() =>
                                      requestMutation.mutate(item.code)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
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
                    </section>
                  );
                })
              : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
            <button
              type="button"
              disabled={
                checkedCodes.length === 0 ||
                isBatchPending ||
                requestMutation.isPending
              }
              onClick={handleRequestSelected}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-cyan-800 disabled:opacity-50"
            >
              {isBatchPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Solicitando...
                </>
              ) : (
                `Solicitar Selecionados (${checkedCodes.length})`
              )}
            </button>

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
    </div>
  );
}

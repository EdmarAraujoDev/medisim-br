import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Pill,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  MedicationCatalogItem,
  SessionDetail,
} from '@medisim/shared-types';
import {
  ApiError,
  administerMedication,
  fetchMedicationCatalog,
} from '../../services/api-client';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

interface MedicationModalProps {
  session: SessionDetail;
  isOpen: boolean;
  onClose: () => void;
}

const ROUTE_OPTIONS = ['VO', 'IV', 'IM', 'Tópica'] as const;

function normalizeRouteOption(route: string): string {
  const lower = route.toLowerCase();
  if (lower.includes('oral') || lower === 'vo') {
    return 'VO';
  }
  if (lower.includes('tópica') || lower.includes('topica')) {
    return 'Tópica';
  }
  if (lower === 'iv' || lower.includes('intraven')) {
    return 'IV';
  }
  if (lower === 'im' || lower.includes('intramusc')) {
    return 'IM';
  }
  return 'VO';
}

export function MedicationModal({
  session,
  isOpen,
  onClose,
}: MedicationModalProps) {
  const queryClient = useQueryClient();
  const showToast = useClinicalUiStore((state) => state.showToast);

  const preselectedCode = useClinicalUiStore(
    (state) => state.preselectedMedicationCode,
  );
  const openMedicationWithPreselect = useClinicalUiStore(
    (state) => state.openMedicationWithPreselect,
  );
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<string>('VO');
  const [checkPatient, setCheckPatient] = useState(true);
  const [checkAllergy, setCheckAllergy] = useState(true);
  const [checkRoute, setCheckRoute] = useState(true);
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

  const medications = catalogQuery.data ?? [];
  const activeMed: MedicationCatalogItem | undefined =
    medications.find((item) => item.code === selectedCode) ?? medications[0];

  useEffect(() => {
    if (isOpen && preselectedCode) {
      setSelectedCode(preselectedCode);
    }
  }, [isOpen, preselectedCode]);

  useEffect(() => {
    if (activeMed) {
      setSelectedRoute(normalizeRouteOption(activeMed.route));
    }
  }, [activeMed?.code, activeMed?.route]);

  const handleClose = () => {
    openMedicationWithPreselect(null);
    useClinicalUiStore.getState().setMedicationModalOpen(false);
    onClose();
  };

  const administerMutation = useMutation({
    mutationFn: ({
      medicationCode,
      route,
    }: {
      medicationCode: string;
      route?: string;
    }) => administerMedication(session.id, { medicationCode, selectedRoute: route }),
    onMutate: ({ medicationCode }) => {
      setPendingCode(medicationCode);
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
      const isAllergicReaction = Boolean(result.medication.matchedAllergy);
      const text = isAllergicReaction
        ? `ALERTA CRÍTICO: Reação anafilática após ${result.medication.name} (alergia: ${result.medication.matchedAllergy})!`
        : `Medicação administrada: ${result.medication.name}.`;
      setFeedback({ kind: isAllergicReaction ? 'error' : 'success', text });
      showToast(isAllergicReaction ? 'error' : 'success', text);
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
  const { vitalSigns } = session.currentState;
  const administeredEvents = session.events.filter(
    (event) => event.type === 'MEDICATION_ADMINISTERED',
  );
  const isChecklistComplete = checkPatient && checkAllergy && checkRoute;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="medication-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-600 text-white">
              <Pill className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="medication-modal-title" className="text-sm font-semibold">
                Estação de Medicação — Bandeja de Preparo e Prancheta MAR
              </h2>
              <p className="text-xs text-slate-300">
                Verificação determinística de alergias, via de administração e
                registro em prontuário
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar modal de medicação"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Corpo em 2 colunas: Esquerda (Bandeja de Preparo) | Direita (Prancheta MAR) */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1.15fr_0.95fr] lg:overflow-hidden">
          {/* ESQUERDA: BANDEJA DE PREPARO */}
          <div className="flex min-h-0 flex-col border-b border-slate-200 bg-slate-50/70 p-4 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                1. Bandeja de Preparo e Fármacos Disponíveis
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                {medications.length} itens no carro
              </span>
            </div>

            {feedback ? (
              <div
                role={feedback.kind === 'error' ? 'alert' : 'status'}
                className={`mb-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  feedback.kind === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                }`}
              >
                {feedback.text}
              </div>
            ) : null}

            {catalogQuery.isLoading ? (
              <div className="flex items-center justify-center py-8 text-xs text-slate-600">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-600" />
                Carregando bandeja de medicações...
              </div>
            ) : (
              <ul className="space-y-2">
                {medications.map((med) => {
                  const isSelected = activeMed?.code === med.code;
                  const hasAllergy = Boolean(med.matchedAllergy);
                  const isPendingThis =
                    administerMutation.isPending && pendingCode === med.code;

                  return (
                    <li
                      key={med.id}
                      onClick={() => setSelectedCode(med.code)}
                      className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                        isSelected
                          ? 'border-blue-500 bg-white ring-2 ring-blue-500/20 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-start">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-900">
                              {med.name}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              {med.presentation ?? med.dosage}
                            </span>
                            <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                              {med.route}
                            </span>
                            {hasAllergy ? (
                              <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                                <ShieldAlert className="h-3 w-3" />
                                Alergia: {med.matchedAllergy}
                              </span>
                            ) : !med.isSafeInScenario ? (
                              <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                Restrito no cenário
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                            {med.description}
                          </p>
                          {med.simulatedEffects?.summary ? (
                            <p className="mt-1 text-[10px] font-medium text-slate-500">
                              Efeito esperado: {med.simulatedEffects.summary}
                            </p>
                          ) : null}
                        </div>

                        <div
                          className="shrink-0"
                          onClick={(event) => event.stopPropagation()}
                        >
                          {med.alreadyAdministered ? (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800">
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Administrada
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={
                                administerMutation.isPending ||
                                !isChecklistComplete
                              }
                              onClick={() => {
                                setSelectedCode(med.code);
                                administerMutation.mutate({
                                  medicationCode: med.code,
                                  route: isSelected
                                    ? selectedRoute
                                    : normalizeRouteOption(med.route),
                                });
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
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
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Seleção de Via + Checklist de Segurança */}
            {activeMed ? (
              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Via de Administração (Selecionado: {activeMed.name})
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label="Selecionar via de administração"
                    className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5"
                  >
                    {ROUTE_OPTIONS.map((routeOpt) => {
                      const active = selectedRoute === routeOpt;
                      return (
                        <button
                          key={routeOpt}
                          type="button"
                          onClick={() => setSelectedRoute(routeOpt)}
                          aria-pressed={active}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {routeOpt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-100 pt-2.5">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <ClipboardCheck className="h-3.5 w-3.5 text-blue-600" />
                    Checklist Rápido de Segurança
                  </p>
                  <div className="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-3">
                    <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={checkPatient}
                        onChange={(e) => setCheckPatient(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600"
                      />
                      Paciente certo
                    </label>
                    <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={checkAllergy}
                        onChange={(e) => setCheckAllergy(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600"
                      />
                      Alergia conferida
                    </label>
                    <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={checkRoute}
                        onChange={(e) => setCheckRoute(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600"
                      />
                      Via e dose ({selectedRoute})
                    </label>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* DIREITA: PRANCHETA MAR */}
          <div className="flex min-h-0 flex-col bg-white p-4 lg:overflow-y-auto">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
              2. Prancheta MAR (Registro de Administração)
            </h3>

            {/* Cabeçalho fixo da Prancheta MAR */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    {session.patient.name}
                  </p>
                  <p className="tabular-nums text-[11px] text-slate-600">
                    {session.patient.age} anos • {session.patient.weightKg ?? 78}{' '}
                    kg • {session.patient.medicalRecordCode}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 tabular-nums text-[10px] font-semibold">
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-amber-300">
                    PA {vitalSigns.bloodPressureSystolic}/
                    {vitalSigns.bloodPressureDiastolic}
                  </span>
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-emerald-400">
                    FC {vitalSigns.heartRate}
                  </span>
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-cyan-300">
                    SpO₂ {vitalSigns.oxygenSaturation}%
                  </span>
                </div>
              </div>

              {allergies.length > 0 ? (
                <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <AlertTriangle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-bold">Alergias no Prontuário: </span>
                    <span className="font-semibold">
                      {allergies.join(' • ')}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Tabela de Histórico Administrado na Sessão */}
            <div className="mt-3 flex-1 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-900 text-white">
                    <th className="px-3 py-2 font-semibold">Horário</th>
                    <th className="px-3 py-2 font-semibold">Medicamento</th>
                    <th className="px-3 py-2 font-semibold">Dose / Via</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {administeredEvents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-6 text-center text-slate-500"
                      >
                        Nenhuma medicação registrada na prancheta MAR desta
                        sessão.
                      </td>
                    </tr>
                  ) : (
                    administeredEvents.map((event) => {
                      const payload = event.payload ?? {};
                      const name =
                        typeof payload.name === 'string'
                          ? payload.name
                          : event.description;
                      const dosage =
                        typeof payload.dosage === 'string'
                          ? payload.dosage
                          : '';
                      const route =
                        typeof payload.route === 'string' ? payload.route : '';

                      return (
                        <tr key={event.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2 tabular-nums text-slate-500">
                            {new Date(event.createdAt).toLocaleTimeString(
                              'pt-BR',
                              {
                                hour: '2-digit',
                                minute: '2-digit',
                              },
                            )}
                          </td>
                          <td className="px-3 py-2 font-semibold text-slate-900">
                            {name}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {[dosage, route].filter(Boolean).join(' • ') || '—'}
                          </td>
                          <td className="px-3 py-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" />
                              Aplicada
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

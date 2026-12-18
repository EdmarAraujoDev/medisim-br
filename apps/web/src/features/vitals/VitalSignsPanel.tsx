import { Suspense, lazy, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Clock,
  Droplets,
  FlaskConical,
  HeartPulse,
  Loader2,
  ShieldAlert,
  Stethoscope,
  Thermometer,
  Wind,
} from 'lucide-react';
import type {
  SessionDetail,
  SimulationStepPayload,
} from '@medisim/shared-types';
import {
  ApiError,
  fetchSimulationRules,
  triggerSimulationStep,
} from '../../services/api-client';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

const LazyExaminationViewer = lazy(
  () => import('../examinations/ExaminationViewer'),
);

interface VitalSignsPanelProps {
  session: SessionDetail;
}

export function VitalSignsPanel({ session }: VitalSignsPanelProps) {
  const queryClient = useQueryClient();
  const activeRightTab = useClinicalUiStore((state) => state.activeRightTab);
  const setActiveRightTab = useClinicalUiStore(
    (state) => state.setActiveRightTab,
  );
  const [simulationFeedback, setSimulationFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const rulesQuery = useQuery({
    queryKey: ['simulation-rules', session.id],
    queryFn: () => fetchSimulationRules(session.id),
    staleTime: 60_000,
  });

  const simulationMutation = useMutation({
    mutationFn: (payload: SimulationStepPayload) =>
      triggerSimulationStep(session.id, payload),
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
      setSimulationFeedback({ kind: 'success', text: result.appliedSummary });
      await queryClient.invalidateQueries({ queryKey: ['session', session.id] });
    },
    onError: (error: unknown) => {
      const text =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Não foi possível aplicar o evento clínico.';
      setSimulationFeedback({ kind: 'error', text });
    },
  });

  const {
    vitalSigns,
    consciousnessLevel,
    generalAppearance,
    clinicalStatus = 'Estável',
    evolutionNotes,
  } = session.currentState;

  const formattedTemp = vitalSigns.temperatureCelsius
    .toFixed(1)
    .replace('.', ',');

  const formattedTime = new Date(vitalSigns.recordedAt).toLocaleTimeString(
    'pt-BR',
    { hour: '2-digit', minute: '2-digit' },
  );

  const isAlertStatus = clinicalStatus.toLowerCase().includes('aten');

  const requestedExamCount = session.events.filter(
    (event) => event.type === 'EXAMINATION_REQUESTED',
  ).length;

  return (
    <aside
      aria-label="Sinais vitais e exames complementares"
      className="flex h-full min-h-0 flex-col border-t border-slate-200 bg-white lg:border-t-0 lg:border-l"
    >
      <div className="border-b border-slate-200 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {activeRightTab === 'vitais' ? (
              <HeartPulse
                className="h-4 w-4 text-clinical-800"
                aria-hidden="true"
              />
            ) : (
              <FlaskConical
                className="h-4 w-4 text-clinical-800"
                aria-hidden="true"
              />
            )}
            <h2 className="text-sm font-semibold text-clinical-900">
              {activeRightTab === 'vitais'
                ? 'Sinais Vitais e Evolução'
                : 'Exames Complementares'}
            </h2>
          </div>

          <span
            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
              isAlertStatus
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {clinicalStatus}
          </span>
        </div>

        <nav
          aria-label="Abas do painel clínico direito"
          className="mt-3 grid grid-cols-2 gap-1.5"
        >
          <button
            type="button"
            onClick={() => setActiveRightTab('vitais')}
            aria-pressed={activeRightTab === 'vitais'}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              activeRightTab === 'vitais'
                ? 'bg-clinical-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Sinais Vitais
          </button>
          <button
            type="button"
            onClick={() => setActiveRightTab('exames')}
            aria-pressed={activeRightTab === 'exames'}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              activeRightTab === 'exames'
                ? 'bg-clinical-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Exames ({requestedExamCount})
          </button>
        </nav>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {activeRightTab === 'vitais' ? (
          <>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Leitura determinística atual</span>
              <span>Atualizado: {formattedTime}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-slate-200 bg-clinical-50/70 p-3">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-medium">
                    Pressão Arterial
                  </span>
                  <Stethoscope
                    className="h-3.5 w-3.5 text-clinical-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 text-lg font-semibold text-clinical-900">
                  {vitalSigns.bloodPressureSystolic}/
                  {vitalSigns.bloodPressureDiastolic}
                </p>
                <p className="text-[11px] text-slate-500">mmHg</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-clinical-50/70 p-3">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-medium">
                    Freq. Cardíaca
                  </span>
                  <HeartPulse
                    className="h-3.5 w-3.5 text-clinical-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 text-lg font-semibold text-clinical-900">
                  {vitalSigns.heartRate}
                </p>
                <p className="text-[11px] text-slate-500">bpm</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-medium">Freq. Resp.</span>
                  <Wind
                    className="h-3.5 w-3.5 text-clinical-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 text-lg font-semibold text-clinical-900">
                  {vitalSigns.respiratoryRate}
                </p>
                <p className="text-[11px] text-slate-500">irpm</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-medium">Temperatura</span>
                  <Thermometer
                    className="h-3.5 w-3.5 text-clinical-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 text-lg font-semibold text-clinical-900">
                  {formattedTemp} °C
                </p>
                <p className="text-[11px] text-slate-500">Axilar</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-medium">Saturação O₂</span>
                  <Droplets
                    className="h-3.5 w-3.5 text-clinical-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 text-lg font-semibold text-clinical-900">
                  {vitalSigns.oxygenSaturation}%
                </p>
                <p className="text-[11px] text-slate-500">SpO₂ ar ambiente</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-medium">Escala de Dor</span>
                  <Activity
                    className="h-3.5 w-3.5 text-clinical-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 text-lg font-semibold text-clinical-900">
                  {vitalSigns.painScale}/10
                </p>
                <p className="text-[11px] text-slate-500">EVA</p>
              </div>
            </div>

            {/* Simulação temporal e intervenções clínicas permitidas */}
            <section className="space-y-2 rounded-lg border border-slate-200 bg-clinical-50/50 p-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-clinical-900">
                Conduta e Evolução Temporal
              </h3>

              {simulationFeedback ? (
                <p
                  role={simulationFeedback.kind === 'error' ? 'alert' : 'status'}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] ${
                    simulationFeedback.kind === 'error'
                      ? 'border border-red-200 bg-red-50 text-red-800'
                      : 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {simulationFeedback.text}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-1.5">
                {rulesQuery.data?.allowTimeProgression !== false ? (
                  <button
                    type="button"
                    disabled={simulationMutation.isPending}
                    onClick={() =>
                      simulationMutation.mutate({
                        event: { type: 'time_elapsed', minutes: 15 },
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-clinical-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-clinical-900 hover:bg-clinical-100 disabled:opacity-50"
                  >
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    Avançar +15 min
                  </button>
                ) : null}

                {rulesQuery.data?.allowedInterventions.map((intervention) => (
                  <button
                    key={intervention.code}
                    type="button"
                    disabled={simulationMutation.isPending}
                    title={intervention.description}
                    onClick={() =>
                      simulationMutation.mutate({
                        event: {
                          type: 'intervention',
                          interventionCode: intervention.code,
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-clinical-900 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-clinical-800 disabled:opacity-50"
                  >
                    {intervention.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Estado Geral e Consciência
              </h3>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                <p className="font-medium text-slate-900">
                  {consciousnessLevel}
                </p>
                <p className="mt-1">{generalAppearance}</p>
              </div>
            </section>

            <section className="space-y-1.5">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Evolução da Sessão
              </h3>
              <ul className="space-y-1.5">
                {evolutionNotes.map((note, index) => (
                  <li
                    key={`${index}-${note}`}
                    className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-700"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            </section>
          </>
        ) : (
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-8 text-xs text-slate-600">
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin text-clinical-800"
                  aria-hidden="true"
                />
                Carregando visualizador de exames...
              </div>
            }
          >
            <LazyExaminationViewer sessionId={session.id} />
          </Suspense>
        )}
      </div>
    </aside>
  );
}

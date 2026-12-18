import { Suspense, lazy, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Clock,
  FlaskConical,
  HeartPulse,
  Loader2,
  ShieldAlert,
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
  const isHrAlert = vitalSigns.heartRate >= 100 || vitalSigns.heartRate < 50;
  const isSpo2Alert = vitalSigns.oxygenSaturation < 94;
  const isBpAlert = vitalSigns.bloodPressureSystolic >= 140;
  const isTempAlert = vitalSigns.temperatureCelsius >= 37.8;

  const requestedExamCount = session.events.filter(
    (event) => event.type === 'EXAMINATION_REQUESTED',
  ).length;

  return (
    <aside
      aria-label="Sinais vitais e exames complementares"
      className="flex h-full min-h-0 flex-col border-t border-slate-200 bg-white lg:border-t-0 lg:border-l"
    >
      <div className="border-b border-slate-200 bg-slate-50/60 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {activeRightTab === 'vitais' ? (
              <HeartPulse
                className="h-4 w-4 text-blue-700"
                aria-hidden="true"
              />
            ) : (
              <FlaskConical
                className="h-4 w-4 text-blue-700"
                aria-hidden="true"
              />
            )}
            <h2 className="text-sm font-semibold text-slate-900">
              {activeRightTab === 'vitais'
                ? 'Monitor de Sinais Vitais'
                : 'Exames Complementares'}
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
              isAlertStatus
                ? 'border-amber-200 bg-amber-50 text-amber-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isAlertStatus ? 'bg-amber-500' : 'bg-emerald-600'
              }`}
            />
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
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all duration-150 ${
              activeRightTab === 'vitais'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Sinais Vitais
          </button>
          <button
            type="button"
            onClick={() => setActiveRightTab('exames')}
            aria-pressed={activeRightTab === 'exames'}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all duration-150 ${
              activeRightTab === 'exames'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Exames ({requestedExamCount})
          </button>
        </nav>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/40 p-4">
        {activeRightTab === 'vitais' ? (
          <>
            {/* Monitor Multiparamétrico Escuro */}
            <section
              aria-label="Monitor multiparamétrico"
              className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-800/90 bg-slate-900/90 px-3.5 py-2 text-[10px]">
                <span className="font-semibold tracking-wider text-slate-300 uppercase">
                  Leitura Contínua
                </span>
                <span className="tabular-nums text-slate-400">
                  Atualizado: {formattedTime}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-px bg-slate-800/70">
                {/* FC em verde */}
                <div className="bg-slate-950 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold tracking-wider text-emerald-400 uppercase">
                      FC
                    </span>
                    <span
                      title={isHrAlert ? 'Atenção' : 'Normal'}
                      className={`h-2 w-2 rounded-full ${
                        isHrAlert ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                    />
                  </div>
                  <p className="mt-1 tabular-nums text-2xl font-bold tracking-tight text-emerald-400">
                    {vitalSigns.heartRate}
                  </p>
                  <p className="text-[10px] text-slate-400">bpm</p>
                </div>

                {/* SpO2 em ciano */}
                <div className="bg-slate-950 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold tracking-wider text-cyan-400 uppercase">
                      SpO₂
                    </span>
                    <span
                      title={isSpo2Alert ? 'Atenção' : 'Normal'}
                      className={`h-2 w-2 rounded-full ${
                        isSpo2Alert ? 'bg-amber-500' : 'bg-cyan-400'
                      }`}
                    />
                  </div>
                  <p className="mt-1 tabular-nums text-2xl font-bold tracking-tight text-cyan-400">
                    {vitalSigns.oxygenSaturation}%
                  </p>
                  <p className="text-[10px] text-slate-400">ar ambiente</p>
                </div>

                {/* PA em âmbar/branco */}
                <div className="bg-slate-950 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold tracking-wider text-amber-400 uppercase">
                      PA
                    </span>
                    <span
                      title={isBpAlert ? 'Atenção' : 'Normal'}
                      className={`h-2 w-2 rounded-full ${
                        isBpAlert ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                    />
                  </div>
                  <p className="mt-1 tabular-nums text-xl font-bold tracking-tight text-white">
                    <span className="text-amber-300">
                      {vitalSigns.bloodPressureSystolic}
                    </span>
                    /{vitalSigns.bloodPressureDiastolic}
                  </p>
                  <p className="text-[10px] text-slate-400">mmHg</p>
                </div>

                {/* Temp em azul claro */}
                <div className="bg-slate-950 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold tracking-wider text-sky-300 uppercase">
                      TEMP
                    </span>
                    <span
                      title={isTempAlert ? 'Atenção' : 'Normal'}
                      className={`h-2 w-2 rounded-full ${
                        isTempAlert ? 'bg-amber-500' : 'bg-sky-400'
                      }`}
                    />
                  </div>
                  <p className="mt-1 tabular-nums text-xl font-bold tracking-tight text-sky-300">
                    {formattedTemp} °C
                  </p>
                  <p className="text-[10px] text-slate-400">axilar</p>
                </div>
              </div>

              {/* Barra inferior do monitor: FR e Dor (EVA) */}
              <div className="flex items-center justify-between border-t border-slate-800/90 bg-slate-900/70 px-3.5 py-2 text-[11px]">
                <span className="text-slate-300">
                  FR:{' '}
                  <strong className="tabular-nums text-white">
                    {vitalSigns.respiratoryRate}
                  </strong>{' '}
                  <span className="text-slate-400">irpm</span>
                </span>
                <span className="text-slate-300">
                  Dor (EVA):{' '}
                  <strong className="tabular-nums text-white">
                    {vitalSigns.painScale}/10
                  </strong>
                </span>
              </div>
            </section>

            {/* Simulação temporal e intervenções clínicas permitidas */}
            <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                  Conduta e Evolução Temporal
                </h3>
              </div>

              {simulationFeedback ? (
                <p
                  role={simulationFeedback.kind === 'error' ? 'alert' : 'status'}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    simulationFeedback.kind === 'error'
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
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
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900 disabled:opacity-50"
                  >
                    <Clock className="h-3 w-3 text-blue-600" aria-hidden="true" />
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
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                  >
                    {intervention.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Estado Geral e Consciência
              </h3>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-700 shadow-2xs">
                <p className="font-semibold text-slate-900">
                  {consciousnessLevel}
                </p>
                <p className="mt-1 text-slate-600">{generalAppearance}</p>
              </div>
            </section>

            <section className="space-y-1.5">
              <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <ShieldAlert className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Evolução Clínica
              </h3>
              <ul className="space-y-2">
                {evolutionNotes.map((note, index) => (
                  <li
                    key={`${index}-${note}`}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 shadow-2xs"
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
                  className="mr-2 h-4 w-4 animate-spin text-blue-600"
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

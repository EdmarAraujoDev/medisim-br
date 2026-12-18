import { Suspense, lazy } from 'react';
import {
  Activity,
  Droplets,
  FlaskConical,
  HeartPulse,
  Loader2,
  Stethoscope,
  Thermometer,
  Wind,
} from 'lucide-react';
import type { SessionDetail } from '@medisim/shared-types';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

const LazyExaminationViewer = lazy(
  () => import('../examinations/ExaminationViewer'),
);

interface VitalSignsPanelProps {
  session: SessionDetail;
}

export function VitalSignsPanel({ session }: VitalSignsPanelProps) {
  const activeRightTab = useClinicalUiStore((state) => state.activeRightTab);
  const setActiveRightTab = useClinicalUiStore(
    (state) => state.setActiveRightTab,
  );

  const { vitalSigns, consciousnessLevel, generalAppearance, evolutionNotes } =
    session.currentState;

  const formattedTemp = vitalSigns.temperatureCelsius
    .toFixed(1)
    .replace('.', ',');

  const requestedExamCount = session.events.filter(
    (event) => event.type === 'EXAMINATION_REQUESTED',
  ).length;

  return (
    <aside
      aria-label="Sinais vitais e exames complementares"
      className="flex h-full min-h-0 flex-col border-t border-slate-200 bg-white lg:border-t-0 lg:border-l"
    >
      <div className="border-b border-slate-200 px-4 py-3">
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
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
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

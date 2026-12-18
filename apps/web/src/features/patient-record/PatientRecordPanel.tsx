import type { ComponentType } from 'react';
import {
  Activity,
  AlertTriangle,
  ClipboardList,
  FileText,
  FlaskConical,
  History,
  Pill,
  ShieldAlert,
  UserRound,
  X,
} from 'lucide-react';
import {
  BODY_REGION_LABELS,
  type Finding,
  type PatientSex,
  type SessionDetail,
} from '@medisim/shared-types';
import {
  type RecordTabId,
  useClinicalUiStore,
} from '../../stores/clinical-ui.store';
import { ExaminationViewer } from '../examinations/ExaminationViewer';

interface PatientRecordPanelProps {
  session: SessionDetail;
}

const SEX_LABELS: Record<PatientSex, string> = {
  MASCULINO: 'Masculino',
  FEMININO: 'Feminino',
  OUTRO: 'Outro',
};

const BINDER_TABS: Array<{
  id: RecordTabId;
  label: string;
  icon: ComponentType<{ className?: string }>;
  activeClass: string;
  idleClass: string;
}> = [
  {
    id: 'identificacao',
    label: 'Identificação',
    icon: UserRound,
    activeClass: 'bg-blue-600 text-white border-blue-600 shadow-sm',
    idleClass: 'bg-blue-50/70 text-blue-900 border-blue-200 hover:bg-blue-100',
  },
  {
    id: 'historico',
    label: 'Histórico',
    icon: History,
    activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-sm',
    idleClass:
      'bg-indigo-50/70 text-indigo-900 border-indigo-200 hover:bg-indigo-100',
  },
  {
    id: 'sinais_vitais',
    label: 'Sinais Vitais',
    icon: Activity,
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
    idleClass:
      'bg-emerald-50/70 text-emerald-900 border-emerald-200 hover:bg-emerald-100',
  },
  {
    id: 'prescricoes',
    label: 'Prescrições',
    icon: Pill,
    activeClass: 'bg-amber-600 text-white border-amber-600 shadow-sm',
    idleClass:
      'bg-amber-50/70 text-amber-900 border-amber-200 hover:bg-amber-100',
  },
  {
    id: 'exames',
    label: 'Exames',
    icon: FlaskConical,
    activeClass: 'bg-cyan-600 text-white border-cyan-600 shadow-sm',
    idleClass: 'bg-cyan-50/70 text-cyan-900 border-cyan-200 hover:bg-cyan-100',
  },
  {
    id: 'achados',
    label: 'Achados',
    icon: ClipboardList,
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-sm',
    idleClass: 'bg-rose-50/70 text-rose-900 border-rose-200 hover:bg-rose-100',
  },
];

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function FindingCard({ finding }: { finding: Finding }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs shadow-2xs">
      <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <span className="inline-flex items-center rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-800 ring-1 ring-rose-600/15">
          {BODY_REGION_LABELS[finding.bodyRegion]}
        </span>
        <time className="tabular-nums text-[11px] text-slate-500">
          {formatDateTime(finding.createdAt)}
        </time>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-1 text-slate-700">
        <dt className="font-medium text-slate-500">Localização</dt>
        <dd className="font-medium text-slate-900">{finding.location}</dd>

        <dt className="font-medium text-slate-500">Tamanho</dt>
        <dd className="tabular-nums text-slate-800">{finding.size}</dd>

        <dt className="font-medium text-slate-500">Cor</dt>
        <dd className="text-slate-800">{finding.color}</dd>

        <dt className="font-medium text-slate-500">Formato</dt>
        <dd className="text-slate-800">{finding.shape}</dd>

        <dt className="font-medium text-slate-500">Superfície</dt>
        <dd className="text-slate-800">{finding.surface}</dd>
      </dl>
      <div className="mt-2.5 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 text-slate-700">
        <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Observação clínica
        </span>
        <p className="mt-0.5 leading-relaxed">{finding.observation}</p>
      </div>
    </article>
  );
}

export function PatientRecordPanel({ session }: PatientRecordPanelProps) {
  const isProntuarioOpen = useClinicalUiStore(
    (state) => state.isProntuarioOpen,
  );
  const setProntuarioOpen = useClinicalUiStore(
    (state) => state.setProntuarioOpen,
  );
  const activeTab = useClinicalUiStore((state) => state.activeRecordTab);
  const setActiveTab = useClinicalUiStore((state) => state.setActiveRecordTab);
  const setMedicationModalOpen = useClinicalUiStore(
    (state) => state.setMedicationModalOpen,
  );
  const setExamsFloatingOpen = useClinicalUiStore(
    (state) => state.setExamsFloatingOpen,
  );
  const setFindingsFloatingOpen = useClinicalUiStore(
    (state) => state.setFindingsFloatingOpen,
  );

  if (!isProntuarioOpen) {
    return null;
  }

  const { patient, scenario, findings, currentState, events } = session;
  const record = patient.record;
  const medicationEvents = events.filter(
    (event) => event.type === 'MEDICATION_ADMINISTERED',
  );
  const interventionEvents = events.filter(
    (event) => event.type === 'INTERVENTION_PERFORMED',
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fichário do prontuário do paciente"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Cabeçalho do Fichário */}
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <FileText className="h-4.5 w-4.5 text-sky-300" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold">
                Prontuário Clínico — {patient.name}
              </h2>
              <p className="tabular-nums text-[11px] text-slate-300">
                {patient.age} anos • {SEX_LABELS[patient.sex]} •{' '}
                {patient.weightKg ?? 78} kg • {patient.medicalRecordCode}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setProntuarioOpen(false)}
            aria-label="Fechar prontuário"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Abas Coloridas do Fichário */}
        <nav
          aria-label="Abas do prontuário"
          className="flex flex-wrap gap-1.5 border-b border-slate-200 bg-slate-50 px-5 py-3"
        >
          {BINDER_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                  isActive ? tab.activeClass : tab.idleClass
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
                {tab.id === 'achados' ? (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 py-0.2 tabular-nums text-[10px] ${
                      isActive ? 'bg-white/25 text-white' : 'bg-white text-rose-800'
                    }`}
                  >
                    {findings.length}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Conteúdo da Aba Selecionada */}
        <div className="flex-1 overflow-y-auto bg-slate-50/50 p-5">
          {activeTab === 'identificacao' ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-900 text-white">
                  <UserRound className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {patient.name}
                  </p>
                  <p className="tabular-nums text-xs text-slate-600">
                    {patient.age} anos • {SEX_LABELS[patient.sex]} •{' '}
                    {patient.weightKg ?? 78} kg
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-blue-700">
                    Prontuário {patient.medicalRecordCode} • Caso 100% fictício
                  </p>
                </div>
              </div>

              <section className="space-y-1.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Queixa Principal
                </h3>
                <p className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-800 shadow-2xs">
                  {record?.chiefComplaint ?? 'Não informada.'}
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Cenário Clínico
                </h3>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <p className="text-xs font-semibold text-slate-900">
                    {scenario.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {scenario.description}
                  </p>
                </div>
              </section>
            </div>
          ) : null}

          {activeTab === 'historico' ? (
            <div className="space-y-4">
              <section className="space-y-1.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  História Clínica Atual e Antecedentes
                </h3>
                <p className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-800 shadow-2xs">
                  {record?.clinicalHistory ?? 'Sem histórico registrado.'}
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-600">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Alergias Registradas
                </h3>
                {record && record.allergies.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {record.allergies.map((allergy) => (
                      <span
                        key={allergy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        {allergy}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Nenhuma alergia relatada.
                  </p>
                )}
              </section>

              {record?.notes ? (
                <section className="space-y-1.5">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Observações de Admissão
                  </h3>
                  <p className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-700 shadow-2xs">
                    {record.notes}
                  </p>
                </section>
              ) : null}
            </div>
          ) : null}

          {activeTab === 'sinais_vitais' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <VitalTile
                  label="Pressão Arterial"
                  value={`${currentState.vitalSigns.bloodPressureSystolic}/${currentState.vitalSigns.bloodPressureDiastolic} mmHg`}
                />
                <VitalTile
                  label="Frequência Cardíaca"
                  value={`${currentState.vitalSigns.heartRate} bpm`}
                />
                <VitalTile
                  label="Saturação (SpO₂)"
                  value={`${currentState.vitalSigns.oxygenSaturation}%`}
                />
                <VitalTile
                  label="Freq. Respiratória"
                  value={`${currentState.vitalSigns.respiratoryRate} irpm`}
                />
                <VitalTile
                  label="Temperatura"
                  value={`${currentState.vitalSigns.temperatureCelsius.toFixed(1).replace('.', ',')} °C`}
                />
                <VitalTile
                  label="Dor (EVA)"
                  value={`${currentState.vitalSigns.painScale}/10`}
                />
              </div>

              <section className="space-y-1.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Evolução Clínica da Sessão
                </h3>
                <ul className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-700">
                  {currentState.evolutionNotes.map((note, idx) => (
                    <li key={`${note}-${idx}`} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span className="leading-relaxed">{note}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          ) : null}

          {activeTab === 'prescricoes' ? (
            <div className="space-y-4">
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    Medicações Habituais
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setProntuarioOpen(false);
                      setMedicationModalOpen(true);
                    }}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-700"
                  >
                    Abrir Estação MAR
                  </button>
                </div>
                <ul className="space-y-2">
                  {(record?.medications ?? []).map((med) => (
                    <li
                      key={med}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800"
                    >
                      {med}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Administradas nesta Sessão ({medicationEvents.length})
                </h3>
                {medicationEvents.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-xs text-slate-500">
                    Nenhuma medicação administrada até o momento.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {medicationEvents.map((event) => (
                      <li
                        key={event.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-950"
                      >
                        <span>{event.description}</span>
                        <time className="shrink-0 tabular-nums text-[11px] text-emerald-700">
                          {formatDateTime(event.createdAt)}
                        </time>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {interventionEvents.length > 0 ? (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    Intervenções Executadas ({interventionEvents.length})
                  </h3>
                  <ul className="space-y-2">
                    {interventionEvents.map((event) => (
                      <li
                        key={event.id}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800"
                      >
                        {event.description}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          ) : null}

          {activeTab === 'exames' ? (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setProntuarioOpen(false);
                    setExamsFloatingOpen(true);
                  }}
                  className="rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700"
                >
                  Fixar no Cartão Flutuante Direito
                </button>
              </div>
              <ExaminationViewer sessionId={session.id} />
            </div>
          ) : null}

          {activeTab === 'achados' ? (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setProntuarioOpen(false);
                    setFindingsFloatingOpen(true);
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Fixar no Cartão Flutuante Direito
                </button>
              </div>

              {findings.length > 0 ? (
                findings.map((finding) => (
                  <FindingCard key={finding.id} finding={finding} />
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center">
                  <p className="text-xs font-semibold text-slate-800">
                    Nenhum achado registrado nesta sessão
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Clique em uma região anatômica na cena 3D ou no hotspot (+)
                    da lesão para registrar um achado clínico.
                  </p>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function VitalTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </span>
      <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
        {value}
      </p>
    </div>
  );
}

import {
  AlertTriangle,
  ClipboardList,
  FileText,
  Pill,
  UserRound,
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

interface PatientRecordPanelProps {
  session: SessionDetail;
}

const SEX_LABELS: Record<PatientSex, string> = {
  MASCULINO: 'Masculino',
  FEMININO: 'Feminino',
  OUTRO: 'Outro',
};

const TABS: Array<{ id: RecordTabId; label: string }> = [
  { id: 'identificacao', label: 'Identificação' },
  { id: 'historico', label: 'Histórico' },
  { id: 'alergias_medicacoes', label: 'Alergias/Medicações' },
  { id: 'achados', label: 'Achados Registrados' },
];

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function FindingCard({ finding }: { finding: Finding }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-semibold text-clinical-900">
          {BODY_REGION_LABELS[finding.bodyRegion]}
        </span>
        <span className="text-[11px] text-slate-500">
          {formatDateTime(finding.createdAt)}
        </span>
      </div>
      <dl className="space-y-1 text-slate-700">
        <div>
          <dt className="inline font-medium text-slate-900">Localização: </dt>
          <dd className="inline">{finding.location}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-slate-900">Tamanho: </dt>
          <dd className="inline">{finding.size}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-slate-900">Cor: </dt>
          <dd className="inline">{finding.color}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-slate-900">Formato: </dt>
          <dd className="inline">{finding.shape}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-slate-900">Superfície: </dt>
          <dd className="inline">{finding.surface}</dd>
        </div>
        <div className="pt-1 text-slate-600">
          <dt className="font-medium text-slate-900">Observação:</dt>
          <dd className="mt-0.5 leading-relaxed">{finding.observation}</dd>
        </div>
      </dl>
    </article>
  );
}

export function PatientRecordPanel({ session }: PatientRecordPanelProps) {
  const activeTab = useClinicalUiStore((state) => state.activeRecordTab);
  const setActiveTab = useClinicalUiStore((state) => state.setActiveRecordTab);

  const { patient, scenario, findings } = session;
  const record = patient.record;

  return (
    <aside
      aria-label="Prontuário do paciente"
      className="flex h-full min-h-0 flex-col border-b border-slate-200 bg-white lg:border-r lg:border-b-0"
    >
      <div className="border-b border-slate-200 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-clinical-800" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-clinical-900">
              Prontuário Eletrônico
            </h2>
          </div>
          <span className="rounded bg-clinical-50 px-2 py-0.5 text-[11px] font-medium text-clinical-800">
            {patient.medicalRecordCode}
          </span>
        </div>

        <nav
          aria-label="Abas do prontuário"
          className="mt-3 grid grid-cols-2 gap-1.5"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const countBadge =
              tab.id === 'achados' ? ` (${findings.length})` : '';

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={isActive}
                className={`rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-clinical-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
                {countBadge}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'identificacao' ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-clinical-50/70 p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clinical-900 text-white">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">
                  {patient.name}
                </p>
                <p className="text-xs text-slate-600">
                  {patient.age} anos • {SEX_LABELS[patient.sex]}
                </p>
                <p className="mt-1 text-[11px] font-medium text-clinical-700">
                  Prontuário {patient.medicalRecordCode}
                </p>
              </div>
            </div>

            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Queixa Principal
              </h3>
              <p className="rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-800">
                {record?.chiefComplaint ?? 'Não informada.'}
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Cenário Clínico
              </h3>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold text-clinical-900">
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
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                História Clínica Atual e Antecedentes
              </h3>
              <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800">
                {record?.clinicalHistory ?? 'Sem histórico registrado.'}
              </p>
            </section>

            {record?.notes ? (
              <section className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Observações de Admissão
                </h3>
                <p className="rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
                  {record.notes}
                </p>
              </section>
            ) : null}
          </div>
        ) : null}

        {activeTab === 'alergias_medicacoes' ? (
          <div className="space-y-4">
            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Alergias Conhecidas
              </h3>
              {record && record.allergies.length > 0 ? (
                <ul className="space-y-1.5">
                  {record.allergies.map((allergy) => (
                    <li
                      key={allergy}
                      className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950"
                    >
                      {allergy}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  Nenhuma alergia relatada.
                </p>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-clinical-800">
                <Pill className="h-3.5 w-3.5" aria-hidden="true" />
                Medicações em Uso
              </h3>
              {record && record.medications.length > 0 ? (
                <ul className="space-y-1.5">
                  {record.medications.map((medication) => (
                    <li
                      key={medication}
                      className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800"
                    >
                      {medication}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  Nenhuma medicação em uso registrada.
                </p>
              )}
            </section>
          </div>
        ) : null}

        {activeTab === 'achados' ? (
          <div className="space-y-3">
            {findings.length > 0 ? (
              findings.map((finding) => (
                <FindingCard key={finding.id} finding={finding} />
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
                <ClipboardList
                  className="mx-auto h-6 w-6 text-slate-400"
                  aria-hidden="true"
                />
                <p className="mt-2 text-xs font-medium text-slate-700">
                  Nenhum achado clínico registrado nesta sessão.
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Os achados registrados durante o exame físico aparecerão aqui e
                  serão mantidos após recarregar a página.
                </p>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </aside>
  );
}

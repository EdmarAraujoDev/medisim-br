import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Loader2,
  RotateCcw,
  X,
} from 'lucide-react';
import { fetchEvaluationReport } from '../../services/api-client';
import { clearStoredSessionId } from '../../services/session-storage';

interface EvaluationReportModalProps {
  sessionId: string;
  isOpen: boolean;
  onClose: () => void;
}

const STATUS_BADGE: Record<
  'full' | 'partial' | 'missed',
  { label: string; className: string }
> = {
  full: {
    label: 'Completo',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  partial: {
    label: 'Parcial',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  missed: {
    label: 'Pendente',
    className: 'border-red-200 bg-red-50 text-red-800',
  },
};

export function EvaluationReportModal({
  sessionId,
  isOpen,
  onClose,
}: EvaluationReportModalProps) {
  const reportQuery = useQuery({
    queryKey: ['evaluation-report', sessionId],
    queryFn: () => fetchEvaluationReport(sessionId),
    enabled: isOpen,
  });

  if (!isOpen) {
    return null;
  }

  const handleRestartSimulation = () => {
    clearStoredSessionId();
    window.location.reload();
  };

  const report = reportQuery.data;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="evaluation-report-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-clinical-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <div>
              <h2
                id="evaluation-report-title"
                className="text-sm font-semibold"
              >
                Relatório Final e Avaliação Clínica
              </h2>
              <p className="text-xs text-sky-200">
                Pontuação determinística baseada nos eventos registrados na sessão
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar relatório final"
            className="rounded-md p-1 text-sky-100 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {reportQuery.isLoading ? (
            <div className="flex items-center justify-center py-12 text-xs text-slate-600">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-clinical-800" />
              Calculando avaliação da sessão...
            </div>
          ) : null}

          {reportQuery.isError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-800"
            >
              Não foi possível gerar o relatório de avaliação.
            </div>
          ) : null}

          {report ? (
            <>
              {report.isDeceased ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-950"
                >
                  <p className="font-bold uppercase tracking-wider text-rose-800">
                    Relatório de Óbito Educacional
                  </p>
                  {report.causeOfDeath ? (
                    <p className="mt-1.5">
                      <strong>Causa determinante:</strong> {report.causeOfDeath}
                    </p>
                  ) : null}
                  {report.recommendedRescueAction ? (
                    <p className="mt-1.5 leading-relaxed">
                      <strong>Conduta recomendada na deterioração:</strong>{' '}
                      {report.recommendedRescueAction}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Resumo da Pontuação */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-clinical-200 bg-clinical-50 p-4">
                <div>
                  <p className="text-xs font-medium text-clinical-700">
                    Desempenho Geral na Simulação
                  </p>
                  <p className="mt-1 text-2xl font-bold text-clinical-900">
                    {report.totalScore} / {report.maxScore} pontos (
                    {report.percentage}%)
                  </p>
                  {report.primaryDiagnosis ? (
                    <p className="mt-1 text-xs text-slate-700">
                      <strong>Hipótese registrada:</strong>{' '}
                      {report.primaryDiagnosis}
                      {report.dischargeDecision
                        ? ` • Decisão: ${report.dischargeDecision}`
                        : ''}
                    </p>
                  ) : null}
                </div>
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-clinical-900 text-lg font-bold text-white shadow-sm">
                  {report.percentage}%
                </div>
              </div>

              {/* Tabela de Pontuações */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Tabela de Pontuações por Competência
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                        <th className="px-3 py-2 font-semibold">Categoria</th>
                        <th className="px-3 py-2 font-semibold">Critério</th>
                        <th className="px-3 py-2 font-semibold">Pontuação</th>
                        <th className="px-3 py-2 font-semibold">Status</th>
                        <th className="px-3 py-2 font-semibold">Detalhes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {report.breakdown.map((row) => {
                        const badge = STATUS_BADGE[row.status];
                        return (
                          <tr key={row.category}>
                            <td className="px-3 py-2.5 font-semibold text-clinical-900">
                              {row.category}
                            </td>
                            <td className="px-3 py-2.5 text-slate-700">
                              {row.label}
                            </td>
                            <td className="px-3 py-2.5 font-semibold text-slate-900">
                              {row.pointsEarned}/{row.maxPoints}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-[11px] text-slate-600">
                              {row.details}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Acertos e Omissões */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <section className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Acertos ({report.strengths.length})
                  </h3>
                  {report.strengths.length > 0 ? (
                    <ul className="mt-2 space-y-1.5 text-xs text-emerald-950">
                      {report.strengths.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-slate-600">
                      Nenhum acerto registrado ainda.
                    </p>
                  )}
                </section>

                <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    Omissões e Pontos de Melhoria ({report.omissions.length})
                  </h3>
                  {report.omissions.length > 0 ? (
                    <ul className="mt-2 space-y-1.5 text-xs text-amber-950">
                      {report.omissions.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-emerald-800">
                      Nenhuma omissão crítica identificada.
                    </p>
                  )}
                </section>
              </div>

              {report.unnecessaryExams.length > 0 ? (
                <section className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-rose-900">
                    <FlaskConical className="h-4 w-4" aria-hidden="true" />
                    Exames Desnecessários Solicitados (
                    {report.unnecessaryExams.length})
                  </h3>
                  <ul className="mt-2 space-y-1 text-xs text-rose-950">
                    {report.unnecessaryExams.map((exam) => (
                      <li key={exam}>• {exam}</li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {/* Aprendizados */}
              <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-clinical-900">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  Principais Aprendizados do Caso
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                  {report.learningPoints.map((point) => (
                    <li key={point}>• {point}</li>
                  ))}
                </ul>
              </section>
            </>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={handleRestartSimulation}
            className="inline-flex items-center gap-1.5 rounded-lg border border-clinical-300 bg-white px-4 py-2 text-xs font-semibold text-clinical-900 hover:bg-clinical-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Iniciar Nova Simulação
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-clinical-900 px-4 py-2 text-xs font-semibold text-white hover:bg-clinical-800"
          >
            Voltar ao Prontuário
          </button>
        </div>
      </div>
    </div>
  );
}

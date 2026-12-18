import { type FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, Loader2, X } from 'lucide-react';
import type { DischargeDecision } from '@medisim/shared-types';
import { diagnosisSchema, dischargeSchema } from '@medisim/validators';
import {
  ApiError,
  dischargeSession,
  saveDiagnosis,
} from '../../services/api-client';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

interface DiagnosisDischargeModalProps {
  sessionId: string;
  isOpen: boolean;
  onClose: () => void;
}

const DISCHARGE_OPTIONS: Array<{
  value: DischargeDecision;
  label: string;
  hint: string;
}> = [
  {
    value: 'OBSERVAR',
    label: 'Observar',
    hint: 'Manter em observação na unidade com reavaliação seriada.',
  },
  {
    value: 'INTERNAR',
    label: 'Internar',
    hint: 'Indicar internação hospitalar para suporte contínuo.',
  },
  {
    value: 'TRANSFERIR',
    label: 'Transferir',
    hint: 'Transferir para unidade de maior complexidade.',
  },
  {
    value: 'ENCAMINHAR',
    label: 'Encaminhar',
    hint: 'Encaminhar para seguimento ambulatorial especializado.',
  },
  {
    value: 'ALTA',
    label: 'Alta',
    hint: 'Alta clínica com orientações e retorno se sinais de alarme.',
  },
];

export function DiagnosisDischargeModal({
  sessionId,
  isOpen,
  onClose,
}: DiagnosisDischargeModalProps) {
  const queryClient = useQueryClient();
  const setEvaluationReportOpen = useClinicalUiStore(
    (state) => state.setEvaluationReportOpen,
  );

  const [primaryDiagnosis, setPrimaryDiagnosis] = useState('');
  const [differentialsText, setDifferentialsText] = useState('');
  const [justification, setJustification] = useState('');
  const [decision, setDecision] = useState<DischargeDecision>('ENCAMINHAR');
  const [dischargeNotes, setDischargeNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submitMutation = useMutation({
    mutationFn: async (params: {
      primaryDiagnosis: string;
      differentialDiagnoses: string[];
      justification: string;
      decision: DischargeDecision;
      dischargeNotes: string;
    }) => {
      await saveDiagnosis(sessionId, {
        primaryDiagnosis: params.primaryDiagnosis,
        differentialDiagnoses: params.differentialDiagnoses,
        justification: params.justification,
      });
      await dischargeSession(sessionId, {
        decision: params.decision,
        dischargeNotes: params.dischargeNotes,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
      await queryClient.invalidateQueries({
        queryKey: ['evaluation-report', sessionId],
      });
      onClose();
      setEvaluationReportOpen(true);
    },
    onError: (error: unknown) => {
      setSubmitError(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : 'Erro ao registrar diagnóstico e encerramento.',
      );
    },
  });

  if (!isOpen) {
    return null;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const differentialDiagnoses = differentialsText
      .split(/[,;\n]/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    const parsedDiagnosis = diagnosisSchema.safeParse({
      primaryDiagnosis,
      differentialDiagnoses,
      justification,
    });
    const parsedDischarge = dischargeSchema.safeParse({
      decision,
      dischargeNotes,
    });

    const nextErrors: Record<string, string> = {};
    if (!parsedDiagnosis.success) {
      for (const issue of parsedDiagnosis.error.issues) {
        const key = String(issue.path[0] ?? 'primaryDiagnosis');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
    }
    if (!parsedDischarge.success) {
      for (const issue of parsedDischarge.error.issues) {
        const key = String(issue.path[0] ?? 'dischargeNotes');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
    }

    if (Object.keys(nextErrors).length > 0 || !parsedDiagnosis.success || !parsedDischarge.success) {
      setFieldErrors(nextErrors);
      return;
    }

    submitMutation.mutate({
      ...parsedDiagnosis.data,
      ...parsedDischarge.data,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="diagnosis-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-clinical-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="h-4 w-4 text-sky-200" aria-hidden="true" />
            <div>
              <h2 id="diagnosis-modal-title" className="text-sm font-semibold">
                Diagnóstico e Encerramento do Caso
              </h2>
              <p className="text-xs text-sky-200">
                Registre a hipótese diagnóstica e a conduta final
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar diagnóstico e encerramento"
            className="rounded-md p-1 text-sky-100 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {submitError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
            >
              {submitError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="diag-primary"
              className="block text-xs font-semibold text-slate-800"
            >
              Hipótese Diagnóstica Principal *
            </label>
            <input
              id="diag-primary"
              type="text"
              value={primaryDiagnosis}
              onChange={(e) => setPrimaryDiagnosis(e.target.value)}
              placeholder="Ex.: Dermatite / ceratose actínica em placa no antebraço direito"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none"
            />
            {fieldErrors.primaryDiagnosis ? (
              <p className="mt-1 text-[11px] text-red-600">
                {fieldErrors.primaryDiagnosis}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="diag-diff"
              className="block text-xs font-semibold text-slate-800"
            >
              Diagnósticos Diferenciais (separados por vírgula)
            </label>
            <input
              id="diag-diff"
              type="text"
              value={differentialsText}
              onChange={(e) => setDifferentialsText(e.target.value)}
              placeholder="Ex.: Psoríase em placa, Eczema numular, Carcinoma basocelular superficial"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="diag-justification"
              className="block text-xs font-semibold text-slate-800"
            >
              Justificativa Clínica *
            </label>
            <textarea
              id="diag-justification"
              rows={3}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Correlacione achados da inspeção, exposição solar, sintomas relatados e sinais vitais..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none"
            />
            {fieldErrors.justification ? (
              <p className="mt-1 text-[11px] text-red-600">
                {fieldErrors.justification}
              </p>
            ) : null}
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-800">
              Decisão Final *
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {DISCHARGE_OPTIONS.map((opt) => {
                const selected = decision === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDecision(opt.value)}
                    title={opt.hint}
                    aria-pressed={selected}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-clinical-900 bg-clinical-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="discharge-notes"
              className="block text-xs font-semibold text-slate-800"
            >
              Conduta e Orientações Finais *
            </label>
            <textarea
              id="discharge-notes"
              rows={2}
              value={dischargeNotes}
              onChange={(e) => setDischargeNotes(e.target.value)}
              placeholder="Ex.: Encaminhar à dermatologia ambulatorial para dermatoscopia, orientar fotoproteção e retorno se sangramento."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none"
            />
            {fieldErrors.dischargeNotes ? (
              <p className="mt-1 text-[11px] text-red-600">
                {fieldErrors.dischargeNotes}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-clinical-900 px-4 py-2 text-xs font-semibold text-white hover:bg-clinical-800 disabled:opacity-60"
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Finalizando...
                </>
              ) : (
                'Concluir Atendimento e Gerar Relatório'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

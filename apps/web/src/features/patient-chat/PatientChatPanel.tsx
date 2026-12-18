import { type FormEvent, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import {
  BODY_REGION_LABELS,
  type ReportedSymptom,
  type SessionDetail,
  type SessionEvent,
} from '@medisim/shared-types';
import { askQuestionSchema } from '@medisim/validators';
import { ApiError, askPatientQuestion } from '../../services/api-client';

interface PatientChatPanelProps {
  session: SessionDetail;
  isOpen: boolean;
  onClose: () => void;
}

interface ParsedChatTurn {
  id: string;
  question: string;
  answer: string;
  reportedSymptoms: ReportedSymptom[];
  createdAt: string;
}

const DEFAULT_SUGGESTED_QUESTIONS = [
  'O que o senhor está sentindo?',
  'Quando os sintomas começaram?',
  'Sente dor, coceira ou falta de ar?',
  'Tem alergias ou usa medicações?',
];

function parseChatTurn(event: SessionEvent): ParsedChatTurn | null {
  if (event.type !== 'PATIENT_QUESTION_ASKED' || !event.payload) {
    return null;
  }

  const question = event.payload.question;
  const answer = event.payload.answer;
  if (typeof question !== 'string' || typeof answer !== 'string') {
    return null;
  }

  const rawSymptoms = event.payload.reportedSymptoms;
  const reportedSymptoms = Array.isArray(rawSymptoms)
    ? (rawSymptoms as ReportedSymptom[])
    : [];

  return {
    id: event.id,
    question,
    answer,
    reportedSymptoms,
    createdAt: event.createdAt,
  };
}

export function PatientChatPanel({
  session,
  isOpen,
  onClose,
}: PatientChatPanelProps) {
  const queryClient = useQueryClient();
  const [question, setQuestion] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const suggestedQuestions =
    session.scenario.sceneConfig?.suggestedQuestions ??
    DEFAULT_SUGGESTED_QUESTIONS;

  const turns = useMemo(
    () =>
      session.events
        .map(parseChatTurn)
        .filter((turn): turn is ParsedChatTurn => turn !== null),
    [session.events],
  );

  const reportedSymptoms = session.currentState.reportedSymptoms ?? [];

  const mutation = useMutation({
    mutationFn: (text: string) =>
      askPatientQuestion(session.id, { question: text }),
    onSuccess: async (result) => {
      queryClient.setQueryData<SessionDetail>(
        ['session', session.id],
        (current) => {
          if (!current) {
            return current;
          }
          const nextNotes =
            result.reportedSymptoms.length > 0
              ? [
                  ...current.currentState.evolutionNotes,
                  `[Entrevista] Sintoma(s) relatado(s): ${result.reportedSymptoms
                    .map((symptom) => symptom.label)
                    .join('; ')}.`,
                ]
              : current.currentState.evolutionNotes;

          return {
            ...current,
            events: [...current.events, result.event],
            currentState: {
              ...current.currentState,
              reportedSymptoms: result.allReportedSymptoms,
              evolutionNotes: nextNotes,
            },
          };
        },
      );

      setQuestion('');
      setErrorMessage(null);
      await queryClient.invalidateQueries({ queryKey: ['session', session.id] });
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Erro ao enviar pergunta ao paciente.',
      );
    },
  });

  if (!isOpen) {
    return null;
  }

  const submitQuestion = (text: string) => {
    setErrorMessage(null);
    const parsed = askQuestionSchema.safeParse({ question: text });
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? 'Pergunta inválida.',
      );
      return;
    }

    mutation.mutate(parsed.data.question);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitQuestion(question);
  };

  return (
    <section
      role="complementary"
      aria-label="Conversar com o paciente virtual"
      className="fixed right-4 bottom-20 z-40 flex h-[540px] max-h-[75vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
    >
      <header className="flex items-center justify-between border-b border-slate-200 bg-clinical-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
            <MessageSquare className="h-4 w-4 text-sky-200" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Conversar com o Paciente</h2>
            <p className="text-[11px] text-sky-200">
              {session.patient.name} • Entrevista Clínica Simulada
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar conversa com o paciente"
          className="rounded-md p-1 text-sky-100 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      {/* Sintomas relatados extraídos na conversa */}
      <div className="border-b border-slate-200 bg-clinical-50 px-4 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-clinical-900">
            <Sparkles className="h-3.5 w-3.5 text-clinical-700" aria-hidden="true" />
            Sintomas Descobertos ({reportedSymptoms.length})
          </span>
        </div>

        {reportedSymptoms.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {reportedSymptoms.map((symptom) => (
              <li
                key={symptom.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-clinical-200 bg-white px-2.5 py-1 text-[11px] text-slate-800 shadow-2xs"
              >
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                  Relatado
                </span>
                <span className="font-medium">{symptom.label}</span>
                {symptom.bodyRegion ? (
                  <span className="text-slate-500">
                    ({BODY_REGION_LABELS[symptom.bodyRegion]})
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[11px] text-slate-500">
            Faça perguntas ao paciente para descobrir e registrar os sintomas
            relatados.
          </p>
        )}
      </div>

      {/* Histórico persistido da sessão */}
      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
        {turns.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-600">
            <UserRound
              className="mx-auto h-6 w-6 text-slate-400"
              aria-hidden="true"
            />
            <p className="mt-2 font-medium text-slate-800">
              Entrevista ainda não iniciada
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Pergunte sobre início da lesão, sintomas associados, alergias ou
              medicações em uso.
            </p>
          </div>
        ) : (
          turns.map((turn) => (
            <div key={turn.id} className="space-y-2">
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-br-xs bg-clinical-900 px-3.5 py-2 text-xs leading-relaxed text-white shadow-xs">
                  {turn.question}
                </div>
              </div>

              <div className="flex justify-start">
                <div className="max-w-[88%] space-y-1.5 rounded-2xl rounded-bl-xs border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 shadow-xs">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-clinical-700">
                    {session.patient.name}
                  </p>
                  <p>{turn.answer}</p>
                  {turn.reportedSymptoms.length > 0 ? (
                    <div className="border-t border-slate-100 pt-1.5 text-[11px] text-emerald-800">
                      <span className="font-semibold">Novo sintoma: </span>
                      {turn.reportedSymptoms.map((s) => s.label).join(', ')}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Perguntas rápidas + envio */}
      <div className="border-t border-slate-200 bg-white p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {suggestedQuestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={mutation.isPending}
              onClick={() => submitQuestion(suggestion)}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 transition-colors hover:border-clinical-600 hover:bg-clinical-50 hover:text-clinical-900 disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>

        {errorMessage ? (
          <p role="alert" className="mb-2 text-[11px] text-red-600">
            {errorMessage}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Pergunte ao paciente..."
            aria-label="Pergunta ao paciente"
            disabled={mutation.isPending}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-clinical-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-clinical-800 disabled:opacity-60"
          >
            {mutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Enviar
          </button>
        </form>
      </div>
    </section>
  );
}

import { type FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, MessageSquare, Send, X } from 'lucide-react';
import type { SessionDetail } from '@medisim/shared-types';
import { askQuestionSchema } from '@medisim/validators';
import { ApiError, askPatientQuestion } from '../services/api-client';
import { useClinicalUiStore } from '../stores/clinical-ui.store';

interface PatientSpeechBubbleProps {
  session: SessionDetail;
  containerRef: { current: HTMLDivElement | null };
}

export function PatientSpeechBubble({
  session,
  containerRef,
}: PatientSpeechBubbleProps) {
  const queryClient = useQueryClient();
  const isSpeechBubbleOpen = useClinicalUiStore(
    (state) => state.isSpeechBubbleOpen,
  );
  const setSpeechBubbleOpen = useClinicalUiStore(
    (state) => state.setSpeechBubbleOpen,
  );
  const setChatOpen = useClinicalUiStore((state) => state.setChatOpen);

  const [quickQuestion, setQuickQuestion] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (q: string) => askPatientQuestion(session.id, { question: q }),
    onSuccess: async (data) => {
      queryClient.setQueryData<SessionDetail>(
        ['session', session.id],
        (current) => {
          if (!current) {
            return current;
          }
          return {
            ...current,
            events: [...current.events, data.event],
            currentState: {
              ...current.currentState,
              reportedSymptoms: data.allReportedSymptoms,
            },
          };
        },
      );
      setQuickQuestion('');
      setErrorText(null);
      await queryClient.invalidateQueries({ queryKey: ['session', session.id] });
    },
    onError: (err: unknown) => {
      setErrorText(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Não foi possível enviar a pergunta.',
      );
    },
  });

  if (!isSpeechBubbleOpen) {
    return null;
  }

  const lastQuestionEvent = [...session.events]
    .reverse()
    .find((event) => event.type === 'PATIENT_QUESTION_ASKED');

  const latestAnswer =
    lastQuestionEvent?.payload &&
    typeof lastQuestionEvent.payload.answer === 'string'
      ? lastQuestionEvent.payload.answer
      : `Olá, doutor(a), sou ${session.patient.name}. Como posso ajudar?`;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = askQuestionSchema.safeParse({ question: quickQuestion });
    if (!parsed.success) {
      setErrorText(
        parsed.error.issues[0]?.message ?? 'Digite uma pergunta válida.',
      );
      return;
    }
    mutation.mutate(parsed.data.question);
  };

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Balão de fala do paciente 3D"
      style={{ top: 0, left: 0 }}
      className="absolute z-25 w-72 rounded-2xl border border-blue-200 bg-white/95 p-3 text-xs shadow-2xl backdrop-blur-md transition-opacity duration-200"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-900">
          <MessageSquare className="h-3.5 w-3.5 text-blue-600" />
          {session.patient.name}
        </span>
        <button
          type="button"
          onClick={() => {
            setSpeechBubbleOpen(false);
            setChatOpen(false);
          }}
          aria-label="Fechar balão de fala"
          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2 max-h-24 overflow-y-auto text-[11px] leading-relaxed text-slate-800">
        “{latestAnswer}”
      </p>

      {errorText ? (
        <p className="mt-1 text-[10px] text-rose-600">{errorText}</p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-2 flex items-center gap-1.5">
        <input
          type="text"
          value={quickQuestion}
          onChange={(e) => setQuickQuestion(e.target.value)}
          placeholder="Pergunta rápida..."
          aria-label="Pergunta rápida ao paciente 3D"
          disabled={mutation.isPending}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-blue-600"
        />
        <button
          type="submit"
          disabled={mutation.isPending}
          aria-label="Enviar pergunta rápida"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {mutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
        </button>
      </form>
    </div>
  );
}

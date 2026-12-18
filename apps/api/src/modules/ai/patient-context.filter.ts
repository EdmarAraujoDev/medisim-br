import { patientStateSchema, sceneConfigSchema } from '@medisim/validators';
import type { SessionWithPrismaRelations } from '../../common/mappers/clinical.mapper';
import type { AllowedPatientContext } from './ai.types';

const MAX_HISTORY_TURNS = 8;

function extractQuestionAnswer(
  payload: unknown,
): { question: string; answer: string } | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return null;
  }

  const record = payload as Record<string, unknown>;
  if (typeof record.question === 'string' && typeof record.answer === 'string') {
    return { question: record.question, answer: record.answer };
  }

  return null;
}

/**
 * Filtra estritamente o contexto enviado à IA:
 * inclui apenas identificação básica, queixa/história permitida, alergias,
 * medicações, lesões externas visíveis e sintomas/perguntas já revelados.
 * Omite IDs internos, código de prontuário, notas do instrutor e achados do aluno.
 */
export function buildAllowedPatientContext(
  session: SessionWithPrismaRelations,
): AllowedPatientContext {
  const currentState = patientStateSchema.parse(session.currentState);
  const record = session.patient.record;

  const previousTurns = session.events
    .filter((event) => event.type === 'PATIENT_QUESTION_ASKED')
    .map((event) => extractQuestionAnswer(event.payload))
    .filter(
      (turn): turn is { question: string; answer: string } => turn !== null,
    )
    .slice(-MAX_HISTORY_TURNS);

  const rawSceneConfig = (
    session.scenario as { sceneConfig?: unknown } | undefined
  )?.sceneConfig;
  const parsedSceneConfig = rawSceneConfig
    ? sceneConfigSchema.safeParse(rawSceneConfig)
    : null;

  return {
    patientName: session.patient.name,
    age: session.patient.age,
    sex: session.patient.sex,
    chiefComplaint: record?.chiefComplaint ?? 'Queixa não informada.',
    revealedClinicalHistory:
      record?.clinicalHistory ?? 'Sem histórico adicional disponível.',
    allergies: [...(record?.allergies ?? [])],
    medications: [...(record?.medications ?? [])],
    visibleLesions: currentState.activeLesions.map((lesion) => ({
      bodyRegion: lesion.bodyRegion,
      label: lesion.label,
      description: lesion.description,
    })),
    revealedSymptoms: (currentState.reportedSymptoms ?? []).map((symptom) => ({
      id: symptom.id,
      label: symptom.label,
      status: symptom.status,
    })),
    previousTurns,
    ...(parsedSceneConfig?.success
      ? { dialogue: parsedSceneConfig.data.dialogue }
      : {}),
  };
}

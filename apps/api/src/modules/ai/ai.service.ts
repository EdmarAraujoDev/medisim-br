import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  AskQuestionResponse,
  PatientState,
  ReportedSymptom,
} from '@medisim/shared-types';
import { type AskQuestionInput, patientStateSchema } from '@medisim/validators';
import { mapSessionEvent } from '../../common/mappers/clinical.mapper';
import { PrismaService } from '../database/prisma.service';
import { SimulationService } from '../simulation/simulation.service';
import { AiProviderClient } from './ai-provider.client';
import { parseAndValidatePatientAgentResponse } from './ai-response.validator';
import { buildPatientAgentPrompt } from './patient-agent.prompt';
import { buildAllowedPatientContext } from './patient-context.filter';

function normalizeLabel(label: string): string {
  return label.trim().toLowerCase();
}

@Injectable()
export class AiService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AiProviderClient)
    private readonly aiProviderClient: AiProviderClient,
    @Inject(SimulationService)
    private readonly simulationService: SimulationService,
  ) {}

  async askQuestion(
    sessionId: string,
    input: AskQuestionInput,
  ): Promise<AskQuestionResponse> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        patient: { include: { record: true } },
        scenario: true,
        findings: { orderBy: { createdAt: 'asc' } },
        events: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    if (session.status === 'ENDED_DECEASED') {
      throw new BadRequestException({
        message:
          'O paciente foi a óbito simulado. Esta sessão está encerrada e não aceita novas ações clínicas.',
        code: 'SESSION_DECEASED',
      });
    }

    const allowedContext = buildAllowedPatientContext(session);
    const prompt = buildPatientAgentPrompt(allowedContext, input.question);
    const rawReply = await this.aiProviderClient.generateReply({
      ...prompt,
      context: allowedContext,
      question: input.question,
    });

    const validatedReply = parseAndValidatePatientAgentResponse(rawReply);
    const nowIso = new Date().toISOString();

    const parsedState: PatientState = patientStateSchema.parse(
      session.currentState,
    );
    const existingSymptoms = parsedState.reportedSymptoms ?? [];
    const existingKeys = new Set(
      existingSymptoms.flatMap((symptom) => [
        symptom.id,
        normalizeLabel(symptom.label),
      ]),
    );

    const newlyReported: ReportedSymptom[] = [];
    for (const candidate of validatedReply.reportedSymptoms) {
      const normalized = normalizeLabel(candidate.label);
      if (existingKeys.has(candidate.id) || existingKeys.has(normalized)) {
        continue;
      }
      existingKeys.add(candidate.id);
      existingKeys.add(normalized);
      newlyReported.push({
        id: candidate.id,
        label: candidate.label,
        bodyRegion: candidate.bodyRegion ?? null,
        onset: candidate.onset ?? null,
        intensity: candidate.intensity ?? null,
        status: 'reported',
        reportedAt: nowIso,
      });
    }

    const allReportedSymptoms = [...existingSymptoms, ...newlyReported];
    const nextEvolutionNotes =
      newlyReported.length > 0
        ? [
            ...parsedState.evolutionNotes,
            `[Entrevista] Sintoma(s) relatado(s): ${newlyReported
              .map((symptom) => symptom.label)
              .join('; ')}.`,
          ]
        : parsedState.evolutionNotes;

    const stateWithSymptoms: PatientState = {
      ...parsedState,
      reportedSymptoms: allReportedSymptoms,
      evolutionNotes: nextEvolutionNotes,
    };

    const savedEvent = await this.prisma.$transaction(async (tx) => {
      const questionEvent = await tx.sessionEvent.create({
        data: {
          sessionId,
          type: 'PATIENT_QUESTION_ASKED',
          description: input.question,
          payload: {
            question: input.question,
            answer: validatedReply.answer,
            reportedSymptoms: newlyReported,
          } as unknown as Prisma.InputJsonValue,
        },
      });

      await this.simulationService.applyAndPersistInTransaction(tx, {
        sessionId,
        currentState: stateWithSymptoms,
        scenarioRulesJson:
          (session.scenario as { scenarioRules?: Prisma.JsonValue | null })
            ?.scenarioRules ?? null,
        event: {
          type: 'question',
          question: input.question,
          discoveredSymptomsCount: newlyReported.length,
        },
      });

      return questionEvent;
    });

    return {
      event: mapSessionEvent(savedEvent),
      answer: validatedReply.answer,
      reportedSymptoms: newlyReported,
      allReportedSymptoms,
    };
  }
}

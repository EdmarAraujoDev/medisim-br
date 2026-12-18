import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  Examination as PrismaExamination,
  ExaminationResult as PrismaExaminationResult,
  Prisma,
} from '@prisma/client';
import type {
  ExaminationCatalogItem,
  ExaminationResultDto,
  LabResultRow,
  PatientState,
} from '@medisim/shared-types';
import {
  examinationTemplateSchema,
  labResultRowSchema,
  patientStateSchema,
  type RequestExaminationInput,
} from '@medisim/validators';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { SimulationService } from '../simulation/simulation.service';

type ExaminationResultWithDefinition = PrismaExaminationResult & {
  examination: PrismaExamination;
};

const labRowsArraySchema = z.array(labResultRowSchema);

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function findMatchingAllergy(
  patientAllergies: string[],
  keywords: string[],
): string | null {
  for (const allergy of patientAllergies) {
    const normalizedAllergy = normalizeText(allergy);
    for (const keyword of keywords) {
      if (normalizedAllergy.includes(normalizeText(keyword))) {
        return allergy;
      }
    }
  }
  return null;
}

function mapExaminationResult(
  record: ExaminationResultWithDefinition,
): ExaminationResultDto {
  const isCompleted = record.status === 'COMPLETED';
  const parsedRows: LabResultRow[] | null =
    isCompleted && record.structuredData !== null
      ? labRowsArraySchema.parse(record.structuredData)
      : null;

  return {
    id: record.id,
    sessionId: record.sessionId,
    examinationId: record.examinationId,
    code: record.examination.code,
    name: record.examination.name,
    category: record.examination.category,
    status: record.status,
    availableAt: record.availableAt.toISOString(),
    requestedAt: record.requestedAt.toISOString(),
    completedAt: record.completedAt ? record.completedAt.toISOString() : null,
    structuredData: parsedRows,
    imageUrl: isCompleted ? record.imageUrl : null,
    imageAlt: isCompleted ? record.imageAlt : null,
    reportText: isCompleted ? record.reportText : null,
  };
}

@Injectable()
export class ExaminationsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(SimulationService)
    private readonly simulationService: SimulationService,
  ) {}

  async getCatalog(sessionId: string): Promise<ExaminationCatalogItem[]> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        patient: { include: { record: true } },
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    const [examinations, requested] = await Promise.all([
      this.prisma.examination.findMany({
        where: { scenarioId: session.scenarioId },
        select: {
          id: true,
          code: true,
          name: true,
          category: true,
          description: true,
          processingDelayMs: true,
          allergenKeywords: true,
        },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.examinationResult.findMany({
        where: { sessionId },
        select: { examinationId: true },
      }),
    ]);

    const allergies = session.patient?.record?.allergies ?? [];
    const requestedIds = new Set(requested.map((item) => item.examinationId));

    return examinations.map((exam) => ({
      id: exam.id,
      code: exam.code,
      name: exam.name,
      category: exam.category,
      description: exam.description,
      processingDelayMs: exam.processingDelayMs,
      alreadyRequested: requestedIds.has(exam.id),
      matchedAllergy: findMatchingAllergy(
        allergies,
        exam.allergenKeywords ?? [],
      ),
    }));
  }

  async requestExamination(
    sessionId: string,
    input: RequestExaminationInput,
  ): Promise<ExaminationResultDto> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        patient: { include: { record: true } },
        scenario: { select: { scenarioRules: true } },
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

    const normalizedCode = input.examinationCode.trim().toUpperCase();
    const examination = await this.prisma.examination.findUnique({
      where: {
        scenarioId_code: {
          scenarioId: session.scenarioId,
          code: normalizedCode,
        },
      },
    });

    if (!examination) {
      throw new NotFoundException(
        'Exame complementar não disponível para este cenário clínico.',
      );
    }

    const allergies = session.patient?.record?.allergies ?? [];
    const matchedAllergy = findMatchingAllergy(
      allergies,
      examination.allergenKeywords ?? [],
    );
    if (matchedAllergy) {
      throw new BadRequestException(
        `Exame bloqueado por alergia registrada no prontuário: ${matchedAllergy}.`,
      );
    }

    const existing = await this.prisma.examinationResult.findUnique({
      where: {
        sessionId_examinationId: {
          sessionId,
          examinationId: examination.id,
        },
      },
    });

    if (existing) {
      throw new ConflictException('Este exame já foi solicitado nesta sessão.');
    }

    const template = examinationTemplateSchema.parse(examination.resultTemplate);
    const currentState: PatientState = patientStateSchema.parse(
      session.currentState,
    );
    const updatedState: PatientState = {
      ...currentState,
      evolutionNotes: [
        ...currentState.evolutionNotes,
        `[Exame solicitado] ${examination.name} (${examination.code}).`,
      ],
    };

    const availableAt = new Date(Date.now() + examination.processingDelayMs);

    const createdResult = await this.prisma.$transaction(async (tx) => {
      const result = await tx.examinationResult.create({
        data: {
          sessionId,
          examinationId: examination.id,
          status: 'PROCESSING',
          availableAt,
          structuredData:
            template.structuredData === null
              ? undefined
              : (template.structuredData as unknown as Prisma.InputJsonValue),
          imageUrl: template.imageUrl,
          imageAlt: template.imageAlt,
          reportText: template.reportText,
        },
        include: { examination: true },
      });

      await tx.sessionEvent.create({
        data: {
          sessionId,
          type: 'EXAMINATION_REQUESTED',
          description: `Exame complementar solicitado: ${examination.name}.`,
          payload: {
            examinationId: examination.id,
            code: examination.code,
            name: examination.name,
            category: examination.category,
          },
        },
      });

      await this.simulationService.applyAndPersistInTransaction(tx, {
        sessionId,
        currentState: updatedState,
        scenarioRulesJson: session.scenario?.scenarioRules ?? null,
        event: {
          type: 'examination',
          code: examination.code,
          name: examination.name,
        },
      });

      return result;
    });

    return mapExaminationResult(createdResult);
  }

  async listRequested(sessionId: string): Promise<ExaminationResultDto[]> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    const results = await this.prisma.examinationResult.findMany({
      where: { sessionId },
      include: { examination: true },
      orderBy: { requestedAt: 'asc' },
    });

    const now = new Date();
    const readyIds = results
      .filter((item) => item.status === 'PROCESSING' && now >= item.availableAt)
      .map((item) => item.id);

    if (readyIds.length > 0) {
      await this.prisma.examinationResult.updateMany({
        where: { id: { in: readyIds } },
        data: {
          status: 'COMPLETED',
          completedAt: now,
        },
      });

      for (const item of results) {
        if (readyIds.includes(item.id)) {
          item.status = 'COMPLETED';
          item.completedAt = now;
        }
      }
    }

    return results.map(mapExaminationResult);
  }
}

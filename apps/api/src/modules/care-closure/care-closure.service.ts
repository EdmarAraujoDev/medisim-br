import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  DEFAULT_EVALUATION_CRITERIA,
  evaluateClinicalSession,
} from '@medisim/clinical-rules';
import type {
  AdministerMedicationResponse,
  DischargeDecision,
  EvaluationCriteria,
  EvaluationReportDto,
  EvaluationScoreItem,
  InterventionCatalogItem,
  MedicationCatalogItem,
  MedicationSimulatedEffects,
  PatientState,
  PerformInterventionResponse,
} from '@medisim/shared-types';
import {
  type AdministerMedicationInput,
  type DiagnosisInput,
  type DischargeInput,
  type PerformInterventionInput,
  evaluationCriteriaSchema,
  patientStateSchema,
} from '@medisim/validators';
import { mapSessionEvent } from '../../common/mappers/clinical.mapper';
import { PrismaService } from '../database/prisma.service';
import { SimulationService } from '../simulation/simulation.service';

const DISCHARGE_LABELS: Record<DischargeDecision, string> = {
  OBSERVAR: 'Observar',
  INTERNAR: 'Internar',
  TRANSFERIR: 'Transferir',
  ENCAMINHAR: 'Encaminhar',
  ALTA: 'Alta',
};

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

function normalizeRoute(value: string): string {
  const normalized = normalizeText(value).trim();
  if (normalized === 'via oral' || normalized === 'oral' || normalized === 'vo') {
    return 'vo';
  }
  return normalized;
}

function toSimulatedEffects(
  value: Prisma.JsonValue | null,
): MedicationSimulatedEffects | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const raw = value as Record<string, unknown>;
    if (typeof raw.summary === 'string') {
      return raw as unknown as MedicationSimulatedEffects;
    }
  }
  return null;
}

function extractAdministeredCodes(
  events: Array<{ type: string; payload: Prisma.JsonValue | null }>,
  eventType: string,
): Set<string> {
  const codes = new Set<string>();
  for (const event of events) {
    if (
      event.type === eventType &&
      event.payload &&
      typeof event.payload === 'object' &&
      !Array.isArray(event.payload)
    ) {
      const code = (event.payload as Record<string, unknown>).code;
      if (typeof code === 'string') {
        codes.add(code.toUpperCase());
      }
    }
  }
  return codes;
}

function assertSessionActiveForCare(
  status: string | undefined,
  currentState: unknown,
): void {
  const parsed = patientStateSchema.safeParse(currentState);
  if (
    status === 'ENDED_DECEASED' ||
    (parsed.success && parsed.data.statusStage === 'deceased')
  ) {
    throw new BadRequestException({
      message:
        'O paciente foi a óbito simulado. Esta sessão está encerrada e não aceita novas ações clínicas.',
      code: 'SESSION_DECEASED',
    });
  }
}

@Injectable()
export class CareClosureService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(SimulationService)
    private readonly simulationService: SimulationService,
  ) {}

  async getMedicationCatalog(
    sessionId: string,
  ): Promise<MedicationCatalogItem[]> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        patient: { include: { record: true } },
        events: {
          where: { type: 'MEDICATION_ADMINISTERED' },
          select: { type: true, payload: true },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    const medications = await this.prisma.medication.findMany({
      where: { scenarioId: session.scenarioId },
      orderBy: { createdAt: 'asc' },
    });

    const allergies = session.patient.record?.allergies ?? [];
    const administeredCodes = extractAdministeredCodes(
      session.events,
      'MEDICATION_ADMINISTERED',
    );

    return medications.map((med) => ({
      id: med.id,
      code: med.code,
      name: med.name,
      presentation: med.presentation,
      dosage: med.dosage,
      route: med.route,
      description: med.description,
      allergenKeywords: med.allergenKeywords,
      isSafeInScenario: med.isSafeInScenario,
      isAvailable: med.isAvailable,
      simulatedEffects: toSimulatedEffects(med.simulatedEffects),
      matchedAllergy: findMatchingAllergy(allergies, med.allergenKeywords),
      alreadyAdministered: administeredCodes.has(med.code.toUpperCase()),
    }));
  }

  async administerMedication(
    sessionId: string,
    input: AdministerMedicationInput,
  ): Promise<AdministerMedicationResponse> {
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

    assertSessionActiveForCare(session.status, session.currentState);

    const normalizedCode = input.medicationCode.trim().toUpperCase();
    const medication = await this.prisma.medication.findUnique({
      where: {
        scenarioId_code: {
          scenarioId: session.scenarioId,
          code: normalizedCode,
        },
      },
    });

    if (!medication) {
      throw new NotFoundException(
        'Medicação não encontrada no catálogo deste cenário.',
      );
    }

    if (medication.isAvailable === false) {
      throw new BadRequestException(
        `A medicação "${medication.name}" está indisponível no momento.`,
      );
    }

    const allergies = session.patient.record?.allergies ?? [];
    const matchedAllergy = findMatchingAllergy(
      allergies,
      medication.allergenKeywords,
    );
    if (!matchedAllergy && !medication.isSafeInScenario) {
      throw new BadRequestException(
        `A medicação "${medication.name}" está restrita pelas regras clínicas deste cenário.`,
      );
    }

    if (
      input.selectedRoute &&
      normalizeRoute(input.selectedRoute) !== normalizeRoute(medication.route)
    ) {
      throw new BadRequestException(
        `Via selecionada ("${input.selectedRoute}") incompatível com a via indicada para ${medication.name} (${medication.route}).`,
      );
    }

    const currentState: PatientState = patientStateSchema.parse(
      session.currentState,
    );
    const simulatedEffects = toSimulatedEffects(medication.simulatedEffects);

    return this.prisma.$transaction(async (tx) => {
      const simResult =
        await this.simulationService.applyAndPersistInTransaction(tx, {
          sessionId,
          currentState,
          scenarioRulesJson: session.scenario?.scenarioRules ?? null,
          event: matchedAllergy
            ? {
                type: 'allergic_medication',
                medicationCode: medication.code,
                medicationName: medication.name,
                allergen: matchedAllergy,
              }
            : {
                type: 'intervention',
                interventionCode: medication.code,
                label: medication.name,
              },
        });

      const appliedRoute = input.selectedRoute?.trim() || medication.route;

      const createdEvent = await tx.sessionEvent.create({
        data: {
          sessionId,
          type: 'MEDICATION_ADMINISTERED',
          description: matchedAllergy
            ? `ALERTA: Medicação administrada com alergia (${matchedAllergy}) — ${medication.name} (${medication.dosage}, ${appliedRoute}).`
            : `Medicação administrada: ${medication.name} (${medication.dosage}, ${appliedRoute}).`,
          payload: {
            medicationId: medication.id,
            code: medication.code,
            name: medication.name,
            presentation: medication.presentation,
            dosage: medication.dosage,
            route: appliedRoute,
            allergyReaction: matchedAllergy,
            simulatedEffects: simulatedEffects as unknown as Prisma.InputJsonValue,
          },
        },
      });

      return {
        medication: {
          id: medication.id,
          code: medication.code,
          name: medication.name,
          presentation: medication.presentation,
          dosage: medication.dosage,
          route: medication.route,
          description: medication.description,
          allergenKeywords: medication.allergenKeywords,
          isSafeInScenario: medication.isSafeInScenario,
          isAvailable: medication.isAvailable,
          simulatedEffects,
          matchedAllergy,
          alreadyAdministered: true,
        },
        currentState: simResult.currentState,
        event: mapSessionEvent(createdEvent),
      };
    });
  }

  async getInterventionCatalog(
    sessionId: string,
  ): Promise<InterventionCatalogItem[]> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        events: {
          where: { type: 'INTERVENTION_PERFORMED' },
          select: { type: true, payload: true },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    const interventions = await this.prisma.intervention.findMany({
      where: { scenarioId: session.scenarioId },
      orderBy: { createdAt: 'asc' },
    });

    const performedCodes = extractAdministeredCodes(
      session.events,
      'INTERVENTION_PERFORMED',
    );

    return interventions.map((item) => ({
      id: item.id,
      code: item.code,
      name: item.name,
      category: item.category,
      description: item.description,
      allergenKeywords: item.allergenKeywords,
      isAllowedInScenario: item.isAllowedInScenario,
      alreadyPerformed: performedCodes.has(item.code.toUpperCase()),
    }));
  }

  async performIntervention(
    sessionId: string,
    input: PerformInterventionInput,
  ): Promise<PerformInterventionResponse> {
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

    assertSessionActiveForCare(session.status, session.currentState);

    const normalizedCode = input.interventionCode.trim().toUpperCase();
    const intervention = await this.prisma.intervention.findUnique({
      where: {
        scenarioId_code: {
          scenarioId: session.scenarioId,
          code: normalizedCode,
        },
      },
    });

    if (!intervention) {
      throw new NotFoundException(
        'Procedimento não encontrado no catálogo deste cenário.',
      );
    }

    const allergies = session.patient.record?.allergies ?? [];
    const matchedAllergy = findMatchingAllergy(
      allergies,
      intervention.allergenKeywords,
    );
    if (matchedAllergy) {
      throw new BadRequestException(
        `Procedimento bloqueado por alergia registrada no prontuário: ${matchedAllergy}.`,
      );
    }

    if (!intervention.isAllowedInScenario) {
      throw new BadRequestException(
        `O procedimento "${intervention.name}" não é permitido neste cenário clínico.`,
      );
    }

    const currentState: PatientState = patientStateSchema.parse(
      session.currentState,
    );

    return this.prisma.$transaction(async (tx) => {
      const simResult =
        await this.simulationService.applyAndPersistInTransaction(tx, {
          sessionId,
          currentState,
          scenarioRulesJson: session.scenario?.scenarioRules ?? null,
          event: {
            type: 'intervention',
            interventionCode: intervention.code,
            label: intervention.name,
          },
        });

      const createdEvent = await tx.sessionEvent.create({
        data: {
          sessionId,
          type: 'INTERVENTION_PERFORMED',
          description: `Procedimento realizado: ${intervention.name}.`,
          payload: {
            interventionId: intervention.id,
            code: intervention.code,
            name: intervention.name,
            category: intervention.category,
          },
        },
      });

      return {
        intervention: {
          id: intervention.id,
          code: intervention.code,
          name: intervention.name,
          category: intervention.category,
          description: intervention.description,
          allergenKeywords: intervention.allergenKeywords,
          isAllowedInScenario: intervention.isAllowedInScenario,
          alreadyPerformed: true,
        },
        currentState: simResult.currentState,
        event: mapSessionEvent(createdEvent),
      };
    });
  }

  async saveDiagnosis(sessionId: string, input: DiagnosisInput) {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true, status: true, currentState: true },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    assertSessionActiveForCare(session.status, session.currentState);

    const parsedState = patientStateSchema.parse(session.currentState);
    const updatedState: PatientState = {
      ...parsedState,
      evolutionNotes: [
        ...parsedState.evolutionNotes,
        `[Diagnóstico] Hipótese principal: ${input.primaryDiagnosis}.`,
      ],
    };

    return this.prisma.$transaction(async (tx) => {
      const evaluation = await tx.evaluation.upsert({
        where: { sessionId },
        update: {
          primaryDiagnosis: input.primaryDiagnosis,
          differentialDiagnoses: input.differentialDiagnoses,
          justification: input.justification,
        },
        create: {
          sessionId,
          primaryDiagnosis: input.primaryDiagnosis,
          differentialDiagnoses: input.differentialDiagnoses,
          justification: input.justification,
        },
      });

      await tx.session.update({
        where: { id: sessionId },
        data: {
          currentState: updatedState as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.sessionEvent.create({
        data: {
          sessionId,
          type: 'DIAGNOSIS_RECORDED',
          description: `Hipótese diagnóstica registrada: ${input.primaryDiagnosis}.`,
          payload: {
            primaryDiagnosis: input.primaryDiagnosis,
            differentialDiagnoses: input.differentialDiagnoses,
          },
        },
      });

      return evaluation;
    });
  }

  async dischargeSession(sessionId: string, input: DischargeInput) {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true, status: true, currentState: true },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    assertSessionActiveForCare(session.status, session.currentState);

    const parsedState = patientStateSchema.parse(session.currentState);
    const decisionLabel = DISCHARGE_LABELS[input.decision];
    const updatedState: PatientState = {
      ...parsedState,
      clinicalStatus: `Encerrado (${decisionLabel})`,
      evolutionNotes: [
        ...parsedState.evolutionNotes,
        `[Encerramento] Decisão: ${decisionLabel} — ${input.dischargeNotes}`,
      ],
    };

    const endedAt = new Date();

    return this.prisma.$transaction(async (tx) => {
      const evaluation = await tx.evaluation.upsert({
        where: { sessionId },
        update: {
          dischargeDecision: input.decision,
          dischargeNotes: input.dischargeNotes,
        },
        create: {
          sessionId,
          dischargeDecision: input.decision,
          dischargeNotes: input.dischargeNotes,
        },
      });

      await tx.session.update({
        where: { id: sessionId },
        data: {
          status: 'COMPLETED',
          endedAt,
          currentState: updatedState as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.sessionEvent.create({
        data: {
          sessionId,
          type: 'SESSION_DISCHARGED',
          description: `Atendimento encerrado com decisão: ${decisionLabel}.`,
          payload: {
            decision: input.decision,
            dischargeNotes: input.dischargeNotes,
          },
        },
      });

      return evaluation;
    });
  }

  async getEvaluation(sessionId: string): Promise<EvaluationReportDto> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        scenario: { select: { evaluationCriteria: true } },
        findings: { select: { bodyRegion: true, location: true } },
        events: {
          select: { type: true, payload: true },
          orderBy: { createdAt: 'asc' },
        },
        examinationResults: {
          include: { examination: { select: { code: true, name: true } } },
        },
        evaluation: true,
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    let criteria: EvaluationCriteria = DEFAULT_EVALUATION_CRITERIA;
    if (session.scenario.evaluationCriteria) {
      const parsedCriteria = evaluationCriteriaSchema.safeParse(
        session.scenario.evaluationCriteria,
      );
      if (parsedCriteria.success) {
        criteria = parsedCriteria.data;
      }
    }

    const mappedEvents = session.events.map((event) => ({
      type: event.type,
      payload:
        event.payload &&
        typeof event.payload === 'object' &&
        !Array.isArray(event.payload)
          ? (event.payload as Record<string, unknown>)
          : null,
    }));

    const requestedExams = session.examinationResults.map((res) => ({
      code: res.examination.code,
      name: res.examination.name,
    }));

    const parsedState = patientStateSchema.safeParse(session.currentState);
    const isDeceased =
      session.status === 'ENDED_DECEASED' ||
      (parsedState.success && parsedState.data.statusStage === 'deceased');
    const causeOfDeath = parsedState.success
      ? parsedState.data.causeOfDeath ?? null
      : null;

    const computed = evaluateClinicalSession(
      {
        findings: session.findings,
        events: mappedEvents,
        requestedExaminations: requestedExams,
        primaryDiagnosis: session.evaluation?.primaryDiagnosis ?? null,
        differentialDiagnoses: session.evaluation?.differentialDiagnoses ?? [],
        justification: session.evaluation?.justification ?? null,
        dischargeDecision: session.evaluation?.dischargeDecision ?? null,
        isDeceased,
        causeOfDeath,
      },
      criteria,
    );

    const evaluatedAt = new Date();
    const saved = await this.prisma.evaluation.upsert({
      where: { sessionId },
      update: {
        totalScore: computed.totalScore,
        maxScore: computed.maxScore,
        breakdown: computed.breakdown as unknown as Prisma.InputJsonValue,
        strengths: computed.strengths,
        omissions: computed.omissions,
        unnecessaryExams: computed.unnecessaryExams,
        learningPoints: computed.learningPoints,
        evaluatedAt,
      },
      create: {
        sessionId,
        totalScore: computed.totalScore,
        maxScore: computed.maxScore,
        breakdown: computed.breakdown as unknown as Prisma.InputJsonValue,
        strengths: computed.strengths,
        omissions: computed.omissions,
        unnecessaryExams: computed.unnecessaryExams,
        learningPoints: computed.learningPoints,
        evaluatedAt,
      },
    });

    return {
      id: saved.id,
      sessionId: saved.sessionId,
      primaryDiagnosis: saved.primaryDiagnosis,
      differentialDiagnoses: saved.differentialDiagnoses,
      justification: saved.justification,
      dischargeDecision: saved.dischargeDecision,
      dischargeNotes: saved.dischargeNotes,
      totalScore: saved.totalScore,
      maxScore: saved.maxScore,
      percentage: computed.percentage,
      breakdown: (saved.breakdown as unknown as EvaluationScoreItem[]) ?? computed.breakdown,
      strengths: saved.strengths,
      omissions: saved.omissions,
      unnecessaryExams: saved.unnecessaryExams,
      learningPoints: saved.learningPoints,
      isDeceased: computed.isDeceased,
      causeOfDeath: computed.causeOfDeath,
      recommendedRescueAction: computed.recommendedRescueAction,
      evaluatedAt: (saved.evaluatedAt ?? evaluatedAt).toISOString(),
    };
  }
}

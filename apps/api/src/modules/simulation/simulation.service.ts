import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  ClinicalActionRejectedError,
  DEFAULT_SCENARIO_RULES,
  applyClinicalEvent,
} from '@medisim/clinical-rules';
import type {
  ClinicalSimulationEvent,
  PatientState,
  ScenarioRules,
  SimulationStepResponse,
} from '@medisim/shared-types';
import { patientStateSchema, scenarioRulesSchema } from '@medisim/validators';
import { mapSessionEvent } from '../../common/mappers/clinical.mapper';
import { PrismaService } from '../database/prisma.service';

export function resolveScenarioRules(rawRules: Prisma.JsonValue | null): ScenarioRules {
  if (!rawRules) {
    return DEFAULT_SCENARIO_RULES;
  }
  const parsed = scenarioRulesSchema.safeParse(rawRules);
  return parsed.success ? parsed.data : DEFAULT_SCENARIO_RULES;
}

@Injectable()
export class SimulationService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async getScenarioRulesForSession(sessionId: string): Promise<ScenarioRules> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        scenario: { select: { scenarioRules: true } },
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    return resolveScenarioRules(session.scenario.scenarioRules);
  }

  async stepSession(
    sessionId: string,
    event: ClinicalSimulationEvent,
  ): Promise<SimulationStepResponse> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        scenario: { select: { scenarioRules: true } },
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    const currentState: PatientState = patientStateSchema.parse(
      session.currentState,
    );

    return this.prisma.$transaction((tx) =>
      this.applyAndPersistInTransaction(tx, {
        sessionId,
        currentState,
        scenarioRulesJson: session.scenario.scenarioRules,
        event,
      }),
    );
  }

  async applyAndPersistInTransaction(
    tx: Prisma.TransactionClient,
    params: {
      sessionId: string;
      currentState: PatientState;
      scenarioRulesJson: Prisma.JsonValue | null;
      event: ClinicalSimulationEvent;
    },
  ): Promise<SimulationStepResponse> {
    const rules = resolveScenarioRules(params.scenarioRulesJson);

    let nextState: PatientState;
    let summary: string;

    try {
      const result = applyClinicalEvent(
        params.currentState,
        params.event,
        rules,
      );
      nextState = result.nextState;
      summary = result.summary;
    } catch (error) {
      if (error instanceof ClinicalActionRejectedError) {
        throw new BadRequestException({
          message: error.message,
          code: error.code,
        });
      }
      throw error;
    }

    await tx.session.update({
      where: { id: params.sessionId },
      data: {
        currentState: nextState as unknown as Prisma.InputJsonValue,
      },
    });

    const createdEvent = await tx.sessionEvent.create({
      data: {
        sessionId: params.sessionId,
        type: 'SIMULATION_STEP',
        description: summary,
        payload: {
          simulationEvent: params.event,
          vitalSigns: nextState.vitalSigns,
          clinicalStatus: nextState.clinicalStatus ?? 'Estável',
        } as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      currentState: nextState,
      event: mapSessionEvent(createdEvent),
      appliedSummary: summary,
    };
  }
}

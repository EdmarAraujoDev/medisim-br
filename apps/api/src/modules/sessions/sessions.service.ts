import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  BODY_REGION_LABELS,
  type Finding,
  type PatientState,
  type SessionDetail,
} from '@medisim/shared-types';
import {
  type CreateFindingInput,
  type CreateSessionInput,
  patientStateSchema,
} from '@medisim/validators';
import {
  mapFinding,
  mapSessionDetail,
} from '../../common/mappers/clinical.mapper';
import { PrismaService } from '../database/prisma.service';
import { SimulationService } from '../simulation/simulation.service';

@Injectable()
export class SessionsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(SimulationService)
    private readonly simulationService: SimulationService,
  ) {}

  async create(
    input: CreateSessionInput,
    userId?: string,
  ): Promise<SessionDetail> {
    const scenario = await this.prisma.scenario.findUnique({
      where: { id: input.scenarioId },
    });

    if (!scenario) {
      throw new NotFoundException('Cenário clínico não encontrado.');
    }

    const sessionDetail = await this.prisma.$transaction(async (tx) => {
      const createdSession = await tx.session.create({
        data: {
          userId: userId ?? null,
          patientId: scenario.patientId,
          scenarioId: scenario.id,
          status: 'ACTIVE',
          currentState: scenario.initialState as Prisma.InputJsonValue,
        },
      });

      await tx.sessionEvent.create({
        data: {
          sessionId: createdSession.id,
          type: 'SESSION_STARTED',
          description: `Sessão clínica iniciada para o cenário "${scenario.title}".`,
          payload: {
            scenarioId: scenario.id,
            patientId: scenario.patientId,
          },
        },
      });

      return tx.session.findUniqueOrThrow({
        where: { id: createdSession.id },
        include: {
          patient: { include: { record: true } },
          scenario: true,
          findings: { orderBy: { createdAt: 'asc' } },
          events: { orderBy: { createdAt: 'asc' } },
        },
      });
    });

    return mapSessionDetail(sessionDetail);
  }

  async findOne(id: string): Promise<SessionDetail> {
    const session = await this.prisma.session.findUnique({
      where: { id },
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

    return mapSessionDetail(session);
  }

  async addFinding(
    sessionId: string,
    input: CreateFindingInput,
  ): Promise<Finding> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: { scenario: { select: { scenarioRules: true } } },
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

    const parsedState: PatientState = patientStateSchema.parse(
      session.currentState,
    );
    const regionLabel = BODY_REGION_LABELS[input.bodyRegion];
    const nextEvolutionNote = `[Achado — ${regionLabel}] ${input.location}: ${input.shape}, ${input.color}, superfície ${input.surface.toLowerCase()}.`;

    const stateWithNote: PatientState = {
      ...parsedState,
      evolutionNotes: [...parsedState.evolutionNotes, nextEvolutionNote],
    };

    const createdFinding = await this.prisma.$transaction(async (tx) => {
      const finding = await tx.finding.create({
        data: {
          sessionId,
          bodyRegion: input.bodyRegion,
          location: input.location,
          size: input.size,
          color: input.color,
          shape: input.shape,
          surface: input.surface,
          observation: input.observation,
        },
      });

      await tx.sessionEvent.create({
        data: {
          sessionId,
          type: 'FINDING_RECORDED',
          description: `Achado clínico registrado em ${regionLabel} (${input.location}).`,
          payload: {
            findingId: finding.id,
            bodyRegion: finding.bodyRegion,
            location: finding.location,
          },
        },
      });

      await this.simulationService.applyAndPersistInTransaction(tx, {
        sessionId,
        currentState: stateWithNote,
        scenarioRulesJson: session.scenario?.scenarioRules ?? null,
        event: {
          type: 'finding',
          bodyRegion: input.bodyRegion,
          location: input.location,
        },
      });

      return finding;
    });

    return mapFinding(createdFinding);
  }
}

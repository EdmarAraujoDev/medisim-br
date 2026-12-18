import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type { EquipmentStatus as PrismaEquipmentStatus } from '@prisma/client';
import type {
  EquipmentItemDto,
  EquipmentStatus,
  PatientState,
  UseEquipmentPayload,
  UseEquipmentResponse,
} from '@medisim/shared-types';
import { patientStateSchema } from '@medisim/validators';
import { mapSessionEvent } from '../../common/mappers/clinical.mapper';
import { PrismaService } from '../database/prisma.service';
import { SimulationService } from '../simulation/simulation.service';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toClientStatus(
  status: PrismaEquipmentStatus,
  isAvailable: boolean,
): EquipmentStatus {
  if (!isAvailable || status === 'UNAVAILABLE') {
    return 'unavailable';
  }
  return status === 'IN_USE' ? 'in_use' : 'idle';
}

function toPrismaStatus(status: EquipmentStatus): PrismaEquipmentStatus {
  switch (status) {
    case 'in_use':
      return 'IN_USE';
    case 'unavailable':
      return 'UNAVAILABLE';
    default:
      return 'IDLE';
  }
}

function buildClinicalReadingSummary(
  code: string,
  nextStatus: EquipmentStatus,
  state: PatientState,
): string {
  const vitals = state.vitalSigns;
  const temp = vitals.temperatureCelsius.toFixed(1).replace('.', ',');

  switch (code.toUpperCase()) {
    case 'MONITOR':
      return nextStatus === 'in_use'
        ? `Monitor multiparamétrico ativo: FC ${vitals.heartRate} bpm • PA ${vitals.bloodPressureSystolic}/${vitals.bloodPressureDiastolic} mmHg • SpO₂ ${vitals.oxygenSaturation}%.`
        : 'Monitor multiparamétrico colocado em modo de espera.';
    case 'ESTETOSCOPIO':
      return nextStatus === 'in_use'
        ? `Ausculta clínica: bulhas rítmicas normofonéticas em 2T (${vitals.heartRate} bpm) e murmúrio vesicular universal sem ruídos adventícios.`
        : 'Ausculta com estetoscópio concluída.';
    case 'APARELHO_PA':
      return nextStatus === 'in_use'
        ? `Aferição de pressão arterial confirmada: ${vitals.bloodPressureSystolic}/${vitals.bloodPressureDiastolic} mmHg (membro superior esquerdo).`
        : 'Manguito do esfigmomanômetro desinsuflado e recolhido.';
    case 'OXIMETRO':
      return nextStatus === 'in_use'
        ? `Oxímetro de pulso acoplado: SpO₂ ${vitals.oxygenSaturation}% • Pulso ${vitals.heartRate} bpm • Temp ${temp} °C.`
        : 'Sensor de oximetria desconectado do paciente.';
    case 'ECG_APARELHO':
      return nextStatus === 'in_use'
        ? `Eletrocardiógrafo ativado (Derivação II / 12 derivações) — frequência ventricular ${vitals.heartRate} bpm.`
        : 'Eletrocardiógrafo colocado em repouso.';
    case 'CARRINHO_MEDICACAO':
      return nextStatus === 'in_use'
        ? 'Estação móvel de medicação acessada e conferida.'
        : 'Estação de medicação fechada.';
    default:
      return nextStatus === 'in_use'
        ? `Equipamento ${code} em uso.`
        : `Equipamento ${code} em espera.`;
  }
}

@Injectable()
export class EquipmentsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Optional()
    @Inject(SimulationService)
    private readonly simulationService?: SimulationService,
  ) {}

  async listSessionEquipments(
    sessionId: string,
  ): Promise<EquipmentItemDto[]> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true, scenarioId: true },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    const [equipments, sessionRows] = await Promise.all([
      this.prisma.equipment.findMany({
        where: { scenarioId: session.scenarioId },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.sessionEquipment.findMany({
        where: { sessionId },
      }),
    ]);

    const sessionMap = new Map(
      sessionRows.map((row) => [row.equipmentId, row]),
    );

    return equipments.map((equipment) => {
      const override = sessionMap.get(equipment.id);
      const effectiveStatus = toClientStatus(
        override?.status ?? equipment.status,
        equipment.isAvailable,
      );

      return {
        id: equipment.id,
        code: equipment.code,
        name: equipment.name,
        category: equipment.category,
        description: equipment.description,
        isAvailable: equipment.isAvailable,
        status: effectiveStatus,
        lastUsedAt: override?.lastUsedAt
          ? override.lastUsedAt.toISOString()
          : null,
      };
    });
  }

  async useEquipment(
    sessionId: string,
    equipmentIdentifier: string,
    payload: UseEquipmentPayload = {},
  ): Promise<UseEquipmentResponse> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        status: true,
        scenarioId: true,
        currentState: true,
        scenario: { select: { scenarioRules: true } },
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    const parsedStateCheck = patientStateSchema.safeParse(session.currentState);
    if (
      session.status === 'ENDED_DECEASED' ||
      (parsedStateCheck.success &&
        parsedStateCheck.data.statusStage === 'deceased')
    ) {
      throw new BadRequestException({
        message:
          'O paciente foi a óbito simulado. Esta sessão está encerrada e não aceita novas ações clínicas.',
        code: 'SESSION_DECEASED',
      });
    }

    const trimmedIdentifier = equipmentIdentifier.trim();
    const isUuid = UUID_PATTERN.test(trimmedIdentifier);

    const equipment = await this.prisma.equipment.findFirst({
      where: isUuid
        ? { id: trimmedIdentifier, scenarioId: session.scenarioId }
        : {
            code: trimmedIdentifier.toUpperCase(),
            scenarioId: session.scenarioId,
          },
    });

    if (!equipment) {
      throw new NotFoundException(
        'Equipamento clínico não encontrado neste cenário.',
      );
    }

    const existingState = await this.prisma.sessionEquipment.findUnique({
      where: {
        sessionId_equipmentId: {
          sessionId,
          equipmentId: equipment.id,
        },
      },
    });

    const currentStatus = toClientStatus(
      existingState?.status ?? equipment.status,
      equipment.isAvailable,
    );

    if (!equipment.isAvailable || currentStatus === 'unavailable') {
      throw new BadRequestException(
        `O equipamento "${equipment.name}" está indisponível nesta sala clínica.`,
      );
    }

    const action = payload.action ?? 'toggle';
    let nextStatus: EquipmentStatus;
    if (action === 'activate') {
      nextStatus = 'in_use';
    } else if (action === 'deactivate') {
      nextStatus = 'idle';
    } else {
      nextStatus = currentStatus === 'in_use' ? 'idle' : 'in_use';
    }

    const parsedState = patientStateSchema.parse(session.currentState);
    const readingSummary = buildClinicalReadingSummary(
      equipment.code,
      nextStatus,
      parsedState,
    );
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const savedState = await tx.sessionEquipment.upsert({
        where: {
          sessionId_equipmentId: {
            sessionId,
            equipmentId: equipment.id,
          },
        },
        update: {
          status: toPrismaStatus(nextStatus),
          lastUsedAt: now,
        },
        create: {
          sessionId,
          equipmentId: equipment.id,
          status: toPrismaStatus(nextStatus),
          lastUsedAt: now,
        },
      });

      let nextClinicalState: PatientState = parsedState;
      let finalReadingSummary = readingSummary;

      if (this.simulationService) {
        const simResult =
          await this.simulationService.applyAndPersistInTransaction(tx, {
            sessionId,
            currentState: parsedState,
            scenarioRulesJson: session.scenario?.scenarioRules ?? null,
            event: {
              type: 'equipment',
              equipmentCode: equipment.code,
              equipmentName: equipment.name,
              action: nextStatus === 'in_use' ? 'activate' : 'deactivate',
            },
          });
        nextClinicalState = simResult.currentState;
        if (
          equipment.code.toUpperCase() === 'DESFIBRILADOR' &&
          nextStatus === 'in_use'
        ) {
          finalReadingSummary = simResult.appliedSummary;
        }
      }

      const createdEvent = await tx.sessionEvent.create({
        data: {
          sessionId,
          type: 'EQUIPMENT_USED',
          description: finalReadingSummary,
          payload: {
            equipmentId: equipment.id,
            code: equipment.code,
            name: equipment.name,
            previousStatus: currentStatus,
            nextStatus,
          },
        },
      });

      return {
        equipment: {
          id: equipment.id,
          code: equipment.code,
          name: equipment.name,
          category: equipment.category,
          description: equipment.description,
          isAvailable: equipment.isAvailable,
          status: nextStatus,
          lastUsedAt: savedState.lastUsedAt
            ? savedState.lastUsedAt.toISOString()
            : null,
        },
        event: mapSessionEvent(createdEvent),
        readingSummary: finalReadingSummary,
        currentState: nextClinicalState,
      };
    });
  }
}

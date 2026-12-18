import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { PatientState } from '@medisim/shared-types';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { EquipmentsService } from './equipments.service';

const sampleState: PatientState = {
  vitalSigns: {
    bloodPressureSystolic: 128,
    bloodPressureDiastolic: 82,
    heartRate: 76,
    respiratoryRate: 16,
    temperatureCelsius: 36.6,
    oxygenSaturation: 98,
    painScale: 1,
    recordedAt: '2026-12-18T10:00:00.000Z',
  },
  consciousnessLevel: 'Lúcido e orientado',
  generalAppearance: 'Bom estado geral',
  clinicalStatus: 'Estável',
  evolutionNotes: ['Admissão'],
  activeLesions: [],
};

describe('EquipmentsService', () => {
  const sessionId = '33333333-3333-4333-8333-333333333333';
  const scenarioId = '11111111-1111-4111-8111-111111111111';

  it('lista equipamentos da sessão mesclando o estado persistido em session_equipments', async () => {
    const usedAt = new Date('2026-12-18T12:00:00.000Z');
    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({ id: sessionId, scenarioId }),
      },
      equipment: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'eq-1',
            code: 'MONITOR',
            name: 'Monitor Multiparamétrico',
            category: 'Monitorização',
            description: 'Monitor contínuo',
            isAvailable: true,
            status: 'IDLE',
          },
          {
            id: 'eq-2',
            code: 'OXIMETRO',
            name: 'Oxímetro de Pulso Digital',
            category: 'Monitorização',
            description: 'SpO2',
            isAvailable: false,
            status: 'IDLE',
          },
        ]),
      },
      sessionEquipment: {
        findMany: vi.fn().mockResolvedValue([
          {
            equipmentId: 'eq-1',
            status: 'IN_USE',
            lastUsedAt: usedAt,
          },
        ]),
      },
    } as unknown as PrismaService;

    const service = new EquipmentsService(prismaMock);
    const items = await service.listSessionEquipments(sessionId);

    expect(items).toHaveLength(2);
    expect(items[0]?.status).toBe('in_use');
    expect(items[0]?.lastUsedAt).toBe(usedAt.toISOString());
    expect(items[1]?.status).toBe('unavailable');
  });

  it('alterna equipamento disponível entre idle e in_use e registra EQUIPMENT_USED', async () => {
    const now = new Date('2026-12-18T12:05:00.000Z');
    const txMock = {
      sessionEquipment: {
        upsert: vi.fn().mockResolvedValue({
          equipmentId: 'eq-ox',
          status: 'IN_USE',
          lastUsedAt: now,
        }),
      },
      sessionEvent: {
        create: vi.fn().mockResolvedValue({
          id: 'ev-eq-1',
          sessionId,
          type: 'EQUIPMENT_USED',
          description: 'Oxímetro de pulso acoplado',
          payload: { code: 'OXIMETRO', nextStatus: 'in_use' },
          createdAt: now,
        }),
      },
    };

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          scenarioId,
          currentState: sampleState,
        }),
      },
      equipment: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'eq-ox',
          code: 'OXIMETRO',
          name: 'Oxímetro de Pulso Digital',
          category: 'Monitorização',
          description: 'SpO2',
          isAvailable: true,
          status: 'IDLE',
        }),
      },
      sessionEquipment: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof txMock) => Promise<unknown>) =>
          callback(txMock),
      ),
    } as unknown as PrismaService;

    const service = new EquipmentsService(prismaMock);
    const result = await service.useEquipment(sessionId, 'OXIMETRO');

    expect(result.equipment.status).toBe('in_use');
    expect(result.readingSummary).toContain('SpO₂ 98%');
    expect(txMock.sessionEquipment.upsert).toHaveBeenCalledTimes(1);
    expect(txMock.sessionEvent.create).toHaveBeenCalledTimes(1);
  });

  it('bloqueia uso quando o equipamento está indisponível', async () => {
    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          scenarioId,
          currentState: sampleState,
        }),
      },
      equipment: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'eq-unavail',
          code: 'ECG_APARELHO',
          name: 'Eletrocardiógrafo Portátil (ECG)',
          category: 'Diagnóstico',
          description: 'ECG',
          isAvailable: false,
          status: 'UNAVAILABLE',
        }),
      },
      sessionEquipment: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new EquipmentsService(prismaMock);

    await expect(
      service.useEquipment(sessionId, 'ECG_APARELHO'),
    ).rejects.toThrow(BadRequestException);
  });

  it('lança NotFoundException para equipamento inexistente no cenário', async () => {
    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          scenarioId,
          currentState: sampleState,
        }),
      },
      equipment: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new EquipmentsService(prismaMock);

    await expect(
      service.useEquipment(sessionId, 'APARELHO_INEXISTENTE'),
    ).rejects.toThrow(NotFoundException);
  });
});

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DEFAULT_SCENARIO_RULES } from '@medisim/clinical-rules';
import type { PatientState } from '@medisim/shared-types';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { SimulationService } from './simulation.service';

const baseDate = new Date('2026-12-18T12:00:00.000Z');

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
  evolutionNotes: ['Admissão simulada'],
  activeLesions: [],
};

describe('SimulationService', () => {
  it('aplica evento time_elapsed, atualiza currentState e grava SIMULATION_STEP em session_events', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';

    const txMock = {
      session: {
        update: vi.fn().mockResolvedValue({}),
      },
      sessionEvent: {
        create: vi.fn().mockResolvedValue({
          id: 'ev-1',
          sessionId,
          type: 'SIMULATION_STEP',
          description: 'Avanço temporal de +15 min',
          payload: {},
          createdAt: baseDate,
        }),
      },
    };

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          currentState: sampleState,
          scenario: { scenarioRules: DEFAULT_SCENARIO_RULES },
        }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof txMock) => Promise<unknown>) =>
          callback(txMock),
      ),
    } as unknown as PrismaService;

    const service = new SimulationService(prismaMock);
    const result = await service.stepSession(sessionId, {
      type: 'time_elapsed',
      minutes: 15,
    });

    expect(result.currentState.vitalSigns.heartRate).toBe(78);
    expect(result.currentState.vitalSigns.bloodPressureSystolic).toBe(130);
    expect(result.event.type).toBe('SIMULATION_STEP');
    expect(txMock.session.update).toHaveBeenCalledTimes(1);
    expect(txMock.sessionEvent.create).toHaveBeenCalledTimes(1);
  });

  it('rejeita intervenção bloqueada com BadRequestException sem persistir no banco', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';
    const transactionSpy = vi.fn(
      async (callback: (tx: unknown) => Promise<unknown>) => callback({}),
    );

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          currentState: sampleState,
          scenario: { scenarioRules: DEFAULT_SCENARIO_RULES },
        }),
      },
      $transaction: transactionSpy,
    } as unknown as PrismaService;

    const service = new SimulationService(prismaMock);

    await expect(
      service.stepSession(sessionId, {
        type: 'intervention',
        interventionCode: 'CORTICOIDE_TOPICO_EMPIRICO',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('lança NotFoundException para sessão inexistente', async () => {
    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new SimulationService(prismaMock);

    await expect(
      service.stepSession('99999999-9999-4999-8999-999999999999', {
        type: 'time_elapsed',
        minutes: 15,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('encerra sessão como ENDED_DECEASED, registra PATIENT_DECEASED e bloqueia novas ações', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';
    const arrestState: PatientState = {
      ...sampleState,
      statusStage: 'cardiac_arrest',
      rescueWindowActionsLeft: 1,
      pendingCauseOfDeath: 'Parada cardiorrespiratória não revertida',
    };

    const txMock = {
      session: { update: vi.fn().mockResolvedValue({}) },
      sessionEvent: {
        create: vi.fn().mockResolvedValue({
          id: 'ev-deceased',
          sessionId,
          type: 'SIMULATION_STEP',
          description: 'Óbito simulado',
          payload: {},
          createdAt: baseDate,
        }),
      },
    };

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          status: 'ACTIVE',
          currentState: arrestState,
          scenario: { scenarioRules: DEFAULT_SCENARIO_RULES },
        }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof txMock) => Promise<unknown>) =>
          callback(txMock),
      ),
    } as unknown as PrismaService;

    const service = new SimulationService(prismaMock);
    const result = await service.stepSession(sessionId, {
      type: 'time_elapsed',
      minutes: 15,
    });

    expect(result.currentState.statusStage).toBe('deceased');
    expect(result.currentState.vitalSigns.heartRate).toBe(0);
    expect(txMock.session.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'ENDED_DECEASED' }),
      }),
    );
    expect(txMock.sessionEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: 'PATIENT_DECEASED' }),
      }),
    );

    // Bloqueia ações posteriores quando já está ENDED_DECEASED
    (prismaMock.session.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      id: sessionId,
      status: 'ENDED_DECEASED',
      currentState: result.currentState,
      scenario: { scenarioRules: DEFAULT_SCENARIO_RULES },
    });

    await expect(
      service.stepSession(sessionId, { type: 'time_elapsed', minutes: 15 }),
    ).rejects.toThrow(BadRequestException);
  });
});

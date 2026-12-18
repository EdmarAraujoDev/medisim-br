import { NotFoundException } from '@nestjs/common';
import type { PatientState } from '@medisim/shared-types';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { SimulationService } from '../simulation/simulation.service';
import { SessionsService } from './sessions.service';

const baseDate = new Date('2026-12-18T10:00:00.000Z');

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
  evolutionNotes: ['Admissão simulada'],
  activeLesions: [
    {
      id: 'lesao-01',
      bodyRegion: 'RIGHT_FOREARM',
      label: 'Lesão em antebraço direito',
      positionOffset: [0, 0.02, 0.038],
      radius: 0.028,
      colorHex: '#c94a4a',
      description: 'Placa eritematosa descamativa',
    },
  ],
};

describe('SessionsService', () => {
  it('cria sessão e registra evento SESSION_STARTED em session_events', async () => {
    const scenarioId = '11111111-1111-4111-8111-111111111111';
    const patientId = '22222222-2222-4222-8222-222222222222';
    const sessionId = '33333333-3333-4333-8333-333333333333';

    const txMock = {
      session: {
        create: vi.fn().mockResolvedValue({ id: sessionId }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({
          id: sessionId,
          patientId,
          scenarioId,
          status: 'ACTIVE',
          currentState: sampleState,
          startedAt: baseDate,
          updatedAt: baseDate,
          endedAt: null,
          patient: {
            id: patientId,
            name: 'Roberto Almeida',
            age: 52,
            sex: 'MASCULINO',
            medicalRecordCode: 'MED-2026-0001',
            isFictional: true,
            createdAt: baseDate,
            updatedAt: baseDate,
            record: null,
          },
          scenario: {
            id: scenarioId,
            patientId,
            slug: 'roberto-almeida-dermatologia-antebraco',
            title: 'Avaliação Dermatológica',
            description: 'Descrição do cenário',
            specialty: 'Dermatologia',
            initialState: sampleState,
            createdAt: baseDate,
            updatedAt: baseDate,
          },
          findings: [],
          events: [
            {
              id: '44444444-4444-4444-8444-444444444444',
              sessionId,
              type: 'SESSION_STARTED',
              description:
                'Sessão clínica iniciada para o cenário "Avaliação Dermatológica".',
              payload: { scenarioId, patientId },
              createdAt: baseDate,
            },
          ],
        }),
      },
      sessionEvent: {
        create: vi.fn().mockResolvedValue({}),
      },
    };

    const prismaMock = {
      scenario: {
        findUnique: vi.fn().mockResolvedValue({
          id: scenarioId,
          patientId,
          title: 'Avaliação Dermatológica',
          initialState: sampleState,
        }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof txMock) => Promise<unknown>) =>
          callback(txMock),
      ),
    } as unknown as PrismaService;

    const service = new SessionsService(
      prismaMock,
      new SimulationService(prismaMock),
    );
    const result = await service.create({ scenarioId });

    expect(result.id).toBe(sessionId);
    expect(result.events).toHaveLength(1);
    expect(result.events[0]?.type).toBe('SESSION_STARTED');
    expect(txMock.sessionEvent.create).toHaveBeenCalledTimes(1);
  });

  it('lança NotFoundException ao buscar sessão inexistente', async () => {
    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new SessionsService(
      prismaMock,
      new SimulationService(prismaMock),
    );

    await expect(
      service.findOne('99999999-9999-4999-8999-999999999999'),
    ).rejects.toThrow(NotFoundException);
  });

  it('registra achado clínico, atualiza evolução e grava evento FINDING_RECORDED', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';
    const findingId = '55555555-5555-4555-8555-555555555555';

    const txMock = {
      finding: {
        create: vi.fn().mockResolvedValue({
          id: findingId,
          sessionId,
          bodyRegion: 'RIGHT_FOREARM',
          location: 'Antebraço direito, face anterior',
          size: '2,5 cm x 1,8 cm',
          color: 'Eritematosa',
          shape: 'Placa ovalada',
          surface: 'Descamativa',
          observation: 'Placa bem delimitada sem secreção.',
          createdAt: baseDate,
          updatedAt: baseDate,
        }),
      },
      session: {
        update: vi.fn().mockResolvedValue({}),
      },
      sessionEvent: {
        create: vi.fn().mockResolvedValue({
          id: 'ev-1',
          sessionId,
          type: 'FINDING_RECORDED',
          description: 'Achado',
          payload: null,
          createdAt: baseDate,
        }),
      },
    };

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          currentState: sampleState,
          scenario: { scenarioRules: null },
        }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof txMock) => Promise<unknown>) =>
          callback(txMock),
      ),
    } as unknown as PrismaService;

    const service = new SessionsService(
      prismaMock,
      new SimulationService(prismaMock),
    );
    const finding = await service.addFinding(sessionId, {
      bodyRegion: 'RIGHT_FOREARM',
      location: 'Antebraço direito, face anterior',
      size: '2,5 cm x 1,8 cm',
      color: 'Eritematosa',
      shape: 'Placa ovalada',
      surface: 'Descamativa',
      observation: 'Placa bem delimitada sem secreção.',
    });

    expect(finding.id).toBe(findingId);
    expect(finding.bodyRegion).toBe('RIGHT_FOREARM');
    expect(txMock.session.update).toHaveBeenCalledTimes(1);
    expect(txMock.sessionEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          sessionId,
          type: 'FINDING_RECORDED',
        }),
      }),
    );
  });
});

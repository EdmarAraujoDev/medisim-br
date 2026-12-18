import { ConflictException, NotFoundException } from '@nestjs/common';
import type { PatientState } from '@medisim/shared-types';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { SimulationService } from '../simulation/simulation.service';
import { ExaminationsService } from './examinations.service';

const baseDate = new Date('2026-12-18T11:50:00.000Z');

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
  activeLesions: [],
};

const sampleTemplate = {
  structuredData: [
    {
      parameter: 'Hemoglobina',
      value: '14,3',
      unit: 'g/dL',
      referenceRange: '13,5 a 17,5',
      flag: 'NORMAL',
    },
  ],
  imageUrl: null,
  imageAlt: null,
  reportText: 'Laudo fictício sem alterações.',
};

describe('ExaminationsService', () => {
  it('retorna catálogo do cenário sem expor resultTemplate e marca exames já solicitados', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';
    const scenarioId = '11111111-1111-4111-8111-111111111111';

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({ id: sessionId, scenarioId }),
      },
      examination: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'exam-1',
            code: 'HEMOGRAMA',
            name: 'Hemograma Completo',
            category: 'LABORATORY',
            description: 'Série vermelha e branca.',
            processingDelayMs: 900,
          },
          {
            id: 'exam-2',
            code: 'ECG',
            name: 'Eletrocardiograma (ECG)',
            category: 'CARDIOLOGY',
            description: '12 derivações.',
            processingDelayMs: 1100,
          },
        ]),
      },
      examinationResult: {
        findMany: vi.fn().mockResolvedValue([{ examinationId: 'exam-1' }]),
      },
    } as unknown as PrismaService;

    const service = new ExaminationsService(
      prismaMock,
      new SimulationService(prismaMock),
    );
    const catalog = await service.getCatalog(sessionId);

    expect(catalog).toHaveLength(2);
    expect(catalog[0]?.alreadyRequested).toBe(true);
    expect(catalog[1]?.alreadyRequested).toBe(false);
    expect(JSON.stringify(catalog)).not.toContain('resultTemplate');
  });

  it('rejeita exame inexistente no cenário com NotFoundException', async () => {
    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: '33333333-3333-4333-8333-333333333333',
          scenarioId: '11111111-1111-4111-8111-111111111111',
          currentState: sampleState,
        }),
      },
      examination: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new ExaminationsService(
      prismaMock,
      new SimulationService(prismaMock),
    );

    await expect(
      service.requestExamination('33333333-3333-4333-8333-333333333333', {
        examinationCode: 'RESSONANCIA_CRANIO',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejeita solicitação duplicada na mesma sessão com ConflictException', async () => {
    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: '33333333-3333-4333-8333-333333333333',
          scenarioId: '11111111-1111-4111-8111-111111111111',
          currentState: sampleState,
        }),
      },
      examination: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'exam-1',
          code: 'HEMOGRAMA',
          name: 'Hemograma Completo',
          category: 'LABORATORY',
          processingDelayMs: 900,
          resultTemplate: sampleTemplate,
        }),
      },
      examinationResult: {
        findUnique: vi.fn().mockResolvedValue({ id: 'res-1' }),
      },
    } as unknown as PrismaService;

    const service = new ExaminationsService(
      prismaMock,
      new SimulationService(prismaMock),
    );

    await expect(
      service.requestExamination('33333333-3333-4333-8333-333333333333', {
        examinationCode: 'HEMOGRAMA',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('solicita exame válido em PROCESSING, oculta resultado inicial e grava EXAMINATION_REQUESTED', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';
    const scenarioId = '11111111-1111-4111-8111-111111111111';

    const txMock = {
      examinationResult: {
        create: vi.fn().mockResolvedValue({
          id: 'res-1',
          sessionId,
          examinationId: 'exam-1',
          status: 'PROCESSING',
          availableAt: new Date(Date.now() + 900),
          structuredData: sampleTemplate.structuredData,
          imageUrl: null,
          imageAlt: null,
          reportText: sampleTemplate.reportText,
          requestedAt: baseDate,
          completedAt: null,
          examination: {
            id: 'exam-1',
            code: 'HEMOGRAMA',
            name: 'Hemograma Completo',
            category: 'LABORATORY',
          },
        }),
      },
      session: {
        update: vi.fn().mockResolvedValue({}),
      },
      sessionEvent: {
        create: vi.fn().mockResolvedValue({
          id: 'ev-1',
          sessionId,
          type: 'EXAMINATION_REQUESTED',
          description: 'Exame solicitado',
          payload: null,
          createdAt: baseDate,
        }),
      },
    };

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          scenarioId,
          currentState: sampleState,
          scenario: { scenarioRules: null },
        }),
      },
      examination: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'exam-1',
          code: 'HEMOGRAMA',
          name: 'Hemograma Completo',
          category: 'LABORATORY',
          processingDelayMs: 900,
          resultTemplate: sampleTemplate,
        }),
      },
      examinationResult: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof txMock) => Promise<unknown>) =>
          callback(txMock),
      ),
    } as unknown as PrismaService;

    const service = new ExaminationsService(
      prismaMock,
      new SimulationService(prismaMock),
    );
    const created = await service.requestExamination(sessionId, {
      examinationCode: 'hemograma',
    });

    expect(created.status).toBe('PROCESSING');
    expect(created.structuredData).toBeNull();
    expect(created.reportText).toBeNull();
    expect(txMock.sessionEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          sessionId,
          type: 'EXAMINATION_REQUESTED',
        }),
      }),
    );
  });

  it('finaliza exames PROCESSING após availableAt em GET /sessions/:id/examinations', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';
    const pastAvailableAt = new Date(Date.now() - 1000);

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({ id: sessionId }),
      },
      examinationResult: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'res-1',
            sessionId,
            examinationId: 'exam-1',
            status: 'PROCESSING',
            availableAt: pastAvailableAt,
            structuredData: sampleTemplate.structuredData,
            imageUrl: null,
            imageAlt: null,
            reportText: sampleTemplate.reportText,
            requestedAt: baseDate,
            completedAt: null,
            examination: {
              id: 'exam-1',
              code: 'HEMOGRAMA',
              name: 'Hemograma Completo',
              category: 'LABORATORY',
            },
          },
        ]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    } as unknown as PrismaService;

    const service = new ExaminationsService(
      prismaMock,
      new SimulationService(prismaMock),
    );
    const list = await service.listRequested(sessionId);

    expect(prismaMock.examinationResult.updateMany).toHaveBeenCalledTimes(1);
    expect(list).toHaveLength(1);
    expect(list[0]?.status).toBe('COMPLETED');
    expect(list[0]?.structuredData).toHaveLength(1);
    expect(list[0]?.reportText).toBe(sampleTemplate.reportText);
  });
});

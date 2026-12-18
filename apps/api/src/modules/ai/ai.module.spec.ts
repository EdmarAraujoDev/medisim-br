import { BadGatewayException, NotFoundException } from '@nestjs/common';
import type { PatientState } from '@medisim/shared-types';
import { describe, expect, it, vi } from 'vitest';
import type { SessionWithPrismaRelations } from '../../common/mappers/clinical.mapper';
import type { PrismaService } from '../database/prisma.service';
import { SimulationService } from '../simulation/simulation.service';
import type { AiProviderClient } from './ai-provider.client';
import { parseAndValidatePatientAgentResponse } from './ai-response.validator';
import { AiService } from './ai.service';
import { buildAllowedPatientContext } from './patient-context.filter';

const baseDate = new Date('2026-12-18T11:00:00.000Z');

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
      id: 'lesao-antebraco-direito-01',
      bodyRegion: 'RIGHT_FOREARM',
      label: 'Lesão eritematosa em antebraço direito',
      positionOffset: [0, 0.02, 0.038],
      radius: 0.028,
      colorHex: '#c94a4a',
      description: 'Placa eritematosa descamativa ovalada (~2,5 cm).',
    },
  ],
  reportedSymptoms: [
    {
      id: 'prurido-leve',
      label: 'Prurido leve ocasional',
      bodyRegion: 'RIGHT_FOREARM',
      onset: 'Há 3 semanas',
      intensity: 'Leve',
      status: 'reported',
      reportedAt: '2026-12-18T11:00:00.000Z',
    },
  ],
};

function createSessionFixture(): SessionWithPrismaRelations {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    patientId: '22222222-2222-4222-8222-222222222222',
    scenarioId: '11111111-1111-4111-8111-111111111111',
    status: 'ACTIVE',
    currentState: sampleState as unknown as SessionWithPrismaRelations['currentState'],
    startedAt: baseDate,
    updatedAt: baseDate,
    endedAt: null,
    patient: {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Roberto Almeida',
      age: 52,
      sex: 'MASCULINO',
      medicalRecordCode: 'MED-2026-0001',
      isFictional: true,
      createdAt: baseDate,
      updatedAt: baseDate,
      record: {
        id: '44444444-4444-4444-8444-444444444444',
        patientId: '22222222-2222-4222-8222-222222222222',
        chiefComplaint: 'Lesão cutânea no antebraço direito há 3 semanas.',
        clinicalHistory: 'Exposição solar em jardinagem.',
        allergies: ['Dipirona'],
        medications: ['Losartana 50 mg'],
        notes: 'NOTA INTERNA CONFIDENCIAL DO INSTRUTOR',
        createdAt: baseDate,
        updatedAt: baseDate,
      },
    },
    scenario: {
      id: '11111111-1111-4111-8111-111111111111',
      patientId: '22222222-2222-4222-8222-222222222222',
      slug: 'roberto-almeida-dermatologia-antebraco',
      title: 'Avaliação Dermatológica',
      description: 'Descrição do cenário',
      specialty: 'Dermatologia',
      initialState: sampleState as unknown as SessionWithPrismaRelations['scenario']['initialState'],
      scenarioRules: null,
      evaluationCriteria: null,
      createdAt: baseDate,
      updatedAt: baseDate,
    },
    findings: [
      {
        id: '55555555-5555-4555-8555-555555555555',
        sessionId: '33333333-3333-4333-8333-333333333333',
        bodyRegion: 'RIGHT_ARM',
        location: 'Antebraço direito',
        size: '2,5 cm',
        color: 'Eritematosa',
        shape: 'Placa ovalada',
        surface: 'Descamativa',
        observation: 'Achado secreto do aluno',
        createdAt: baseDate,
        updatedAt: baseDate,
      },
    ],
    events: [
      {
        id: '66666666-6666-4666-8666-666666666666',
        sessionId: '33333333-3333-4333-8333-333333333333',
        type: 'SESSION_STARTED',
        description: 'Sessão iniciada',
        payload: null,
        createdAt: baseDate,
      },
      {
        id: '77777777-7777-4777-8777-777777777777',
        sessionId: '33333333-3333-4333-8333-333333333333',
        type: 'PATIENT_QUESTION_ASKED',
        description: 'Quando começou?',
        payload: {
          question: 'Quando começou?',
          answer: 'Há cerca de 3 semanas.',
        },
        createdAt: baseDate,
      },
    ],
  };
}

describe('Filtro de contexto e validação da IA (apps/api/src/modules/ai)', () => {
  it('filtra estritamente o contexto permitido e omite notas internas, achados e IDs', () => {
    const context = buildAllowedPatientContext(createSessionFixture());

    expect(context.patientName).toBe('Roberto Almeida');
    expect(context.age).toBe(52);
    expect(context.allergies).toEqual(['Dipirona']);
    expect(context.revealedSymptoms).toHaveLength(1);
    expect(context.previousTurns).toEqual([
      { question: 'Quando começou?', answer: 'Há cerca de 3 semanas.' },
    ]);

    const serialized = JSON.stringify(context);
    expect(serialized).not.toContain('MED-2026-0001');
    expect(serialized).not.toContain('NOTA INTERNA CONFIDENCIAL');
    expect(serialized).not.toContain('Achado secreto do aluno');
    expect(serialized).not.toContain('33333333-3333-4333-8333-333333333333');
  });

  it('rejeita resposta da IA que não é JSON válido', () => {
    expect(() =>
      parseAndValidatePatientAgentResponse('Olá doutor, texto solto sem JSON.'),
    ).toThrow(BadGatewayException);
  });

  it('rejeita resposta JSON fora do schema Zod (status inválido ou campo ausente)', () => {
    const invalidSchemaJson = JSON.stringify({
      answer: 'Estou sentindo coceira leve.',
      reportedSymptoms: [
        {
          id: 'sintoma-1',
          label: 'Coceira',
          status: 'confirmed',
        },
      ],
    });

    expect(() =>
      parseAndValidatePatientAgentResponse(invalidSchemaJson),
    ).toThrow(BadGatewayException);
  });

  it('rejeita resposta da IA que tenta revelar diagnóstico médico', () => {
    const leakedDiagnosisJson = JSON.stringify({
      answer: 'Doutor, eu tenho psoríase no braço direito.',
      reportedSymptoms: [],
    });

    expect(() =>
      parseAndValidatePatientAgentResponse(leakedDiagnosisJson),
    ).toThrow(BadGatewayException);
  });

  it('persiste resposta válida mockada em session_events e atualiza sintomas reported', async () => {
    const sessionFixture = createSessionFixture();

    const txMock = {
      session: {
        update: vi.fn().mockResolvedValue({}),
      },
      sessionEvent: {
        create: vi.fn().mockResolvedValue({
          id: '88888888-8888-4888-8888-888888888888',
          sessionId: sessionFixture.id,
          type: 'PATIENT_QUESTION_ASKED',
          description: 'A mancha descama?',
          payload: {
            question: 'A mancha descama?',
            answer: 'Sim, noto uma descamação leve no antebraço direito.',
            reportedSymptoms: [
              {
                id: 'descamacao-antebraco',
                label: 'Descamação leve em antebraço direito',
                bodyRegion: 'RIGHT_FOREARM',
                onset: 'Há 3 semanas',
                intensity: 'Leve',
                status: 'reported',
                reportedAt: '2026-12-18T11:30:00.000Z',
              },
            ],
          },
          createdAt: baseDate,
        }),
      },
    };

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue(sessionFixture),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof txMock) => Promise<unknown>) =>
          callback(txMock),
      ),
    } as unknown as PrismaService;

    const aiClientMock = {
      generateReply: vi.fn().mockResolvedValue(
        JSON.stringify({
          answer: 'Sim, noto uma descamação leve no antebraço direito.',
          reportedSymptoms: [
            {
              id: 'descamacao-antebraco',
              label: 'Descamação leve em antebraço direito',
              bodyRegion: 'RIGHT_FOREARM',
              onset: 'Há 3 semanas',
              intensity: 'Leve',
              status: 'reported',
            },
          ],
        }),
      ),
    } as unknown as AiProviderClient;

    const service = new AiService(
      prismaMock,
      aiClientMock,
      new SimulationService(prismaMock),
    );
    const result = await service.askQuestion(sessionFixture.id, {
      question: 'A mancha descama?',
    });

    expect(result.answer).toContain('descamação leve');
    expect(result.reportedSymptoms).toHaveLength(1);
    expect(result.reportedSymptoms[0]?.status).toBe('reported');
    expect(result.allReportedSymptoms).toHaveLength(2);
    expect(txMock.session.update).toHaveBeenCalledTimes(1);
    expect(txMock.sessionEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          sessionId: sessionFixture.id,
          type: 'PATIENT_QUESTION_ASKED',
        }),
      }),
    );
  });

  it('aborta persistência quando a API de IA mockada retorna payload fora do padrão', async () => {
    const sessionFixture = createSessionFixture();
    const transactionSpy = vi.fn();

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue(sessionFixture),
      },
      $transaction: transactionSpy,
    } as unknown as PrismaService;

    const aiClientMock = {
      generateReply: vi.fn().mockResolvedValue('{"unexpected": true}'),
    } as unknown as AiProviderClient;

    const service = new AiService(
      prismaMock,
      aiClientMock,
      new SimulationService(prismaMock),
    );

    await expect(
      service.askQuestion(sessionFixture.id, {
        question: 'Como está a pele?',
      }),
    ).rejects.toThrow(BadGatewayException);

    expect(transactionSpy).not.toHaveBeenCalled();
  });

  it('lança NotFoundException quando a sessão não existe', async () => {
    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const aiClientMock = {
      generateReply: vi.fn(),
    } as unknown as AiProviderClient;

    const service = new AiService(
      prismaMock,
      aiClientMock,
      new SimulationService(prismaMock),
    );

    await expect(
      service.askQuestion('99999999-9999-4999-8999-999999999999', {
        question: 'Olá?',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});

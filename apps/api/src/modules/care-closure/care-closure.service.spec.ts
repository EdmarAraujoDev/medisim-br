import { BadRequestException } from '@nestjs/common';
import { DEFAULT_EVALUATION_CRITERIA, DEFAULT_SCENARIO_RULES } from '@medisim/clinical-rules';
import type { PatientState } from '@medisim/shared-types';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { SimulationService } from '../simulation/simulation.service';
import { CareClosureService } from './care-closure.service';

const baseDate = new Date('2026-12-18T12:15:00.000Z');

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

describe('CareClosureService', () => {
  it('desencadeia deterioração crítica (anafilaxia) ao administrar medicação com alergia registrada', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';

    const txMock = {
      session: { update: vi.fn().mockResolvedValue({}) },
      sessionEvent: {
        create: vi.fn().mockResolvedValue({
          id: 'ev-allergy',
          sessionId,
          type: 'MEDICATION_ADMINISTERED',
          description: 'ALERTA: Medicação administrada com alergia',
          payload: { code: 'DIPIRONA_500MG' },
          createdAt: baseDate,
        }),
      },
    };

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          status: 'ACTIVE',
          scenarioId: '11111111-1111-4111-8111-111111111111',
          currentState: sampleState,
          patient: {
            record: {
              allergies: ['Dipirona (relato prévio de urticária)'],
            },
          },
          scenario: { scenarioRules: DEFAULT_SCENARIO_RULES },
        }),
      },
      medication: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'med-dip',
          code: 'DIPIRONA_500MG',
          name: 'Dipirona Sódica 500 mg (fictício)',
          presentation: 'Comprimido',
          dosage: '500 mg',
          route: 'Via oral',
          description: 'Contraindicado',
          allergenKeywords: ['dipirona'],
          isSafeInScenario: false,
          isAvailable: true,
        }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof txMock) => Promise<unknown>) =>
          callback(txMock),
      ),
    } as unknown as PrismaService;

    const service = new CareClosureService(
      prismaMock,
      new SimulationService(prismaMock),
    );

    const result = await service.administerMedication(sessionId, {
      medicationCode: 'DIPIRONA_500MG',
    });

    expect(result.currentState.statusStage).toBe('critical');
    expect(result.currentState.vitalSigns.bloodPressureSystolic).toBeLessThan(85);
    expect(result.currentState.vitalSigns.oxygenSaturation).toBeLessThan(86);
    expect(result.medication.matchedAllergy).toContain('Dipirona');
  });

  it('bloqueia medicação, intervenção e encerramento quando a sessão está ENDED_DECEASED', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';
    const deceasedState: PatientState = {
      ...sampleState,
      statusStage: 'deceased',
      clinicalStatus: 'Óbito Simulado',
      causeOfDeath: 'Choque anafilático por administração de Penicilina',
      vitalSigns: {
        ...sampleState.vitalSigns,
        bloodPressureSystolic: 0,
        bloodPressureDiastolic: 0,
        heartRate: 0,
        respiratoryRate: 0,
        oxygenSaturation: 0,
      },
    };

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          status: 'ENDED_DECEASED',
          scenarioId: '11111111-1111-4111-8111-111111111111',
          currentState: deceasedState,
          patient: { record: { allergies: [] } },
          scenario: { scenarioRules: DEFAULT_SCENARIO_RULES },
        }),
      },
    } as unknown as PrismaService;

    const service = new CareClosureService(
      prismaMock,
      new SimulationService(prismaMock),
    );

    await expect(
      service.administerMedication(sessionId, {
        medicationCode: 'EMOLIENTE_NEUTRO',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.performIntervention(sessionId, {
        interventionCode: 'COMPRESSA_FRIA_LOCAL',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.dischargeSession(sessionId, {
        decision: 'ALTA',
        dischargeNotes: 'Tentativa após óbito',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('administra medicação segura, aciona motor clínico e grava MEDICATION_ADMINISTERED', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';

    const txMock = {
      session: { update: vi.fn().mockResolvedValue({}) },
      sessionEvent: {
        create: vi.fn().mockResolvedValue({
          id: 'ev-1',
          sessionId,
          type: 'MEDICATION_ADMINISTERED',
          description: 'Medicação administrada',
          payload: { code: 'EMOLIENTE_NEUTRO' },
          createdAt: baseDate,
        }),
      },
    };

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          scenarioId: '11111111-1111-4111-8111-111111111111',
          currentState: sampleState,
          patient: {
            record: { allergies: ['Dipirona'] },
          },
          scenario: { scenarioRules: DEFAULT_SCENARIO_RULES },
        }),
      },
      medication: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'med-1',
          code: 'EMOLIENTE_NEUTRO',
          name: 'Emoliente Dermatológico Neutro',
          dosage: 'Aplicação tópica fina',
          route: 'Tópica',
          description: 'Hidratação suave',
          allergenKeywords: [],
          isSafeInScenario: true,
        }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof txMock) => Promise<unknown>) =>
          callback(txMock),
      ),
    } as unknown as PrismaService;

    const service = new CareClosureService(
      prismaMock,
      new SimulationService(prismaMock),
    );
    const result = await service.administerMedication(sessionId, {
      medicationCode: 'EMOLIENTE_NEUTRO',
    });

    expect(result.medication.code).toBe('EMOLIENTE_NEUTRO');
    expect(result.currentState.vitalSigns.heartRate).toBe(74);
    expect(result.currentState.vitalSigns.painScale).toBe(0);
    expect(txMock.sessionEvent.create).toHaveBeenCalledTimes(2);
  });

  it('bloqueia procedimento com látex pela alergia registrada', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          scenarioId: '11111111-1111-4111-8111-111111111111',
          currentState: sampleState,
          patient: {
            record: { allergies: ['Látex (irritação cutânea leve)'] },
          },
          scenario: { scenarioRules: DEFAULT_SCENARIO_RULES },
        }),
      },
      intervention: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'int-latex',
          code: 'CURATIVO_LUVAS_LATEX',
          name: 'Procedimento com luvas de látex',
          category: 'Contraindicado',
          description: 'Contém látex',
          allergenKeywords: ['látex', 'latex'],
          isAllowedInScenario: false,
        }),
      },
    } as unknown as PrismaService;

    const service = new CareClosureService(
      prismaMock,
      new SimulationService(prismaMock),
    );

    await expect(
      service.performIntervention(sessionId, {
        interventionCode: 'CURATIVO_LUVAS_LATEX',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('calcula e persiste pontuação determinística em GET /sessions/:id/evaluation', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';

    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          scenario: { evaluationCriteria: DEFAULT_EVALUATION_CRITERIA },
          findings: [{ bodyRegion: 'RIGHT_ARM', location: 'Antebraço direito' }],
          events: [
            { type: 'PATIENT_QUESTION_ASKED', payload: {} },
            { type: 'PATIENT_QUESTION_ASKED', payload: {} },
            {
              type: 'MEDICATION_ADMINISTERED',
              payload: { code: 'EMOLIENTE_NEUTRO' },
            },
            {
              type: 'INTERVENTION_PERFORMED',
              payload: { code: 'COMPRESSA_FRIA_LOCAL' },
            },
          ],
          examinationResults: [],
          evaluation: {
            primaryDiagnosis: 'Dermatite actínica em antebraço direito',
            differentialDiagnoses: ['Ceratose actínica'],
            justification:
              'Placa eritemato-descamativa após exposição solar crônica.',
            dischargeDecision: 'ENCAMINHAR',
            dischargeNotes: 'Encaminhar para dermatologia ambulatorial.',
          },
        }),
      },
      evaluation: {
        upsert: vi.fn().mockResolvedValue({
          id: 'eval-1',
          sessionId,
          primaryDiagnosis: 'Dermatite actínica em antebraço direito',
          differentialDiagnoses: ['Ceratose actínica'],
          justification:
            'Placa eritemato-descamativa após exposição solar crônica.',
          dischargeDecision: 'ENCAMINHAR',
          dischargeNotes: 'Encaminhar para dermatologia ambulatorial.',
          totalScore: 100,
          maxScore: 100,
          breakdown: [],
          strengths: ['OK'],
          omissions: [],
          unnecessaryExams: [],
          learningPoints: DEFAULT_EVALUATION_CRITERIA.learningPoints,
          evaluatedAt: baseDate,
        }),
      },
    } as unknown as PrismaService;

    const service = new CareClosureService(
      prismaMock,
      new SimulationService(prismaMock),
    );
    const report = await service.getEvaluation(sessionId);

    expect(report.totalScore).toBe(100);
    expect(report.percentage).toBe(100);
    expect(prismaMock.evaluation.upsert).toHaveBeenCalledTimes(1);
  });

  it('sinaliza matchedAllergy no catálogo e bloqueia via selecionada incompatível', async () => {
    const sessionId = '33333333-3333-4333-8333-333333333333';
    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: sessionId,
          scenarioId: '11111111-1111-4111-8111-111111111111',
          currentState: sampleState,
          patient: {
            record: {
              allergies: ['Dipirona (relato prévio de urticária)'],
            },
          },
          scenario: { scenarioRules: DEFAULT_SCENARIO_RULES },
          events: [],
        }),
      },
      medication: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'med-dip',
            code: 'DIPIRONA_500MG',
            name: 'Dipirona Sódica 500 mg (fictício)',
            presentation: 'Comprimido 500 mg',
            dosage: '500 mg',
            route: 'VO',
            description: 'Contraindicada',
            allergenKeywords: ['dipirona'],
            isSafeInScenario: false,
            isAvailable: true,
            simulatedEffects: null,
          },
        ]),
        findUnique: vi.fn().mockResolvedValue({
          id: 'med-lor',
          code: 'LORATADINA_10MG',
          name: 'Loratadina 10 mg (fictício)',
          presentation: 'Comprimido 10 mg',
          dosage: '10 mg',
          route: 'VO',
          description: 'Anti-histamínico',
          allergenKeywords: [],
          isSafeInScenario: true,
          isAvailable: true,
          simulatedEffects: { summary: 'Alívio de prurido' },
        }),
      },
    } as unknown as PrismaService;

    const service = new CareClosureService(
      prismaMock,
      new SimulationService(prismaMock),
    );

    const catalog = await service.getMedicationCatalog(sessionId);
    expect(catalog[0]?.matchedAllergy).toBe(
      'Dipirona (relato prévio de urticária)',
    );

    await expect(
      service.administerMedication(sessionId, {
        medicationCode: 'LORATADINA_10MG',
        selectedRoute: 'IV',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});

import { SCENARIO_CASES } from '@medisim/clinical-rules';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { ScenariosService } from './scenarios.service';

describe('ScenariosService', () => {
  it('retorna os 5 cenários clínicos completos com metadados de triagem e progresso do usuário', async () => {
    const now = new Date('2026-12-18T14:00:00.000Z');
    const mockScenarios = SCENARIO_CASES.map((item, idx) => ({
      id: `00000000-0000-4000-8000-00000000000${idx + 1}`,
      patientId: `10000000-0000-4000-8000-00000000000${idx + 1}`,
      slug: item.slug,
      title: item.title,
      description: item.description,
      specialty: item.specialty,
      difficulty: item.difficulty,
      triageLevel: item.triageLevel,
      estimatedMinutes: item.estimatedMinutes,
      sceneConfig: item.sceneConfig,
      initialState: item.initialState,
      scenarioRules: item.scenarioRules,
      evaluationCriteria: item.evaluationCriteria,
      createdAt: now,
      updatedAt: now,
      patient: {
        id: `10000000-0000-4000-8000-00000000000${idx + 1}`,
        name: item.patient.name,
        age: item.patient.age,
        sex: item.patient.sex,
        weightKg: item.patient.weightKg,
        medicalRecordCode: item.patient.medicalRecordCode,
        isFictional: true,
        createdAt: now,
        updatedAt: now,
        record: {
          id: `20000000-0000-4000-8000-00000000000${idx + 1}`,
          patientId: `10000000-0000-4000-8000-00000000000${idx + 1}`,
          chiefComplaint: item.record.chiefComplaint,
          clinicalHistory: item.record.clinicalHistory,
          allergies: item.record.allergies,
          medications: item.record.medications,
          notes: item.record.notes,
          createdAt: now,
          updatedAt: now,
        },
      },
    }));

    const prismaMock = {
      scenario: {
        findMany: vi.fn().mockResolvedValue(mockScenarios),
      },
      session: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: '33333333-3333-4333-8333-333333333333',
            scenarioId: mockScenarios[0]!.id,
            status: 'COMPLETED',
            evaluation: {
              totalScore: 95,
              maxScore: 100,
              evaluatedAt: now,
            },
          },
        ]),
      },
    } as unknown as PrismaService;

    const service = new ScenariosService(prismaMock);
    const result = await service.findAll('user-1');

    expect(result).toHaveLength(5);
    expect(result.map((s) => s.patient.name)).toEqual([
      'Roberto Almeida',
      'Mariana Costa',
      'Carlos Eduardo Silva',
      'Ana Beatriz Mendes',
      'João Pedro Oliveira',
    ]);
    expect(result[0]?.userProgress.status).toBe('COMPLETED');
    expect(result[0]?.userProgress.scorePercentage).toBe(95);
    expect(result[1]?.triageLevel).toBe('LARANJA');
    expect(result[2]?.triageLevel).toBe('VERMELHO');
    expect(result[1]?.userProgress.status).toBe('NEW');
  });
});

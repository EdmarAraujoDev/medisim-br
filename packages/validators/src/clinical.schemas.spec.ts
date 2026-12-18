import { describe, expect, it } from 'vitest';
import {
  askQuestionSchema,
  bodyRegionSchema,
  createFindingSchema,
  createSessionSchema,
  examinationTemplateSchema,
  patientAgentResponseSchema,
  patientStateSchema,
  requestExaminationSchema,
  sessionIdParamSchema,
} from './clinical.schemas';

describe('Schemas clínicos (packages/validators)', () => {
  it('aceita regiões anatômicas válidas e rejeita região inexistente', () => {
    expect(bodyRegionSchema.safeParse('RIGHT_FOREARM').success).toBe(true);

    const invalid = bodyRegionSchema.safeParse('INTERNAL_LIVER');
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.issues[0]?.message).toBe('Região anatômica inválida.');
    }
  });

  it('valida corretamente um achado dermatológico completo em pt-BR', () => {
    const result = createFindingSchema.safeParse({
      bodyRegion: 'RIGHT_FOREARM',
      location: 'Antebraço direito, face anterior',
      size: '2,5 cm x 1,8 cm',
      color: 'Eritematosa',
      shape: 'Placa ovalada',
      surface: 'Descamativa',
      observation:
        'Lesão bem delimitada, sem sinais de infecção secundária ou exsudato.',
    });

    expect(result.success).toBe(true);
  });

  it('rejeita achado com campos obrigatórios vazios ou curtos', () => {
    const result = createFindingSchema.safeParse({
      bodyRegion: 'RIGHT_FOREARM',
      location: 'A',
      size: '',
      color: 'R',
      shape: '',
      surface: '',
      observation: 'Ok',
    });

    expect(result.success).toBe(false);
  });

  it('valida UUID de sessão e payload de criação de sessão', () => {
    const validUuid = '550e8400-e29b-41d4-a716-446655440000';
    expect(createSessionSchema.safeParse({ scenarioId: validUuid }).success).toBe(true);
    expect(sessionIdParamSchema.safeParse({ id: validUuid }).success).toBe(true);
    expect(sessionIdParamSchema.safeParse({ id: 'nao-e-uuid' }).success).toBe(false);
  });

  it('valida o estado clínico completo do paciente (PatientState)', () => {
    const result = patientStateSchema.safeParse({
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
          label: 'Lesão cutânea',
          positionOffset: [0, 0.02, 0.038],
          radius: 0.028,
          colorHex: '#c94a4a',
          description: 'Placa eritematosa descamativa',
        },
      ],
    });

    expect(result.success).toBe(true);
  });

  it('valida pergunta ao paciente e resposta estruturada da IA', () => {
    expect(askQuestionSchema.safeParse({ question: 'Oi' }).success).toBe(false);
    expect(
      askQuestionSchema.safeParse({ question: 'Quando a lesão começou?' })
        .success,
    ).toBe(true);

    expect(
      patientAgentResponseSchema.safeParse({
        answer: 'Começou há cerca de três semanas.',
        reportedSymptoms: [
          {
            id: 'lesao-3-semanas',
            label: 'Lesão no antebraço direito há 3 semanas',
            bodyRegion: 'RIGHT_FOREARM',
            onset: 'Há 3 semanas',
            intensity: 'Leve',
            status: 'reported',
          },
        ],
      }).success,
    ).toBe(true);
  });

  it('valida solicitação e template de exames complementares', () => {
    expect(
      requestExaminationSchema.safeParse({ examinationCode: 'HEMOGRAMA' })
        .success,
    ).toBe(true);
    expect(
      requestExaminationSchema.safeParse({ examinationCode: '' }).success,
    ).toBe(false);
    expect(
      examinationTemplateSchema.safeParse({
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
      }).success,
    ).toBe(true);
  });
});

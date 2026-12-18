import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EVALUATION_CRITERIA,
  evaluateClinicalSession,
} from './evaluation-engine';

describe('Avaliação determinística (packages/clinical-rules)', () => {
  it('atribui 100% quando anamnese, exame, conduta, diagnóstico e alta estão completos sem exames desnecessários', () => {
    const report = evaluateClinicalSession(
      {
        findings: [{ bodyRegion: 'RIGHT_ARM', location: 'Antebraço direito' }],
        events: [
          { type: 'PATIENT_QUESTION_ASKED', payload: { question: 'Q1' } },
          { type: 'PATIENT_QUESTION_ASKED', payload: { question: 'Q2' } },
          {
            type: 'MEDICATION_ADMINISTERED',
            payload: { code: 'EMOLIENTE_NEUTRO' },
          },
          {
            type: 'INTERVENTION_PERFORMED',
            payload: { code: 'COMPRESSA_FRIA_LOCAL' },
          },
        ],
        requestedExaminations: [
          { code: 'HEMOGRAMA', name: 'Hemograma Completo' },
        ],
        primaryDiagnosis: 'Dermatite actínica / placa eritemato-descamativa',
        differentialDiagnoses: ['Ceratose actínica', 'Psoríase em placa'],
        justification:
          'Placa localizada após exposição solar crônica com sinais vitais estáveis.',
        dischargeDecision: 'ENCAMINHAR',
      },
      DEFAULT_EVALUATION_CRITERIA,
    );

    expect(report.totalScore).toBe(100);
    expect(report.maxScore).toBe(100);
    expect(report.percentage).toBe(100);
    expect(report.omissions).toHaveLength(0);
    expect(report.unnecessaryExams).toHaveLength(0);
    expect(report.strengths.length).toBeGreaterThanOrEqual(4);
  });

  it('penaliza exames desnecessários e lista omissões quando etapas não foram executadas', () => {
    const report = evaluateClinicalSession(
      {
        findings: [],
        events: [],
        requestedExaminations: [
          { code: 'RAIO_X', name: 'Raio-X de Tórax (PA)' },
          { code: 'ECG', name: 'Eletrocardiograma (ECG)' },
        ],
        primaryDiagnosis: null,
        differentialDiagnoses: [],
        justification: null,
        dischargeDecision: 'ALTA',
      },
      DEFAULT_EVALUATION_CRITERIA,
    );

    expect(report.unnecessaryExams).toHaveLength(2);
    expect(report.totalScore).toBe(9);
    expect(report.omissions.length).toBeGreaterThanOrEqual(3);
  });

  it('aplica penalidade determinística quando ação crítica precoce não é realizada', () => {
    const report = evaluateClinicalSession(
      {
        findings: [{ bodyRegion: 'CHEST', location: 'Precordio' }],
        events: [
          { type: 'PATIENT_QUESTION_ASKED', payload: { question: 'Q1' } },
          { type: 'PATIENT_QUESTION_ASKED', payload: { question: 'Q2' } },
          { type: 'MEDICATION_ADMINISTERED', payload: { code: 'AAS_300MG' } },
        ],
        requestedExaminations: [],
        primaryDiagnosis: 'Infarto agudo do miocárdio',
        differentialDiagnoses: ['Angina instável'],
        justification: 'Dor torácica opressiva irradiada com sudorese fria.',
        dischargeDecision: 'INTERNAR',
      },
      {
        ...DEFAULT_EVALUATION_CRITERIA,
        expectedFindingRegions: ['CHEST'],
        recommendedMedicationCodes: ['AAS_300MG'],
        recommendedInterventionCodes: ['REPOUSO_ABSOLUTO'],
        expectedDiagnosisKeywords: ['infarto'],
        expectedDischargeDecisions: ['INTERNAR'],
        criticalEarlyActions: {
          withinEvents: 4,
          anyOf: [{ type: 'EXAMINATION_REQUESTED', code: 'ECG' }],
          penaltyPoints: 20,
          message: 'ECG não solicitado precocemente.',
        },
      },
    );

    expect(report.breakdown.some((item) => item.pointsEarned === -20)).toBe(
      true,
    );
    expect(report.omissions).toContain('ECG não solicitado precocemente.');
  });
});

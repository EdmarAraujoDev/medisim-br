import type { PatientState, ScenarioRules } from '@medisim/shared-types';
import { describe, expect, it } from 'vitest';
import {
  ClinicalActionRejectedError,
  DEFAULT_SCENARIO_RULES,
  applyClinicalEvent,
} from './clinical-engine';

const baseState: PatientState = {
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

describe('Motor clínico determinístico (packages/clinical-rules)', () => {
  it('evolui sinais vitais e histórico de forma pura e determinística com time_elapsed', () => {
    const { nextState, summary } = applyClinicalEvent(
      baseState,
      { type: 'time_elapsed', minutes: 30 },
      DEFAULT_SCENARIO_RULES,
    );

    // Sem mutação no estado original
    expect(baseState.vitalSigns.heartRate).toBe(76);
    expect(baseState.evolutionNotes).toHaveLength(1);

    // +30 min = 2x blocos de 15 min
    expect(nextState.vitalSigns.heartRate).toBe(80);
    expect(nextState.vitalSigns.bloodPressureSystolic).toBe(132);
    expect(nextState.vitalSigns.bloodPressureDiastolic).toBe(84);
    expect(nextState.vitalSigns.temperatureCelsius).toBe(36.7);
    expect(nextState.vitalSigns.recordedAt).toBe('2026-12-18T10:30:00.000Z');
    expect(nextState.clinicalStatus).toBe('Estável');
    expect(nextState.evolutionNotes).toHaveLength(2);
    expect(summary).toContain('+30 min');
  });

  it('aplica intervenção permitida reduzindo frequência cardíaca, PA e dor', () => {
    const { nextState, summary } = applyClinicalEvent(
      baseState,
      { type: 'intervention', interventionCode: 'COMPRESSA_FRIA_LOCAL' },
      DEFAULT_SCENARIO_RULES,
      '2026-12-18T10:15:00.000Z',
    );

    expect(nextState.vitalSigns.heartRate).toBe(73);
    expect(nextState.vitalSigns.bloodPressureSystolic).toBe(124);
    expect(nextState.vitalSigns.bloodPressureDiastolic).toBe(80);
    expect(nextState.vitalSigns.painScale).toBe(0);
    expect(nextState.clinicalStatus).toBe('Confortável / Estável');
    expect(summary).toContain('Compressa fria local');
  });

  it('altera sinais vitais e status clínico para "Atenção clínica" ao ultrapassar limiares', () => {
    const elevatedBase: PatientState = {
      ...baseState,
      vitalSigns: {
        ...baseState.vitalSigns,
        heartRate: 98,
        bloodPressureSystolic: 138,
      },
    };

    const { nextState } = applyClinicalEvent(
      elevatedBase,
      { type: 'examination', code: 'RAIO_X', name: 'Raio-X de Tórax' },
      DEFAULT_SCENARIO_RULES,
    );

    expect(nextState.vitalSigns.heartRate).toBe(100);
    expect(nextState.vitalSigns.bloodPressureSystolic).toBe(140);
    expect(nextState.clinicalStatus).toBe('Atenção clínica');
  });

  it('bloqueia intervenções proibidas pelas regras do cenário', () => {
    expect(() =>
      applyClinicalEvent(
        baseState,
        { type: 'intervention', interventionCode: 'CORTICOIDE_TOPICO_EMPIRICO' },
        DEFAULT_SCENARIO_RULES,
      ),
    ).toThrow(ClinicalActionRejectedError);

    try {
      applyClinicalEvent(
        baseState,
        { type: 'intervention', interventionCode: 'INTERVENCAO_DESCONHECIDA' },
        DEFAULT_SCENARIO_RULES,
      );
      expect.fail('Deveria bloquear intervenção não permitida');
    } catch (error) {
      expect(error).toBeInstanceOf(ClinicalActionRejectedError);
      expect((error as ClinicalActionRejectedError).code).toBe(
        'UNSUPPORTED_INTERVENTION',
      );
    }
  });

  it('bloqueia avanço temporal inválido ou acima do limite do cenário', () => {
    const restrictedRules: ScenarioRules = {
      ...DEFAULT_SCENARIO_RULES,
      allowTimeProgression: false,
    };

    expect(() =>
      applyClinicalEvent(
        baseState,
        { type: 'time_elapsed', minutes: 15 },
        restrictedRules,
      ),
    ).toThrow(ClinicalActionRejectedError);

    expect(() =>
      applyClinicalEvent(
        baseState,
        { type: 'time_elapsed', minutes: 300 },
        DEFAULT_SCENARIO_RULES,
      ),
    ).toThrow(ClinicalActionRejectedError);
  });

  it('derruba PA e SpO2 após medicamento alérgico e evolui até óbito sem resgate', () => {
    const step1 = applyClinicalEvent(
      baseState,
      {
        type: 'allergic_medication',
        medicationCode: 'AMOXICILINA_500MG',
        medicationName: 'Amoxicilina 500 mg',
        allergen: 'Penicilina',
      },
      DEFAULT_SCENARIO_RULES,
    );

    expect(step1.nextState.statusStage).toBe('critical');
    expect(step1.nextState.vitalSigns.bloodPressureSystolic).toBeLessThan(85);
    expect(step1.nextState.vitalSigns.oxygenSaturation).toBeLessThan(86);

    // Omissão crítica em estado crítico -> entra em PCR (cardiac_arrest)
    const step2 = applyClinicalEvent(
      step1.nextState,
      { type: 'question', question: 'Está sentindo dor?', discoveredSymptomsCount: 0 },
      DEFAULT_SCENARIO_RULES,
    );
    const step3 = applyClinicalEvent(
      step2.nextState,
      { type: 'question', question: 'Qual sua idade?', discoveredSymptomsCount: 0 },
      DEFAULT_SCENARIO_RULES,
    );

    expect(step3.nextState.statusStage).toBe('cardiac_arrest');
    expect(step3.nextState.rescueWindowActionsLeft).toBe(2);

    // Falha na janela de resgate (2 ações irrelevantes) -> óbito simulado (deceased)
    const miss1 = applyClinicalEvent(
      step3.nextState,
      { type: 'question', question: 'Alô?', discoveredSymptomsCount: 0 },
      DEFAULT_SCENARIO_RULES,
    );
    expect(miss1.nextState.statusStage).toBe('cardiac_arrest');
    expect(miss1.nextState.rescueWindowActionsLeft).toBe(1);

    const miss2 = applyClinicalEvent(
      miss1.nextState,
      { type: 'question', question: 'Responda?', discoveredSymptomsCount: 0 },
      DEFAULT_SCENARIO_RULES,
    );

    expect(miss2.nextState.statusStage).toBe('deceased');
    expect(miss2.nextState.vitalSigns.heartRate).toBe(0);
    expect(miss2.nextState.vitalSigns.bloodPressureSystolic).toBe(0);
    expect(miss2.nextState.vitalSigns.bloodPressureDiastolic).toBe(0);
    expect(miss2.nextState.vitalSigns.respiratoryRate).toBe(0);
    expect(miss2.nextState.vitalSigns.oxygenSaturation).toBe(0);
    expect(miss2.nextState.causeOfDeath).toContain('Choque anafilático');
  });

  it('permite reverter parada cardiorrespiratória durante janela de resgate (cardiac_arrest -> warning)', () => {
    const pcrStep = applyClinicalEvent(
      baseState,
      {
        type: 'equipment',
        equipmentCode: 'DESFIBRILADOR',
        equipmentName: 'Desfibrilador / Cardioversor',
        action: 'activate',
      },
      DEFAULT_SCENARIO_RULES,
    );

    expect(pcrStep.nextState.statusStage).toBe('cardiac_arrest');
    expect(pcrStep.nextState.rescueWindowActionsLeft).toBe(2);

    const rescued = applyClinicalEvent(
      pcrStep.nextState,
      {
        type: 'intervention',
        interventionCode: 'RCP',
        label: 'Reanimação Cardiopulmonar',
      },
      DEFAULT_SCENARIO_RULES,
    );

    expect(rescued.nextState.statusStage).toBe('warning');
    expect(rescued.nextState.vitalSigns.heartRate).toBeGreaterThan(0);
    expect(rescued.nextState.rescueWindowActionsLeft).toBeNull();
  });

  it('bloqueia qualquer nova ação clínica após óbito simulado (deceased)', () => {
    const deceasedState: PatientState = {
      ...baseState,
      statusStage: 'deceased',
      clinicalStatus: 'Óbito Simulado',
      causeOfDeath: 'Parada cardiorrespiratória não revertida',
      vitalSigns: {
        ...baseState.vitalSigns,
        bloodPressureSystolic: 0,
        bloodPressureDiastolic: 0,
        heartRate: 0,
        respiratoryRate: 0,
        oxygenSaturation: 0,
      },
    };

    try {
      applyClinicalEvent(
        deceasedState,
        { type: 'time_elapsed', minutes: 15 },
        DEFAULT_SCENARIO_RULES,
      );
      expect.fail('Deveria bloquear ação após óbito');
    } catch (error) {
      expect(error).toBeInstanceOf(ClinicalActionRejectedError);
      expect((error as ClinicalActionRejectedError).code).toBe(
        'SESSION_DECEASED',
      );
    }
  });
});

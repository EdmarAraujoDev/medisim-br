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
});

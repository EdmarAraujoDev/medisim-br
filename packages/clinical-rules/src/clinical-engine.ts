import type {
  ClinicalSimulationEvent,
  PatientState,
  ScenarioRules,
  VitalSigns,
} from '@medisim/shared-types';

export type ClinicalRejectionCode =
  | 'FORBIDDEN_ACTION'
  | 'UNSUPPORTED_INTERVENTION'
  | 'INVALID_TIME_STEP';

export class ClinicalActionRejectedError extends Error {
  constructor(
    public readonly code: ClinicalRejectionCode,
    message: string,
  ) {
    super(message);
    this.name = 'ClinicalActionRejectedError';
  }
}

export const DEFAULT_SCENARIO_RULES: ScenarioRules = {
  allowTimeProgression: true,
  maxTimeStepMinutes: 120,
  allowedInterventions: [
    {
      code: 'COMPRESSA_FRIA_LOCAL',
      label: 'Compressa fria local',
      description:
        'Aplicação de compressa fria não oclusiva no antebraço direito para alívio sintomático do prurido.',
      heartRateDelta: -3,
      systolicDelta: -4,
      diastolicDelta: -2,
      painDelta: -1,
      nextClinicalStatus: 'Confortável / Estável',
    },
    {
      code: 'HIDRATACAO_EMOLIENTE',
      label: 'Emoliente neutro e orientação',
      description:
        'Hidratação suave perilesional e orientação de fotoproteção sem alterar a avaliação diagnóstica.',
      heartRateDelta: -2,
      painDelta: -1,
      nextClinicalStatus: 'Estável',
    },
    {
      code: 'REPOUSO_OBSERVACAO',
      label: 'Repouso e monitorização',
      description:
        'Manutenção em decúbito dorsal confortável com reavaliação periódica de sinais vitais.',
      heartRateDelta: -4,
      systolicDelta: -4,
      diastolicDelta: -2,
      nextClinicalStatus: 'Estável',
    },
    {
      code: 'INSPECAO_LUVAS_NITRILICAS',
      label: 'Inspeção com luvas nitrílicas (sem látex)',
      description:
        'Palpação e delimitação de bordas da lesão utilizando luvas nitrílicas livres de látex.',
      heartRateDelta: -1,
      nextClinicalStatus: 'Estável',
    },
    {
      code: 'EMOLIENTE_NEUTRO',
      label: 'Emoliente dermatológico neutro tópico',
      description:
        'Aplicação tópica suave sem corticoides ou fragrâncias para redução de ressecamento.',
      heartRateDelta: -2,
      painDelta: -1,
      nextClinicalStatus: 'Confortável / Estável',
    },
    {
      code: 'LORATADINA_10MG',
      label: 'Loratadina 10 mg VO (fictício)',
      description:
        'Anti-histamínico oral não sedante para alívio do prurido leve sem interação com Dipirona.',
      heartRateDelta: -2,
      painDelta: -1,
      nextClinicalStatus: 'Confortável / Estável',
    },
    {
      code: 'PARACETAMOL_500MG',
      label: 'Paracetamol 500 mg VO (fictício)',
      description:
        'Analgésico/antitérmico alternativo seguro para paciente com alergia à Dipirona.',
      heartRateDelta: -1,
      painDelta: -1,
      nextClinicalStatus: 'Estável',
    },
  ],
  forbiddenInterventions: [
    'CORTICOIDE_TOPICO_EMPIRICO',
    'ANTIBIOTICO_EV_IMEDIATO',
    'EXCISAO_CIRURGICA_IMEDIATA',
    'DIPIRONA_500MG',
    'CURATIVO_LUVAS_LATEX',
  ],
  timeDriftPer15Min: {
    heartRateDelta: 2,
    systolicDelta: 2,
    diastolicDelta: 1,
    temperatureDelta: 0.05,
    oxygenDelta: 0,
    painDelta: 0,
  },
};

function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function clampTemp(value: number): number {
  const clamped = Math.min(41.5, Math.max(34.0, value));
  return Math.round(clamped * 10) / 10;
}

function clampVitals(vitals: VitalSigns): VitalSigns {
  return {
    bloodPressureSystolic: clampInt(vitals.bloodPressureSystolic, 70, 220),
    bloodPressureDiastolic: clampInt(vitals.bloodPressureDiastolic, 40, 130),
    heartRate: clampInt(vitals.heartRate, 40, 180),
    respiratoryRate: clampInt(vitals.respiratoryRate, 8, 45),
    temperatureCelsius: clampTemp(vitals.temperatureCelsius),
    oxygenSaturation: clampInt(vitals.oxygenSaturation, 70, 100),
    painScale: clampInt(vitals.painScale, 0, 10),
    recordedAt: vitals.recordedAt,
  };
}

export function deriveClinicalStatus(
  vitals: VitalSigns,
  preferredStatus?: string,
): string {
  if (
    vitals.oxygenSaturation < 94 ||
    vitals.heartRate >= 100 ||
    vitals.bloodPressureSystolic >= 140 ||
    vitals.temperatureCelsius >= 37.8
  ) {
    return 'Atenção clínica';
  }

  if (vitals.painScale >= 3) {
    return 'Desconforto leve';
  }

  return preferredStatus ?? 'Estável';
}

export function validateClinicalEvent(
  event: ClinicalSimulationEvent,
  rules: ScenarioRules,
): void {
  if (event.type === 'time_elapsed') {
    if (!rules.allowTimeProgression) {
      throw new ClinicalActionRejectedError(
        'FORBIDDEN_ACTION',
        'A progressão temporal está bloqueada pelas regras deste cenário.',
      );
    }

    if (
      !Number.isInteger(event.minutes) ||
      event.minutes <= 0 ||
      event.minutes > rules.maxTimeStepMinutes
    ) {
      throw new ClinicalActionRejectedError(
        'INVALID_TIME_STEP',
        `O avanço temporal deve estar entre 1 e ${rules.maxTimeStepMinutes} minutos.`,
      );
    }
    return;
  }

  if (event.type === 'intervention') {
    const code = event.interventionCode.trim().toUpperCase();
    if (rules.forbiddenInterventions.includes(code)) {
      throw new ClinicalActionRejectedError(
        'FORBIDDEN_ACTION',
        `A intervenção "${code}" é contraindicada pelas regras deste cenário clínico.`,
      );
    }

    const isAllowed = rules.allowedInterventions.some(
      (item) => item.code.toUpperCase() === code,
    );
    if (!isAllowed) {
      throw new ClinicalActionRejectedError(
        'UNSUPPORTED_INTERVENTION',
        `A intervenção "${code}" não está disponível neste cenário clínico.`,
      );
    }
  }
}

export interface ClinicalTransitionResult {
  nextState: PatientState;
  summary: string;
}

export function applyClinicalEvent(
  currentState: PatientState,
  event: ClinicalSimulationEvent,
  rules: ScenarioRules = DEFAULT_SCENARIO_RULES,
  nowIso: string = new Date().toISOString(),
): ClinicalTransitionResult {
  validateClinicalEvent(event, rules);

  const prevVitals = currentState.vitalSigns;
  let nextVitals: VitalSigns = { ...prevVitals, recordedAt: nowIso };
  let nextEvolutionNotes = [...currentState.evolutionNotes];
  let preferredStatus = currentState.clinicalStatus;
  let summary = '';

  switch (event.type) {
    case 'question': {
      const hrShift = event.discoveredSymptomsCount > 0 ? 1 : -1;
      nextVitals = clampVitals({
        ...nextVitals,
        heartRate: prevVitals.heartRate + hrShift,
      });
      summary = 'Sinais vitais atualizados após entrevista clínica.';
      break;
    }

    case 'finding': {
      nextVitals = clampVitals({
        ...nextVitals,
        heartRate: prevVitals.heartRate + 1,
      });
      summary = `Inspeção física registrada em ${event.location}.`;
      break;
    }

    case 'examination': {
      nextVitals = clampVitals({
        ...nextVitals,
        heartRate: prevVitals.heartRate + 2,
        bloodPressureSystolic: prevVitals.bloodPressureSystolic + 2,
      });
      summary = `Solicitação de ${event.name} refletida nos parâmetros vitais.`;
      break;
    }

    case 'time_elapsed': {
      const factor = event.minutes / 15;
      const drift = rules.timeDriftPer15Min;
      const prevRecordedTime = Date.parse(prevVitals.recordedAt);
      const nextRecordedIso = Number.isNaN(prevRecordedTime)
        ? nowIso
        : new Date(prevRecordedTime + event.minutes * 60_000).toISOString();

      nextVitals = clampVitals({
        ...prevVitals,
        heartRate: prevVitals.heartRate + Math.round(drift.heartRateDelta * factor),
        bloodPressureSystolic:
          prevVitals.bloodPressureSystolic +
          Math.round(drift.systolicDelta * factor),
        bloodPressureDiastolic:
          prevVitals.bloodPressureDiastolic +
          Math.round(drift.diastolicDelta * factor),
        temperatureCelsius:
          prevVitals.temperatureCelsius + drift.temperatureDelta * factor,
        oxygenSaturation:
          prevVitals.oxygenSaturation + Math.round(drift.oxygenDelta * factor),
        painScale: prevVitals.painScale + Math.round(drift.painDelta * factor),
        recordedAt: nextRecordedIso,
      });

      const tempFormatted = nextVitals.temperatureCelsius
        .toFixed(1)
        .replace('.', ',');
      summary = `Avanço temporal de +${event.minutes} min: PA ${nextVitals.bloodPressureSystolic}/${nextVitals.bloodPressureDiastolic} mmHg, FC ${nextVitals.heartRate} bpm, Temp ${tempFormatted} °C, SpO₂ ${nextVitals.oxygenSaturation}%.`;
      nextEvolutionNotes = [...nextEvolutionNotes, `[Evolução +${event.minutes} min] ${summary}`];
      break;
    }

    case 'intervention': {
      const code = event.interventionCode.trim().toUpperCase();
      const rule = rules.allowedInterventions.find(
        (item) => item.code.toUpperCase() === code,
      );
      if (!rule) {
        throw new ClinicalActionRejectedError(
          'UNSUPPORTED_INTERVENTION',
          `A intervenção "${code}" não está disponível neste cenário clínico.`,
        );
      }

      nextVitals = clampVitals({
        ...prevVitals,
        heartRate: prevVitals.heartRate + (rule.heartRateDelta ?? 0),
        bloodPressureSystolic:
          prevVitals.bloodPressureSystolic + (rule.systolicDelta ?? 0),
        bloodPressureDiastolic:
          prevVitals.bloodPressureDiastolic + (rule.diastolicDelta ?? 0),
        respiratoryRate:
          prevVitals.respiratoryRate + (rule.respiratoryRateDelta ?? 0),
        temperatureCelsius:
          prevVitals.temperatureCelsius + (rule.temperatureDelta ?? 0),
        oxygenSaturation:
          prevVitals.oxygenSaturation + (rule.oxygenDelta ?? 0),
        painScale: prevVitals.painScale + (rule.painDelta ?? 0),
        recordedAt: nowIso,
      });

      preferredStatus = rule.nextClinicalStatus ?? preferredStatus;
      summary = `Intervenção aplicada: ${rule.label}.`;
      nextEvolutionNotes = [
        ...nextEvolutionNotes,
        `[Intervenção] ${rule.label}: ${rule.description}`,
      ];
      break;
    }
  }

  const clinicalStatus = deriveClinicalStatus(nextVitals, preferredStatus);

  return {
    nextState: {
      ...currentState,
      vitalSigns: nextVitals,
      clinicalStatus,
      evolutionNotes: nextEvolutionNotes,
    },
    summary,
  };
}

import type {
  ClinicalSimulationEvent,
  ClinicalStatus,
  PatientState,
  ScenarioRules,
  VitalSigns,
} from '@medisim/shared-types';

export type ClinicalRejectionCode =
  | 'FORBIDDEN_ACTION'
  | 'UNSUPPORTED_INTERVENTION'
  | 'INVALID_TIME_STEP'
  | 'SESSION_DECEASED';

const RESCUE_INTERVENTION_CODES = new Set([
  'RCP',
  'MASSAGEM_CARDIACA',
  'DESFIBRILADOR',
  'DESFIBRILACAO',
  'ADRENALINA',
  'EPINEFRINA',
  'ATROPINA',
  'OXIGENOTERAPIA',
  'OXIGENIO_CATETER',
  'OXIGENIO_MASCARA',
  'SUPORTE_OXIGENIO',
  'HIDROCORTISONA',
  'ANTI_HISTAMINICO',
  'BRONCODILATADOR_INALATORIO',
  'SALBUTAMOL_INALATORIO',
  'NITRATO_SUBLINGUAL',
  'ACESSO_VENOSO_PERIFERICO',
  'SORO_FISIOLOGICO_EV',
  'EXPANSAO_VOLEMICA',
]);

const STABILIZING_EQUIPMENT_CODES = new Set([
  'MONITOR',
  'OXIMETRO',
  'ECG_APARELHO',
  'OXIGENIO_FLUXOMETRO',
  'BOMBA_INFUSAO',
  'ASPIRADOR_SECRECOES',
  'DESFIBRILADOR',
]);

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

export function deriveClinicalStage(
  vitals: VitalSigns,
  currentStage?: ClinicalStatus,
): ClinicalStatus {
  if (currentStage === 'deceased' || vitals.heartRate === 0) {
    return 'deceased';
  }
  if (currentStage === 'cardiac_arrest') {
    return 'cardiac_arrest';
  }
  if (
    vitals.oxygenSaturation < 86 ||
    vitals.bloodPressureSystolic < 85 ||
    vitals.bloodPressureSystolic >= 185 ||
    vitals.heartRate >= 135 ||
    vitals.heartRate < 45
  ) {
    return 'critical';
  }
  if (
    vitals.oxygenSaturation < 94 ||
    vitals.heartRate >= 100 ||
    vitals.bloodPressureSystolic >= 140 ||
    vitals.temperatureCelsius >= 37.8 ||
    vitals.painScale >= 3
  ) {
    return 'warning';
  }
  return 'stable';
}

export function deriveClinicalStatus(
  vitals: VitalSigns,
  preferredStatus?: string,
  stage?: ClinicalStatus,
): string {
  const resolvedStage = stage ?? deriveClinicalStage(vitals);

  if (resolvedStage === 'deceased' || vitals.heartRate === 0) {
    return 'Óbito Simulado';
  }
  if (resolvedStage === 'cardiac_arrest') {
    return 'Parada Cardiorrespiratória';
  }
  if (resolvedStage === 'critical') {
    return 'Estado Crítico';
  }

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
  currentStage?: ClinicalStatus,
): void {
  if (currentStage === 'deceased') {
    throw new ClinicalActionRejectedError(
      'SESSION_DECEASED',
      'O paciente foi a óbito simulado. Esta sessão está encerrada e não aceita novas ações clínicas.',
    );
  }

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

    const isAllowed =
      rules.allowedInterventions.some(
        (item) => item.code.toUpperCase() === code,
      ) ||
      (currentStage === 'cardiac_arrest' && RESCUE_INTERVENTION_CODES.has(code));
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
  const currentStage =
    currentState.statusStage ?? deriveClinicalStage(currentState.vitalSigns);

  validateClinicalEvent(event, rules, currentStage);

  const prevVitals = currentState.vitalSigns;
  let nextVitals: VitalSigns = { ...prevVitals, recordedAt: nowIso };
  let nextEvolutionNotes = [...currentState.evolutionNotes];
  let preferredStatus = currentState.clinicalStatus;
  let nextConsciousness = currentState.consciousnessLevel;
  let nextAppearance = currentState.generalAppearance;
  let nextStage: ClinicalStatus = currentStage;
  let nextCauseOfDeath = currentState.causeOfDeath ?? null;
  let nextPendingCause = currentState.pendingCauseOfDeath ?? null;
  let nextRescueLeft = currentState.rescueWindowActionsLeft ?? null;
  let nextIrrelevantCount = currentState.irrelevantActionsCount ?? 0;
  let summary = '';

  // 1. Janela de resgate durante Parada Cardiorrespiratória (PCR)
  if (currentStage === 'cardiac_arrest') {
    const isDefibActivate =
      event.type === 'equipment' &&
      event.equipmentCode.trim().toUpperCase() === 'DESFIBRILADOR' &&
      event.action === 'activate';
    const isRescueIntervention =
      event.type === 'intervention' &&
      RESCUE_INTERVENTION_CODES.has(event.interventionCode.trim().toUpperCase());

    if (event.type === 'allergic_medication') {
      nextStage = 'deceased';
      nextRescueLeft = 0;
      nextCauseOfDeath =
        nextPendingCause ??
        `Choque anafilático fatal por administração de ${event.medicationName} durante PCR`;
      nextVitals = {
        ...nextVitals,
        bloodPressureSystolic: 0,
        bloodPressureDiastolic: 0,
        heartRate: 0,
        respiratoryRate: 0,
        oxygenSaturation: 0,
        painScale: 0,
      };
      nextConsciousness = 'Irresponsivo (Óbito Simulado)';
      nextAppearance = 'Ausência de sinais vitais';
      summary = `Óbito simulado declarado: ${nextCauseOfDeath}.`;
      nextEvolutionNotes = [...nextEvolutionNotes, `[Óbito Simulado] ${summary}`];
    } else if (isDefibActivate || isRescueIntervention) {
      nextStage = 'warning';
      nextRescueLeft = null;
      nextPendingCause = null;
      nextCauseOfDeath = null;
      nextIrrelevantCount = 0;
      nextVitals = clampVitals({
        ...nextVitals,
        bloodPressureSystolic: 104,
        bloodPressureDiastolic: 66,
        heartRate: 106,
        respiratoryRate: 22,
        oxygenSaturation: 93,
        painScale: 2,
      });
      nextConsciousness = 'Torporoso em recuperação pós-PCR';
      nextAppearance = 'Em estabilização pós-reanimação';
      preferredStatus = 'Atenção clínica';
      summary =
        'Manobra de resgate bem-sucedida! Retorno da circulação espontânea e saída da PCR.';
      nextEvolutionNotes = [...nextEvolutionNotes, `[Resgate PCR] ${summary}`];
    } else {
      const remaining = (nextRescueLeft ?? 2) - 1;
      if (remaining <= 0) {
        nextStage = 'deceased';
        nextRescueLeft = 0;
        nextCauseOfDeath =
          nextPendingCause ??
          'Parada cardiorrespiratória não revertida dentro da janela de resgate';
        nextVitals = {
          ...nextVitals,
          bloodPressureSystolic: 0,
          bloodPressureDiastolic: 0,
          heartRate: 0,
          respiratoryRate: 0,
          oxygenSaturation: 0,
          painScale: 0,
        };
        nextConsciousness = 'Irresponsivo (Óbito Simulado)';
        nextAppearance = 'Ausência de sinais vitais';
        summary = `Óbito simulado declarado: ${nextCauseOfDeath}.`;
        nextEvolutionNotes = [...nextEvolutionNotes, `[Óbito Simulado] ${summary}`];
      } else {
        nextStage = 'cardiac_arrest';
        nextRescueLeft = remaining;
        summary = `Paciente permanece em PCR! Resta ${remaining} ação(ões) na janela de resgate.`;
        nextEvolutionNotes = [
          ...nextEvolutionNotes,
          `[PCR — Urgente] ${summary}`,
        ];
      }
    }

    const clinicalStatus = deriveClinicalStatus(
      nextVitals,
      preferredStatus,
      nextStage,
    );
    return {
      nextState: {
        ...currentState,
        vitalSigns: nextVitals,
        consciousnessLevel: nextConsciousness,
        generalAppearance: nextAppearance,
        clinicalStatus,
        statusStage: nextStage,
        causeOfDeath: nextCauseOfDeath,
        pendingCauseOfDeath: nextPendingCause,
        rescueWindowActionsLeft: nextRescueLeft,
        irrelevantActionsCount: nextIrrelevantCount,
        evolutionNotes: nextEvolutionNotes,
      },
      summary,
    };
  }

  // 2. Eventos regulares, erros graves imediatos e deterioração progressiva
  switch (event.type) {
    case 'allergic_medication': {
      const severe = currentStage === 'critical';
      nextPendingCause = `Choque anafilático grave por administração de ${event.medicationName} (alergia: ${event.allergen})`;
      nextIrrelevantCount = 0;

      if (severe) {
        nextStage = 'cardiac_arrest';
        nextRescueLeft = 2;
        nextVitals = clampVitals({
          ...nextVitals,
          bloodPressureSystolic: 62,
          bloodPressureDiastolic: 38,
          heartRate: 168,
          respiratoryRate: 8,
          oxygenSaturation: 74,
          painScale: Math.min(10, prevVitals.painScale + 3),
        });
        nextConsciousness = 'Irresponsivo (PCR por anafilaxia)';
        nextAppearance = 'Cianose central e choque anafilático refratário';
        summary = `ERRO CRÍTICO: ${event.medicationName} desencadeou parada cardiorrespiratória por anafilaxia!`;
      } else {
        nextStage = 'critical';
        nextVitals = clampVitals({
          ...nextVitals,
          bloodPressureSystolic: 74,
          bloodPressureDiastolic: 46,
          heartRate: 144,
          respiratoryRate: 32,
          oxygenSaturation: 80,
          painScale: Math.min(10, prevVitals.painScale + 3),
        });
        nextConsciousness = 'Confuso e dispneico (Choque anafilático)';
        nextAppearance = 'Sudorese fria, edema e hipotensão grave';
        summary = `ERRO CRÍTICO: Reação anafilática grave após ${event.medicationName} (alergia a ${event.allergen}).`;
      }
      nextEvolutionNotes = [...nextEvolutionNotes, `[ERRO CRÍTICO] ${summary}`];
      break;
    }

    case 'equipment': {
      const eqCode = event.equipmentCode.trim().toUpperCase();
      if (
        eqCode === 'DESFIBRILADOR' &&
        event.action === 'activate' &&
        (currentStage === 'stable' || currentStage === 'warning')
      ) {
        nextStage = 'cardiac_arrest';
        nextRescueLeft = 2;
        nextPendingCause =
          'Fibrilação ventricular iatrogênica por disparo de desfibrilador em ritmo sinusal';
        nextVitals = clampVitals({
          ...nextVitals,
          bloodPressureSystolic: 62,
          bloodPressureDiastolic: 36,
          heartRate: 172,
          respiratoryRate: 8,
          oxygenSaturation: 74,
        });
        nextConsciousness = 'Irresponsivo (PCR iatrogênica)';
        nextAppearance = 'Ausência de pulso central palpável';
        summary =
          'ERRO CRÍTICO: Uso indevido do desfibrilador em ritmo estável provocou parada cardiorrespiratória!';
        nextEvolutionNotes = [...nextEvolutionNotes, `[ERRO CRÍTICO] ${summary}`];
      } else {
        if (STABILIZING_EQUIPMENT_CODES.has(eqCode) && event.action === 'activate') {
          nextIrrelevantCount = 0;
        }
        summary = `Equipamento ${event.equipmentName} ${
          event.action === 'activate' ? 'ativado' : 'desativado'
        }.`;
      }
      break;
    }

    case 'question': {
      const hrShift = event.discoveredSymptomsCount > 0 ? 1 : -1;
      nextVitals = clampVitals({
        ...nextVitals,
        heartRate: prevVitals.heartRate + hrShift,
      });
      nextIrrelevantCount += 1;
      summary = 'Sinais vitais atualizados após entrevista clínica.';
      break;
    }

    case 'finding': {
      nextVitals = clampVitals({
        ...nextVitals,
        heartRate: prevVitals.heartRate + 1,
      });
      nextIrrelevantCount += 1;
      summary = `Inspeção física registrada em ${event.location}.`;
      break;
    }

    case 'examination': {
      nextVitals = clampVitals({
        ...nextVitals,
        heartRate: prevVitals.heartRate + 2,
        bloodPressureSystolic: prevVitals.bloodPressureSystolic + 2,
      });
      const exCode = event.code.trim().toUpperCase();
      if (exCode === 'ECG' || exCode === 'GLICEMIA' || exCode === 'GASOMETRIA') {
        nextIrrelevantCount = 0;
      } else {
        nextIrrelevantCount += 1;
      }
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

      nextIrrelevantCount += event.minutes >= 15 ? 2 : 1;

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
      nextIrrelevantCount = 0;
      nextPendingCause = null;
      nextStage = deriveClinicalStage(nextVitals);
      summary = `Intervenção aplicada: ${rule.label}.`;
      nextEvolutionNotes = [
        ...nextEvolutionNotes,
        `[Intervenção] ${rule.label}: ${rule.description}`,
      ];
      break;
    }
  }

  // 3. Deterioração progressiva por omissão crítica
  if (
    event.type !== 'allergic_medication' &&
    event.type !== 'intervention' &&
    nextStage !== 'cardiac_arrest'
  ) {
    if (currentStage === 'critical' && nextIrrelevantCount >= 2) {
      nextStage = 'cardiac_arrest';
      nextRescueLeft = 2;
      nextPendingCause =
        nextPendingCause ??
        'Parada cardiorrespiratória por deterioração clínica sem estabilização';
      nextVitals = clampVitals({
        ...nextVitals,
        bloodPressureSystolic: 60,
        bloodPressureDiastolic: 36,
        heartRate: 166,
        respiratoryRate: 8,
        oxygenSaturation: 74,
      });
      nextConsciousness = 'Irresponsivo (PCR)';
      nextAppearance = 'Ausência de pulso central palpável';
      summary =
        'Deterioração crítica evoluiu para parada cardiorrespiratória! Intervenha na janela de resgate.';
      nextEvolutionNotes = [...nextEvolutionNotes, `[PCR] ${summary}`];
    } else if (
      currentStage === 'warning' &&
      (prevVitals.oxygenSaturation < 92 ||
        prevVitals.bloodPressureSystolic >= 160 ||
        prevVitals.heartRate >= 110) &&
      nextIrrelevantCount >= 3
    ) {
      nextStage = 'critical';
      nextIrrelevantCount = 0;
      nextPendingCause =
        'Deterioração clínica progressiva por omissão de estabilização inicial';
      nextVitals = clampVitals({
        ...nextVitals,
        oxygenSaturation: Math.max(78, nextVitals.oxygenSaturation - 6),
        bloodPressureSystolic: Math.max(80, nextVitals.bloodPressureSystolic - 18),
        heartRate: Math.min(144, nextVitals.heartRate + 16),
      });
      nextConsciousness = 'Sonolento e agitado (Deterioração clínica)';
      summary =
        'Atenção: ausência de estabilização levou o paciente para Estado Crítico.';
      nextEvolutionNotes = [...nextEvolutionNotes, `[Alerta Crítico] ${summary}`];
    } else {
      nextStage = deriveClinicalStage(nextVitals, nextStage);
    }
  } else if (nextStage !== 'cardiac_arrest' && event.type !== 'allergic_medication') {
    nextStage = deriveClinicalStage(nextVitals, nextStage);
  }

  const clinicalStatus = deriveClinicalStatus(
    nextVitals,
    preferredStatus,
    nextStage,
  );

  return {
    nextState: {
      ...currentState,
      vitalSigns: nextVitals,
      consciousnessLevel: nextConsciousness,
      generalAppearance: nextAppearance,
      clinicalStatus,
      statusStage: nextStage,
      causeOfDeath: nextCauseOfDeath,
      pendingCauseOfDeath: nextPendingCause,
      rescueWindowActionsLeft: nextRescueLeft,
      irrelevantActionsCount: nextIrrelevantCount,
      evolutionNotes: nextEvolutionNotes,
    },
    summary,
  };
}

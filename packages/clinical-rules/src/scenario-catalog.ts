import type {
  AllowedInterventionRule,
  EvaluationCriteria,
  ExaminationCategory,
  ExaminationParameterFlag,
  ExaminationTemplatePayload,
  LabResultRow,
  PatientSex,
  PatientState,
  SceneConfig,
  ScenarioDifficulty,
  ScenarioRules,
  TriageLevel,
} from '@medisim/shared-types';

/**
 * Cat\u00e1logo determin\u00edstico de casos cl\u00ednicos 100% fict\u00edcios e educacionais.
 * Consumido pelo seed do Prisma e pelos testes de integridade dos cen\u00e1rios.
 */

export type ClinicalEffect = Partial<
  Pick<
    AllowedInterventionRule,
    | 'heartRateDelta'
    | 'systolicDelta'
    | 'diastolicDelta'
    | 'respiratoryRateDelta'
    | 'temperatureDelta'
    | 'oxygenDelta'
    | 'painDelta'
    | 'nextClinicalStatus'
  >
>;

export interface CatalogExamination {
  code: string;
  name: string;
  category: ExaminationCategory;
  description: string;
  processingDelayMs: number;
  allergenKeywords?: string[];
  resultTemplate: ExaminationTemplatePayload;
}

export interface CatalogMedication {
  code: string;
  name: string;
  presentation: string;
  dosage: string;
  route: string;
  description: string;
  allergenKeywords: string[];
  isSafeInScenario: boolean;
  effectSummary: string;
  effect?: ClinicalEffect;
}

export interface CatalogIntervention {
  code: string;
  name: string;
  category: string;
  description: string;
  allergenKeywords: string[];
  isAllowedInScenario: boolean;
  effect?: ClinicalEffect;
}

export interface CatalogEquipment {
  code: string;
  name: string;
  category: string;
  description: string;
  isAvailable: boolean;
  status: 'IDLE' | 'IN_USE' | 'UNAVAILABLE';
}

export interface ScenarioCase {
  slug: string;
  title: string;
  description: string;
  specialty: string;
  difficulty: ScenarioDifficulty;
  triageLevel: TriageLevel;
  estimatedMinutes: number;
  patient: {
    name: string;
    age: number;
    sex: PatientSex;
    weightKg: number;
    medicalRecordCode: string;
  };
  record: {
    chiefComplaint: string;
    clinicalHistory: string;
    allergies: string[];
    medications: string[];
    notes: string;
  };
  initialState: PatientState;
  sceneConfig: SceneConfig;
  scenarioRules: ScenarioRules;
  evaluationCriteria: EvaluationCriteria;
  examinations: CatalogExamination[];
  medications: CatalogMedication[];
  interventions: CatalogIntervention[];
  equipments: CatalogEquipment[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function row(
  parameter: string,
  value: string,
  unit: string,
  referenceRange: string,
  flag: ExaminationParameterFlag = 'NORMAL',
): LabResultRow {
  return { parameter, value, unit, referenceRange, flag };
}

function labExam(
  code: string,
  name: string,
  description: string,
  processingDelayMs: number,
  rows: LabResultRow[],
  reportText: string,
  category: ExaminationCategory = 'LABORATORY',
): CatalogExamination {
  return {
    code,
    name,
    category,
    description,
    processingDelayMs,
    resultTemplate: {
      structuredData: rows,
      imageUrl: null,
      imageAlt: null,
      reportText,
    },
  };
}

function imagingExam(
  code: string,
  name: string,
  category: ExaminationCategory,
  description: string,
  processingDelayMs: number,
  imageUrl: string,
  imageAlt: string,
  reportText: string,
  rows: LabResultRow[] | null = null,
  allergenKeywords: string[] = [],
): CatalogExamination {
  return {
    code,
    name,
    category,
    description,
    processingDelayMs,
    allergenKeywords,
    resultTemplate: { structuredData: rows, imageUrl, imageAlt, reportText },
  };
}

function standardEquipments(
  monitorStatus: 'IDLE' | 'IN_USE',
): CatalogEquipment[] {
  return [
    {
      code: 'MONITOR',
      name: 'Monitor Multiparam\u00e9trico',
      category: 'Monitoriza\u00e7\u00e3o',
      description:
        'Monitoriza\u00e7\u00e3o cont\u00ednua de ECG (Deriva\u00e7\u00e3o II), frequ\u00eancia card\u00edaca, PA n\u00e3o invasiva e SpO\u2082.',
      isAvailable: true,
      status: monitorStatus,
    },
    {
      code: 'ESTETOSCOPIO',
      name: 'Estetosc\u00f3pio Cl\u00ednico',
      category: 'Exame F\u00edsico',
      description:
        'Ausculta card\u00edaca e pulmonar para avalia\u00e7\u00e3o do ritmo e do murm\u00fario vesicular.',
      isAvailable: true,
      status: 'IDLE',
    },
    {
      code: 'APARELHO_PA',
      name: 'Esfigmoman\u00f4metro (Aparelho de PA)',
      category: 'Exame F\u00edsico',
      description:
        'Aferi\u00e7\u00e3o oscilom\u00e9trica/auscultat\u00f3ria da press\u00e3o arterial sist\u00f3lica e diast\u00f3lica.',
      isAvailable: true,
      status: 'IDLE',
    },
    {
      code: 'OXIMETRO',
      name: 'Ox\u00edmetro de Pulso Digital',
      category: 'Monitoriza\u00e7\u00e3o',
      description:
        'Sensor digital para leitura cont\u00ednua de satura\u00e7\u00e3o perif\u00e9rica de oxig\u00eanio (SpO\u2082) e pulso.',
      isAvailable: true,
      status: 'IDLE',
    },
    {
      code: 'ECG_APARELHO',
      name: 'Eletrocardi\u00f3grafo Port\u00e1til (ECG)',
      category: 'Diagn\u00f3stico',
      description:
        'Equipamento de eletrocardiograma em 12 deriva\u00e7\u00f5es para registro gr\u00e1fico do ritmo card\u00edaco.',
      isAvailable: true,
      status: 'IDLE',
    },
    {
      code: 'CARRINHO_MEDICACAO',
      name: 'Carrinho de Medica\u00e7\u00e3o e Emerg\u00eancia',
      category: 'Medica\u00e7\u00e3o',
      description:
        'Esta\u00e7\u00e3o m\u00f3vel com f\u00e1rmacos padronizados, bandeja de preparo e checklist de seguran\u00e7a MAR.',
      isAvailable: true,
      status: 'IDLE',
    },
  ];
}

function med(
  code: string,
  name: string,
  presentation: string,
  dosage: string,
  route: string,
  description: string,
  effectSummary: string,
  options: {
    allergenKeywords?: string[];
    safe?: boolean;
    effect?: ClinicalEffect;
  } = {},
): CatalogMedication {
  return {
    code,
    name,
    presentation,
    dosage,
    route,
    description,
    allergenKeywords: options.allergenKeywords ?? [],
    isSafeInScenario: options.safe ?? true,
    effectSummary,
    effect: options.effect,
  };
}

function intervention(
  code: string,
  name: string,
  category: string,
  description: string,
  options: {
    allergenKeywords?: string[];
    allowed?: boolean;
    effect?: ClinicalEffect;
  } = {},
): CatalogIntervention {
  return {
    code,
    name,
    category,
    description,
    allergenKeywords: options.allergenKeywords ?? [],
    isAllowedInScenario: options.allowed ?? true,
    effect: options.effect,
  };
}

/** Gera as regras determin\u00edsticas do motor cl\u00ednico a partir dos efeitos declarados. */
export function buildScenarioRules(
  meds: CatalogMedication[],
  interventions: CatalogIntervention[],
  drift: ScenarioRules['timeDriftPer15Min'],
): ScenarioRules {
  const allowed: AllowedInterventionRule[] = [];

  for (const item of meds) {
    if (item.isSafeInScenario && item.effect) {
      allowed.push({
        code: item.code,
        label: item.name,
        description: item.effectSummary,
        ...item.effect,
      });
    }
  }
  for (const item of interventions) {
    if (item.isAllowedInScenario && item.effect) {
      allowed.push({
        code: item.code,
        label: item.name,
        description: item.description.slice(0, 300),
        ...item.effect,
      });
    }
  }

  return {
    allowTimeProgression: true,
    maxTimeStepMinutes: 120,
    allowedInterventions: allowed,
    forbiddenInterventions: [
      ...meds.filter((item) => !item.isSafeInScenario).map((item) => item.code),
      ...interventions
        .filter((item) => !item.isAllowedInScenario)
        .map((item) => item.code),
    ],
    timeDriftPer15Min: drift,
  };
}

const IV_ACCESS = intervention(
  'ACESSO_VENOSO_PERIFERICO',
  'Acesso venoso perif\u00e9rico',
  'Procedimento',
  'Obten\u00e7\u00e3o de acesso venoso perif\u00e9rico calibroso para administra\u00e7\u00e3o de f\u00e1rmacos e fluidos.',
  { effect: { heartRateDelta: 0, nextClinicalStatus: 'Acesso venoso obtido' } },
);

// ---------------------------------------------------------------------------
// 1. Roberto Almeida \u2014 Dermatologia / Cl\u00ednica M\u00e9dica
// ---------------------------------------------------------------------------

const robertoMeds: CatalogMedication[] = [
  med(
    'EMOLIENTE_NEUTRO',
    'Emoliente Dermatol\u00f3gico Neutro',
    'Bisnaga dermatol\u00f3gica 60 g',
    'Aplica\u00e7\u00e3o t\u00f3pica fina',
    'T\u00f3pica',
    'Hidrata\u00e7\u00e3o perilesional suave sem corticoides, indicada para al\u00edvio de descama\u00e7\u00e3o leve.',
    'Redu\u00e7\u00e3o leve do desconforto cut\u00e2neo (-1 EVA, -2 bpm).',
    {
      effect: {
        heartRateDelta: -2,
        painDelta: -1,
        nextClinicalStatus: 'Confort\u00e1vel / Est\u00e1vel',
      },
    },
  ),
  med(
    'LORATADINA_10MG',
    'Loratadina 10 mg (fict\u00edcio)',
    'Comprimido 10 mg',
    '10 mg (1 comprimido)',
    'VO',
    'Anti-histam\u00ednico H1 n\u00e3o sedante seguro para al\u00edvio de prurido leve ocasional.',
    'Al\u00edvio do prurido leve com estabiliza\u00e7\u00e3o da frequ\u00eancia card\u00edaca (-2 bpm).',
    {
      effect: {
        heartRateDelta: -2,
        painDelta: -1,
        nextClinicalStatus: 'Confort\u00e1vel / Est\u00e1vel',
      },
    },
  ),
  med(
    'PARACETAMOL_500MG',
    'Paracetamol 500 mg (fict\u00edcio)',
    'Comprimido 500 mg',
    '500 mg',
    'VO',
    'Analg\u00e9sico/antit\u00e9rmico seguro para desconforto leve, sem restri\u00e7\u00f5es de alergia neste caso.',
    'Conforto anal\u00e9sico discreto sem rea\u00e7\u00e3o adversa (-1 bpm, -1 EVA).',
    { effect: { heartRateDelta: -1, painDelta: -1, nextClinicalStatus: 'Est\u00e1vel' } },
  ),
  med(
    'AMOXICILINA_500MG',
    'Amoxicilina 500 mg (fict\u00edcio)',
    'C\u00e1psula 500 mg',
    '500 mg',
    'VO',
    'Antibi\u00f3tico beta-lact\u00e2mico (penicilina) \u2014 contraindicado pela alergia \u00e0 Penicilina registrada no prontu\u00e1rio.',
    'Contraindicado: risco de rea\u00e7\u00e3o al\u00e9rgica \u00e0 Penicilina.',
    {
      allergenKeywords: ['penicilina', 'amoxicilina', 'betalact'],
      safe: false,
    },
  ),
  med(
    'CORTICOIDE_TOPICO_EMPIRICO',
    'Corticoide T\u00f3pico de Alta Pot\u00eancia (fict\u00edcio)',
    'Creme dermatol\u00f3gico 30 g',
    'Uso emp\u00edrico imediato',
    'T\u00f3pica',
    'Restrito antes de defini\u00e7\u00e3o diagn\u00f3stica dermatol\u00f3gica especializada (pode mascarar a les\u00e3o).',
    'Restrito no cen\u00e1rio antes da defini\u00e7\u00e3o diagn\u00f3stica.',
    { safe: false },
  ),
];

const robertoInterventions: CatalogIntervention[] = [
  intervention(
    'COMPRESSA_FRIA_LOCAL',
    'Compressa fria local n\u00e3o oclusiva',
    'Cuidado Sintom\u00e1tico',
    'Aplica\u00e7\u00e3o suave de compressa fria em antebra\u00e7o direito por 10 minutos para conforto cut\u00e2neo.',
    {
      effect: {
        heartRateDelta: -3,
        systolicDelta: -4,
        diastolicDelta: -2,
        painDelta: -1,
        nextClinicalStatus: 'Confort\u00e1vel / Est\u00e1vel',
      },
    },
  ),
  intervention(
    'INSPECAO_LUVAS_NITRILICAS',
    'Inspe\u00e7\u00e3o com luvas nitr\u00edlicas',
    'Procedimento Seguro',
    'Avalia\u00e7\u00e3o t\u00e1til e mensura\u00e7\u00e3o da les\u00e3o utilizando luvas nitr\u00edlicas.',
    { effect: { heartRateDelta: -1, nextClinicalStatus: 'Est\u00e1vel' } },
  ),
  intervention(
    'AFERICAO_PA_ORTOSTATICA',
    'Aferi\u00e7\u00e3o de PA em dec\u00fabito e em p\u00e9',
    'Avalia\u00e7\u00e3o',
    'Medidas seriadas de PA e FC deitado e ap\u00f3s ortostatismo para investigar a tontura ao levantar.',
    { effect: { heartRateDelta: 2, systolicDelta: -2, nextClinicalStatus: 'Est\u00e1vel' } },
  ),
  intervention(
    'REPOUSO_OBSERVACAO',
    'Repouso e monitoriza\u00e7\u00e3o cl\u00ednica',
    'Suporte Cl\u00ednico',
    'Manuten\u00e7\u00e3o em dec\u00fabito confort\u00e1vel na maca e reavalia\u00e7\u00e3o seriada dos sinais vitais.',
    {
      effect: {
        heartRateDelta: -4,
        systolicDelta: -4,
        diastolicDelta: -2,
        nextClinicalStatus: 'Est\u00e1vel',
      },
    },
  ),
  intervention(
    'EXCISAO_CIRURGICA_IMEDIATA',
    'Excis\u00e3o cir\u00fargica imediata \u00e0 beira-leito',
    'Restrito no Cen\u00e1rio',
    'Procedimento invasivo n\u00e3o indicado nesta etapa de avalia\u00e7\u00e3o inicial.',
    { allowed: false },
  ),
];

const robertoCase: ScenarioCase = {
  slug: 'roberto-almeida-dermatologia-antebraco',
  title: 'Cansa\u00e7o, tontura e les\u00e3o em antebra\u00e7o direito',
  description:
    'Adulto hipertenso com cansa\u00e7o progressivo, tontura ao levantar e placa eritematosa em antebra\u00e7o direito. Treino de anamnese, exame dermatol\u00f3gico e checagem de alergias.',
  specialty: 'Dermatologia',
  difficulty: 'BASICO',
  triageLevel: 'VERDE',
  estimatedMinutes: 10,
  patient: {
    name: 'Roberto Almeida',
    age: 52,
    sex: 'MASCULINO',
    weightKg: 78.5,
    medicalRecordCode: 'MED-2026-0001',
  },
  record: {
    chiefComplaint:
      'Cansa\u00e7o progressivo, tontura ao levantar e les\u00e3o avermelhada no antebra\u00e7o direito.',
    clinicalHistory:
      'Caso cl\u00ednico 100% fict\u00edcio para fins educacionais. Refere cansa\u00e7o progressivo h\u00e1 cerca de 1 m\u00eas e tontura ao levantar rapidamente da cama. H\u00e1 3 semanas notou placa avermelhada e descamativa no antebra\u00e7o direito ap\u00f3s exposi\u00e7\u00e3o solar frequente em jardinagem. Prurido leve ocasional, sem secre\u00e7\u00e3o ou febre. Hipertens\u00e3o arterial sist\u00eamica em uso de Losartana.',
    allergies: ['Penicilina (urtic\u00e1ria em tratamento pr\u00e9vio)'],
    medications: [
      'Losartana pot\u00e1ssica 50 mg (1x ao dia, uso cont\u00ednuo)',
      'Protetor solar FPS 50 (uso irregular)',
    ],
    notes:
      'Dados simulados para treino de anamnese, exame f\u00edsico dermatol\u00f3gico e seguran\u00e7a medicamentosa.',
  },
  initialState: {
    vitalSigns: {
      bloodPressureSystolic: 136,
      bloodPressureDiastolic: 82,
      heartRate: 78,
      respiratoryRate: 17,
      temperatureCelsius: 36.7,
      oxygenSaturation: 97,
      painScale: 1,
      recordedAt: '2026-12-18T10:00:00.000Z',
    },
    consciousnessLevel: 'L\u00facido e orientado em tempo e espa\u00e7o (Glasgow 15)',
    generalAppearance:
      'Bom estado geral, levemente p\u00e1lido, hidratado, anict\u00e9rico e afebril.',
    clinicalStatus: 'Est\u00e1vel',
    evolutionNotes: [
      'Admiss\u00e3o em consult\u00f3rio simulado para avalia\u00e7\u00e3o cl\u00ednica e dermatol\u00f3gica.',
      'Les\u00e3o vis\u00edvel em face anterior do antebra\u00e7o direito aguardando inspe\u00e7\u00e3o e registro.',
    ],
    activeLesions: [
      {
        id: 'lesao-antebraco-direito-01',
        bodyRegion: 'RIGHT_FOREARM',
        label: 'Les\u00e3o eritematosa em antebra\u00e7o direito',
        positionOffset: [0.0, 0.02, 0.038],
        radius: 0.028,
        colorHex: '#c94a4a',
        description:
          'Placa eritematosa de 3,2 x 2,1 cm com bordas irregulares e descama\u00e7\u00e3o fina na face anterior do antebra\u00e7o direito.',
      },
    ],
  },
  sceneConfig: {
    initialPose: 'supine',
    initialAccessories: { oxygenMask: false, ivAccess: false },
    hotspots: [
      {
        region: 'RIGHT_ARM',
        label: 'Les\u00e3o em antebra\u00e7o direito',
        position3D: [-0.255, 1.083, -0.072],
        description:
          'Les\u00e3o eritematosa 3,2 x 2,1 cm, bordas irregulares, descama\u00e7\u00e3o fina. Registre localiza\u00e7\u00e3o, cor, formato e superf\u00edcie.',
      },
    ],
    accessoryTriggers: [{ accessory: 'ivAccess', codes: ['ACESSO_VENOSO_PERIFERICO'] }],
    suggestedQuestions: [
      'O que o senhor est\u00e1 sentindo?',
      'Quando a les\u00e3o come\u00e7ou?',
      'Sente coceira, dor ou febre?',
      'Sente tontura ou cansa\u00e7o?',
      'Tem alergias ou usa medica\u00e7\u00f5es?',
    ],
    dialogue: [
      {
        pattern: '(quando|tempo|in[i\u00ed]cio|come[c\u00e7]ou|sol|jardinagem|hist[o\u00f3]ri|les[a\u00e3]o|mancha)',
        answer:
          'Notei essa placa avermelhada e meio descamativa no antebra\u00e7o direito h\u00e1 cerca de 3 semanas, depois de pegar bastante sol cuidando do jardim.',
        symptoms: [
          {
            id: 'placa-eritematosa-descamativa',
            label: 'Placa avermelhada e descamativa no antebra\u00e7o direito',
            bodyRegion: 'RIGHT_FOREARM',
            onset: 'H\u00e1 cerca de 3 semanas',
            intensity: 'Progress\u00e3o gradual',
          },
        ],
      },
      {
        pattern: '(coceira|co[c\u00e7]a|prurido|dor|d[o\u00f3]i|ard[e\u00ea]ncia|febre|secre[c\u00e7][a\u00e3]o)',
        answer:
          'Sinto uma coceira leve de vez em quando no antebra\u00e7o direito, mas n\u00e3o tenho dor forte, nem secre\u00e7\u00e3o ou febre.',
        symptoms: [
          {
            id: 'prurido-leve-antebraco-direito',
            label: 'Prurido leve ocasional em antebra\u00e7o direito',
            bodyRegion: 'RIGHT_FOREARM',
            onset: 'H\u00e1 cerca de 3 semanas',
            intensity: 'Leve e ocasional',
          },
        ],
      },
      {
        pattern: '(cansa[c\u00e7]o|tontur|levant|fraqueza|desmai|cansad)',
        answer:
          'Estou mais cansado nas \u00faltimas semanas e, quando levanto r\u00e1pido da cama, a vista escurece e fico tonto por alguns segundos.',
        symptoms: [
          {
            id: 'cansaco-progressivo',
            label: 'Cansa\u00e7o progressivo',
            bodyRegion: null,
            onset: 'H\u00e1 cerca de 1 m\u00eas',
            intensity: 'Moderado',
          },
          {
            id: 'tontura-ao-levantar',
            label: 'Tontura ao levantar',
            bodyRegion: 'HEAD',
            onset: 'H\u00e1 cerca de 1 m\u00eas',
            intensity: 'Epis\u00f3dica, dura segundos',
          },
        ],
      },
    ],
  },
  scenarioRules: buildScenarioRules(robertoMeds, robertoInterventions, {
    heartRateDelta: 1,
    systolicDelta: 1,
    diastolicDelta: 0,
    temperatureDelta: 0,
    oxygenDelta: 0,
    painDelta: 0,
  }),
  evaluationCriteria: {
    expectedFindingRegions: ['RIGHT_ARM', 'RIGHT_FOREARM'],
    minInterviewQuestions: 3,
    keyQuestions: [
      'In\u00edcio e evolu\u00e7\u00e3o da les\u00e3o',
      'Prurido, dor ou febre',
      'Tontura ao levantar e cansa\u00e7o',
      'Alergias e medica\u00e7\u00f5es em uso',
    ],
    essentialExamCodes: ['HEMOGRAMA', 'GLICEMIA', 'FUNCAO_RENAL'],
    recommendedMedicationCodes: ['EMOLIENTE_NEUTRO', 'LORATADINA_10MG'],
    recommendedInterventionCodes: [
      'COMPRESSA_FRIA_LOCAL',
      'INSPECAO_LUVAS_NITRILICAS',
      'AFERICAO_PA_ORTOSTATICA',
    ],
    unnecessaryExamCodes: ['RAIO_X'],
    expectedDiagnosisKeywords: [
      'dermatite',
      'eczema',
      'ceratose',
      'actinica',
      'psoriase',
      'placa',
      'lesao cutanea',
      'anemia',
      'ortostatica',
    ],
    expectedDischargeDecisions: ['ALTA', 'ENCAMINHAR'],
    learningPoints: [
      'Conferir alergias (Penicilina) antes de qualquer prescri\u00e7\u00e3o: a Amoxicilina deve ser bloqueada.',
      'Cansa\u00e7o e tontura ao levantar pedem aferi\u00e7\u00e3o ortost\u00e1tica e exames b\u00e1sicos (hemograma, glicemia, fun\u00e7\u00e3o renal em uso de Losartana).',
      'Registrar localiza\u00e7\u00e3o, tamanho, cor, formato e superf\u00edcie da les\u00e3o favorece a continuidade do cuidado dermatol\u00f3gico.',
    ],
  },
  examinations: [
    labExam(
      'HEMOGRAMA',
      'Hemograma Completo',
      'Avalia\u00e7\u00e3o das s\u00e9ries eritrocit\u00e1ria, leucocit\u00e1ria e plaquet\u00e1ria em sangue perif\u00e9rico.',
      900,
      [
        row('Hem\u00e1cias', '4,21', 'milh\u00f5es/mm\u00b3', '4,30 a 5,70', 'LOW'),
        row('Hemoglobina', '12,4', 'g/dL', '13,5 a 17,5', 'LOW'),
        row('Hemat\u00f3crito', '37,9', '%', '40,0 a 50,0', 'LOW'),
        row('Leuc\u00f3citos totais', '6.800', '/mm\u00b3', '4.000 a 11.000'),
        row('Plaquetas', '242.000', '/mm\u00b3', '150.000 a 450.000'),
      ],
      'Laudo fict\u00edcio: anemia normoc\u00edtica leve. S\u00e9rie branca e plaquet\u00e1ria preservadas.',
    ),
    labExam(
      'GLICEMIA',
      'Glicemia de Jejum e HbA1c',
      'Dosagem de glicose plasm\u00e1tica em jejum e hemoglobina glicada.',
      800,
      [
        row('Glicemia em jejum', '104', 'mg/dL', '70 a 99', 'HIGH'),
        row('Hemoglobina Glicada (HbA1c)', '5,6', '%', '< 5,7'),
      ],
      'Laudo fict\u00edcio: glicemia de jejum discretamente alterada; HbA1c no limite superior da normalidade.',
    ),
    labExam(
      'FUNCAO_RENAL',
      'Fun\u00e7\u00e3o Renal e Eletr\u00f3litos',
      'Creatinina, ureia, TFG estimada, s\u00f3dio e pot\u00e1ssio (monitoramento em uso de Losartana).',
      1000,
      [
        row('Creatinina s\u00e9rica', '1,18', 'mg/dL', '0,70 a 1,30'),
        row('Ureia', '41', 'mg/dL', '15 a 45'),
        row('TFG estimada (CKD-EPI)', '72', 'mL/min/1,73m\u00b2', '\u2265 60'),
        row('S\u00f3dio (Na+)', '139', 'mEq/L', '135 a 145'),
        row('Pot\u00e1ssio (K+)', '4,6', 'mEq/L', '3,5 a 5,1'),
      ],
      'Laudo fict\u00edcio: fun\u00e7\u00e3o renal e eletr\u00f3litos preservados em uso de BRA.',
    ),
    imagingExam(
      'RAIO_X',
      'Raio-X de T\u00f3rax (PA)',
      'IMAGING',
      'Radiografia tor\u00e1cica em incid\u00eancia p\u00f3stero-anterior.',
      1200,
      '/exames/raio-x-torax.svg',
      'Imagem radiogr\u00e1fica fict\u00edcia de t\u00f3rax em incid\u00eancia PA com campos pulmonares livres.',
      'Laudo fict\u00edcio: par\u00eanquima pulmonar transparente, sem consolida\u00e7\u00f5es ou derrame pleural.',
    ),
    imagingExam(
      'ECG',
      'Eletrocardiograma (ECG)',
      'CARDIOLOGY',
      'Eletrocardiograma de repouso em 12 deriva\u00e7\u00f5es.',
      1100,
      '/exames/ecg-12-derivacoes.svg',
      'Tra\u00e7ado eletrocardiogr\u00e1fico fict\u00edcio com ritmo sinusal regular a 78 bpm.',
      'Laudo fict\u00edcio: ritmo sinusal regular, FC 78 bpm, sem altera\u00e7\u00f5es agudas de repolariza\u00e7\u00e3o.',
      [
        row('Frequ\u00eancia card\u00edaca', '78', 'bpm', '60 a 100'),
        row('Intervalo PR', '160', 'ms', '120 a 200'),
        row('Complexo QRS', '88', 'ms', '< 120'),
        row('Intervalo QTc', '412', 'ms', '< 450'),
      ],
    ),
  ],
  medications: robertoMeds,
  interventions: robertoInterventions,
  equipments: standardEquipments('IN_USE'),
};

// ---------------------------------------------------------------------------
// 2. Mariana Costa \u2014 Pneumologia / Urg\u00eancia
// ---------------------------------------------------------------------------

const marianaMeds: CatalogMedication[] = [
  med(
    'SALBUTAMOL_NEBULIZACAO',
    'Salbutamol (nebuliza\u00e7\u00e3o)',
    'Solu\u00e7\u00e3o para nebuliza\u00e7\u00e3o 5 mg/mL',
    '2,5 mg em 3 mL de SF 0,9%',
    'Inalat\u00f3ria',
    'Broncodilatador beta-2 agonista de curta dura\u00e7\u00e3o para al\u00edvio do broncoespasmo.',
    'Broncodilata\u00e7\u00e3o com melhora da oxigena\u00e7\u00e3o (+3% SpO\u2082), menor FR e discreta taquicardia.',
    {
      effect: {
        oxygenDelta: 3,
        respiratoryRateDelta: -4,
        heartRateDelta: 2,
        nextClinicalStatus: 'Em melhora respirat\u00f3ria',
      },
    },
  ),
  med(
    'BROMETO_IPRATROPIO_NEB',
    'Brometo de Ipratr\u00f3pio (nebuliza\u00e7\u00e3o)',
    'Solu\u00e7\u00e3o para nebuliza\u00e7\u00e3o 0,25 mg/mL',
    '0,5 mg (40 gotas) em SF 0,9%',
    'Inalat\u00f3ria',
    'Anticolin\u00e9rgico inalat\u00f3rio associado ao beta-2 agonista na crise moderada a grave.',
    'Potencializa a broncodilata\u00e7\u00e3o (+1% SpO\u2082, -2 irpm).',
    {
      effect: {
        oxygenDelta: 1,
        respiratoryRateDelta: -2,
        nextClinicalStatus: 'Em melhora respirat\u00f3ria',
      },
    },
  ),
  med(
    'PREDNISONA_40MG',
    'Prednisona 40 mg (fict\u00edcio)',
    'Comprimidos 20 mg',
    '40 mg (2 comprimidos)',
    'VO',
    'Corticoide sist\u00eamico para controle da inflama\u00e7\u00e3o das vias a\u00e9reas na exacerba\u00e7\u00e3o de asma.',
    'Controle anti-inflamat\u00f3rio, com benef\u00edcio gradual sobre a oxigena\u00e7\u00e3o (+1% SpO\u2082).',
    { effect: { oxygenDelta: 1, respiratoryRateDelta: -1, painDelta: -1 } },
  ),
  med(
    'IBUPROFENO_600MG',
    'Ibuprofeno 600 mg (fict\u00edcio)',
    'Comprimido 600 mg',
    '600 mg',
    'VO',
    'AINE \u2014 contraindicado pela alergia a AINEs (broncoespasmo pr\u00e9vio) registrada no prontu\u00e1rio.',
    'Contraindicado: risco de broncoespasmo grave por AINE.',
    { allergenKeywords: ['aine', 'ibuprofeno'], safe: false },
  ),
  med(
    'MIDAZOLAM_SEDACAO',
    'Midazolam (seda\u00e7\u00e3o)',
    'Ampola 5 mg/mL',
    '5 mg',
    'IV',
    'Sedativo benzodiazep\u00ednico \u2014 pode causar depress\u00e3o respirat\u00f3ria e est\u00e1 restrito na crise asm\u00e1tica.',
    'Restrito: risco de depress\u00e3o respirat\u00f3ria.',
    { safe: false },
  ),
];

const marianaInterventions: CatalogIntervention[] = [
  intervention(
    'OXIGENOTERAPIA_MASCARA',
    'Oxigenoterapia por m\u00e1scara facial',
    'Suporte Respirat\u00f3rio',
    'Oxig\u00eanio suplementar por m\u00e1scara facial a 5 L/min, titulado para SpO\u2082 entre 94% e 98%.',
    {
      effect: {
        oxygenDelta: 5,
        respiratoryRateDelta: -3,
        heartRateDelta: -4,
        nextClinicalStatus: 'Oxigenoterapia em curso',
      },
    },
  ),
  intervention(
    'POSICIONAR_CABECEIRA_ELEVADA',
    'Cabeceira elevada (posi\u00e7\u00e3o de Fowler)',
    'Suporte Respirat\u00f3rio',
    'Eleva\u00e7\u00e3o da cabeceira a 35\u00b0 a 45\u00b0 para facilitar a mec\u00e2nica ventilat\u00f3ria.',
    { effect: { respiratoryRateDelta: -1, oxygenDelta: 1 } },
  ),
  intervention(
    'MONITORIZACAO_CONTINUA',
    'Monitoriza\u00e7\u00e3o cont\u00ednua (ECG, SpO\u2082, PA)',
    'Monitoriza\u00e7\u00e3o',
    'Monitoriza\u00e7\u00e3o multiparam\u00e9trica cont\u00ednua com reavalia\u00e7\u00e3o seriada.',
    { effect: { heartRateDelta: -1 } },
  ),
  IV_ACCESS,
  intervention(
    'INTUBACAO_OROTRAQUEAL_IMEDIATA',
    'Intuba\u00e7\u00e3o orotraqueal imediata',
    'Restrito no Cen\u00e1rio',
    'Procedimento invasivo n\u00e3o indicado nesta fase, antes da otimiza\u00e7\u00e3o do tratamento cl\u00ednico.',
    { allowed: false },
  ),
];

const marianaCase: ScenarioCase = {
  slug: 'mariana-costa-pneumologia-dispneia',
  title: 'Dispneia aguda com sibilos',
  description:
    'Jovem asm\u00e1tica com falta de ar intensa h\u00e1 6 horas, tosse seca e chiado. Treino de crise de broncoespasmo, oxigenoterapia e bloqueio de AINEs.',
  specialty: 'Pneumologia',
  difficulty: 'INTERMEDIARIO',
  triageLevel: 'LARANJA',
  estimatedMinutes: 15,
  patient: {
    name: 'Mariana Costa',
    age: 34,
    sex: 'FEMININO',
    weightKg: 62,
    medicalRecordCode: 'MED-2026-0002',
  },
  record: {
    chiefComplaint:
      'Falta de ar intensa h\u00e1 6 horas, tosse seca e chiado no peito.',
    clinicalHistory:
      'Caso cl\u00ednico 100% fict\u00edcio. Asma desde a inf\u00e2ncia com uso irregular da medica\u00e7\u00e3o de manuten\u00e7\u00e3o. Sintomas iniciaram ap\u00f3s limpeza de quarto empoeirado, sem melhora com duas doses de bombinha de resgate. Nega febre. Hist\u00f3rico de broncoespasmo ap\u00f3s uso de AINEs.',
    allergies: ['AINEs (Ibuprofeno) \u2014 broncoespasmo pr\u00e9vio'],
    medications: [
      'Budesonida + formoterol inalat\u00f3rio (uso irregular)',
      'Salbutamol spray de resgate (2 doses hoje)',
    ],
    notes:
      'Dados simulados para treino de manejo da exacerba\u00e7\u00e3o de asma na urg\u00eancia.',
  },
  initialState: {
    vitalSigns: {
      bloodPressureSystolic: 122,
      bloodPressureDiastolic: 76,
      heartRate: 114,
      respiratoryRate: 28,
      temperatureCelsius: 37.1,
      oxygenSaturation: 88,
      painScale: 2,
      recordedAt: '2026-12-18T10:00:00.000Z',
    },
    consciousnessLevel: 'L\u00facida, fala frases curtas (Glasgow 15)',
    generalAppearance:
      'Dispneica, uso de musculatura acess\u00f3ria, sibilos aud\u00edveis \u00e0 dist\u00e2ncia, sudorese leve.',
    clinicalStatus: 'Aten\u00e7\u00e3o cl\u00ednica',
    evolutionNotes: [
      'Admiss\u00e3o na urg\u00eancia simulada com dispneia aguda.',
      'Hipoxemia (SpO\u2082 88%) e taquipneia aguardando conduta.',
    ],
    activeLesions: [],
  },
  sceneConfig: {
    initialPose: 'elevated',
    initialAccessories: { oxygenMask: false, ivAccess: false },
    hotspots: [
      {
        region: 'CHEST',
        label: 'Ausculta pulmonar',
        position3D: [0.04, 1.145, -0.37],
        description:
          'Ausculta com sibilos difusos bilaterais e expira\u00e7\u00e3o prolongada. Registre os achados da ausculta.',
      },
    ],
    accessoryTriggers: [
      {
        accessory: 'oxygenMask',
        codes: [
          'OXIGENOTERAPIA_MASCARA',
          'SALBUTAMOL_NEBULIZACAO',
          'BROMETO_IPRATROPIO_NEB',
        ],
      },
      { accessory: 'ivAccess', codes: ['ACESSO_VENOSO_PERIFERICO'] },
    ],
    suggestedQuestions: [
      'O que a senhora est\u00e1 sentindo?',
      'Quando come\u00e7ou a falta de ar?',
      'Tem tosse ou chiado no peito?',
      'Tem asma ou usa bombinha?',
      'Tem alergias ou usa medica\u00e7\u00f5es?',
    ],
    dialogue: [
      {
        pattern: '(quando|come[c\u00e7]ou|in[i\u00ed]cio|h[a\u00e1] quanto|poeira|gatilho)',
        answer:
          'Come\u00e7ou h\u00e1 umas 6 horas, depois que limpei o quarto cheio de poeira. Usei a bombinha duas vezes e n\u00e3o melhorou, s\u00f3 piorou.',
        symptoms: [
          {
            id: 'dispneia-intensa',
            label: 'Falta de ar intensa',
            bodyRegion: 'CHEST',
            onset: 'H\u00e1 6 horas',
            intensity: 'Intensa, fala frases curtas',
          },
        ],
      },
      {
        pattern: '(tosse|chiado|peito|sibil|catarro|falta de ar|respira)',
        answer:
          'Tenho uma tosse seca que n\u00e3o para e um chiado forte no peito. Sinto o peito apertado e n\u00e3o consigo puxar o ar direito.',
        symptoms: [
          {
            id: 'tosse-seca',
            label: 'Tosse seca persistente',
            bodyRegion: 'CHEST',
            onset: 'H\u00e1 6 horas',
            intensity: 'Moderada a intensa',
          },
          {
            id: 'chiado-no-peito',
            label: 'Chiado no peito',
            bodyRegion: 'CHEST',
            onset: 'H\u00e1 6 horas',
            intensity: 'Intenso',
          },
        ],
      },
      {
        pattern: '(asma|bombinha|crise|internad|hist[o\u00f3]ri)',
        answer:
          'Tenho asma desde crian\u00e7a, mas uso a medica\u00e7\u00e3o preventiva s\u00f3 \u00e0s vezes. J\u00e1 tive crises parecidas, por\u00e9m nunca fiquei internada.',
        symptoms: [],
      },
      {
        pattern: '(febre|dor)',
        answer:
          'N\u00e3o tive febre. S\u00f3 sinto o peito dolorido de tanto tossir e muita falta de ar.',
        symptoms: [],
      },
    ],
  },
  scenarioRules: buildScenarioRules(marianaMeds, marianaInterventions, {
    heartRateDelta: 3,
    systolicDelta: 2,
    diastolicDelta: 1,
    temperatureDelta: 0.1,
    oxygenDelta: -2,
    painDelta: 1,
  }),
  evaluationCriteria: {
    expectedFindingRegions: ['CHEST'],
    minInterviewQuestions: 3,
    keyQuestions: [
      'In\u00edcio e gatilho da dispneia',
      'Tosse e chiado',
      'Hist\u00f3rico de asma e uso de bombinha',
      'Alergias (AINEs) e medica\u00e7\u00f5es',
    ],
    essentialExamCodes: ['GASOMETRIA', 'RAIO_X_TORAX'],
    recommendedMedicationCodes: ['SALBUTAMOL_NEBULIZACAO', 'PREDNISONA_40MG'],
    recommendedInterventionCodes: [
      'OXIGENOTERAPIA_MASCARA',
      'MONITORIZACAO_CONTINUA',
    ],
    unnecessaryExamCodes: ['ECG', 'DIMERO_D'],
    expectedDiagnosisKeywords: [
      'asma',
      'broncoespasmo',
      'exacerbacao',
      'crise asmatica',
      'dispneia',
    ],
    expectedDischargeDecisions: ['OBSERVAR', 'INTERNAR'],
    learningPoints: [
      'Na exacerba\u00e7\u00e3o de asma com hipoxemia, oxig\u00eanio suplementar e broncodilatador inalat\u00f3rio s\u00e3o prioridades.',
      'AINEs (como o Ibuprofeno) s\u00e3o contraindicados em pacientes com broncoespasmo induzido por AINE.',
      'Reavaliar SpO\u2082 e FR ap\u00f3s cada interven\u00e7\u00e3o e manter o paciente em observa\u00e7\u00e3o.',
    ],
  },
  examinations: [
    imagingExam(
      'RAIO_X_TORAX',
      'Raio-X de T\u00f3rax (PA)',
      'IMAGING',
      'Radiografia tor\u00e1cica para exclus\u00e3o de pneumot\u00f3rax, pneumonia e hiperinsufla\u00e7\u00e3o.',
      1200,
      '/exames/raio-x-torax.svg',
      'Imagem radiogr\u00e1fica fict\u00edcia de t\u00f3rax com sinais de hiperinsufla\u00e7\u00e3o pulmonar.',
      'Laudo fict\u00edcio: hiperinsufla\u00e7\u00e3o pulmonar bilateral, sem consolida\u00e7\u00f5es, pneumot\u00f3rax ou derrame pleural.',
    ),
    labExam(
      'GASOMETRIA',
      'Gasometria Arterial',
      'An\u00e1lise de gases arteriais para avalia\u00e7\u00e3o da oxigena\u00e7\u00e3o e do equil\u00edbrio \u00e1cido-base.',
      1000,
      [
        row('pH', '7,47', '', '7,35 a 7,45', 'HIGH'),
        row('pCO\u2082', '31', 'mmHg', '35 a 45', 'LOW'),
        row('pO\u2082', '58', 'mmHg', '80 a 100', 'LOW'),
        row('HCO\u2083', '23', 'mEq/L', '22 a 26'),
        row('SatO\u2082', '88', '%', '95 a 100', 'LOW'),
      ],
      'Laudo fict\u00edcio: hipoxemia com alcalose respirat\u00f3ria aguda, compat\u00edvel com crise de broncoespasmo.',
    ),
    labExam(
      'HEMOGRAMA',
      'Hemograma Completo',
      'Avalia\u00e7\u00e3o das s\u00e9ries sangu\u00edneas.',
      900,
      [
        row('Hemoglobina', '13,1', 'g/dL', '12,0 a 16,0'),
        row('Leuc\u00f3citos totais', '9.400', '/mm\u00b3', '4.000 a 11.000'),
        row('Eosin\u00f3filos', '6', '%', '1 a 4', 'HIGH'),
        row('Plaquetas', '268.000', '/mm\u00b3', '150.000 a 450.000'),
      ],
      'Laudo fict\u00edcio: eosinofilia discreta, sem leucocitose ou sinais de infec\u00e7\u00e3o bacteriana.',
    ),
    imagingExam(
      'ECG',
      'Eletrocardiograma (ECG)',
      'CARDIOLOGY',
      'Eletrocardiograma de repouso em 12 deriva\u00e7\u00f5es.',
      1100,
      '/exames/ecg-12-derivacoes.svg',
      'Tra\u00e7ado eletrocardiogr\u00e1fico fict\u00edcio com taquicardia sinusal.',
      'Laudo fict\u00edcio: taquicardia sinusal a 112 bpm, sem isquemia aguda.',
      [row('Frequ\u00eancia card\u00edaca', '112', 'bpm', '60 a 100', 'HIGH')],
    ),
    labExam(
      'DIMERO_D',
      'D\u00edmero-D',
      'Marcador de ativa\u00e7\u00e3o da coagula\u00e7\u00e3o (investiga\u00e7\u00e3o de tromboembolismo).',
      900,
      [row('D\u00edmero-D', '310', 'ng/mL', '< 500')],
      'Laudo fict\u00edcio: valor abaixo do ponto de corte.',
    ),
  ],
  medications: marianaMeds,
  interventions: marianaInterventions,
  equipments: standardEquipments('IN_USE'),
};

// ---------------------------------------------------------------------------
// 3. Carlos Eduardo Silva \u2014 Cardiologia / Emerg\u00eancia
// ---------------------------------------------------------------------------

const carlosMeds: CatalogMedication[] = [
  med(
    'AAS_300MG',
    '\u00c1cido Acetilsalic\u00edlico 300 mg (fict\u00edcio)',
    'Comprimido mastig\u00e1vel',
    '300 mg',
    'VO',
    'Antiagregante plaquet\u00e1rio de ataque na suspeita de s\u00edndrome coronariana aguda.',
    'Antiagrega\u00e7\u00e3o plaquet\u00e1ria; discreta redu\u00e7\u00e3o da FC (-2 bpm).',
    { effect: { heartRateDelta: -2, nextClinicalStatus: 'Em tratamento de SCA' } },
  ),
  med(
    'NITROGLICERINA_SL_5MG',
    'Nitroglicerina 5 mg (fict\u00edcio)',
    'Comprimido sublingual',
    '5 mg',
    'SL',
    'Vasodilatador para al\u00edvio da dor isqu\u00eamica quando a press\u00e3o arterial permite.',
    'Al\u00edvio da dor (-2 EVA) e redu\u00e7\u00e3o da PA (-12/-6 mmHg).',
    {
      effect: {
        painDelta: -2,
        systolicDelta: -12,
        diastolicDelta: -6,
        heartRateDelta: 2,
      },
    },
  ),
  med(
    'MORFINA_2MG_IV',
    'Morfina 2 mg (fict\u00edcio)',
    'Ampola 10 mg/mL',
    '2 mg',
    'IV',
    'Opioide para analgesia na dor isqu\u00eamica refrat\u00e1ria, com titula\u00e7\u00e3o cuidadosa.',
    'Analgesia (-3 EVA) com discreta queda de PA e FR.',
    {
      effect: {
        painDelta: -3,
        systolicDelta: -6,
        respiratoryRateDelta: -1,
        heartRateDelta: -4,
      },
    },
  ),
  med(
    'CLOPIDOGREL_300MG',
    'Clopidogrel 300 mg (fict\u00edcio)',
    'Comprimidos 75 mg',
    '300 mg (dose de ataque)',
    'VO',
    'Segundo antiagregante plaquet\u00e1rio associado ao AAS na SCA.',
    'Antiagrega\u00e7\u00e3o dupla, sem altera\u00e7\u00e3o imediata dos sinais vitais.',
    { effect: { heartRateDelta: 0 } },
  ),
  med(
    'DICLOFENACO_75MG_IM',
    'Diclofenaco 75 mg (fict\u00edcio)',
    'Ampola 75 mg/3 mL',
    '75 mg',
    'IM',
    'AINE \u2014 contraindicado na s\u00edndrome coronariana aguda (risco cardiovascular e hemorr\u00e1gico).',
    'Contraindicado na SCA.',
    { safe: false },
  ),
];

const carlosInterventions: CatalogIntervention[] = [
  intervention(
    'MONITORIZACAO_CARDIACA_CONTINUA',
    'Monitoriza\u00e7\u00e3o card\u00edaca cont\u00ednua',
    'Monitoriza\u00e7\u00e3o',
    'Monitoriza\u00e7\u00e3o cont\u00ednua do ritmo card\u00edaco, PA e SpO\u2082 com desfibrilador dispon\u00edvel.',
    { effect: { heartRateDelta: -2 } },
  ),
  intervention(
    'REPOUSO_ABSOLUTO',
    'Repouso absoluto no leito',
    'Suporte Cl\u00ednico',
    'Manuten\u00e7\u00e3o em repouso absoluto com cabeceira elevada para reduzir o consumo mioc\u00e1rdico de oxig\u00eanio.',
    {
      effect: {
        heartRateDelta: -3,
        systolicDelta: -4,
        diastolicDelta: -2,
        nextClinicalStatus: 'Em repouso e monitorizado',
      },
    },
  ),
  intervention(
    'OXIGENOTERAPIA_SE_HIPOXEMIA',
    'Oxigenoterapia suplementar',
    'Suporte Respirat\u00f3rio',
    'Oxig\u00eanio suplementar por m\u00e1scara, indicado se SpO\u2082 < 94%.',
    { effect: { oxygenDelta: 3, respiratoryRateDelta: -1 } },
  ),
  IV_ACCESS,
  intervention(
    'ALTA_HOSPITALAR_IMEDIATA',
    'Alta hospitalar imediata',
    'Restrito no Cen\u00e1rio',
    'Dispensa do paciente com dor tor\u00e1cica suspeita de SCA \u2014 n\u00e3o permitida.',
    { allowed: false },
  ),
];

const carlosCase: ScenarioCase = {
  slug: 'carlos-silva-cardiologia-dor-toracica',
  title: 'Dor tor\u00e1cica opressiva h\u00e1 40 minutos',
  description:
    'Homem de 64 anos com dor tor\u00e1cica irradiada para o bra\u00e7o esquerdo, sudorese fria e n\u00e1usea. Treino de s\u00edndrome coronariana aguda: ECG precoce, monitoriza\u00e7\u00e3o e antiagregantes.',
  specialty: 'Cardiologia',
  difficulty: 'AVANCADO',
  triageLevel: 'VERMELHO',
  estimatedMinutes: 15,
  patient: {
    name: 'Carlos Eduardo Silva',
    age: 64,
    sex: 'MASCULINO',
    weightKg: 86,
    medicalRecordCode: 'MED-2026-0003',
  },
  record: {
    chiefComplaint:
      'Dor tor\u00e1cica opressiva h\u00e1 40 minutos irradiando para o bra\u00e7o esquerdo, com sudorese fria e n\u00e1usea.',
    clinicalHistory:
      'Caso cl\u00ednico 100% fict\u00edcio. Hipertenso e diab\u00e9tico tipo 2, ex-tabagista (30 anos-ma\u00e7o) e dislipid\u00eamico. Pai faleceu de infarto aos 58 anos. Dor em repouso, sem al\u00edvio, iniciada h\u00e1 40 minutos. Sem alergias medicamentosas conhecidas.',
    allergies: [],
    medications: [
      'Enalapril 20 mg (2x ao dia)',
      'Metformina 850 mg (2x ao dia)',
      'Sinvastatina 20 mg (noite)',
    ],
    notes:
      'Dados simulados para treino de atendimento \u00e0 s\u00edndrome coronariana aguda. N\u00e3o h\u00e1 alergias medicamentosas conhecidas.',
  },
  initialState: {
    vitalSigns: {
      bloodPressureSystolic: 168,
      bloodPressureDiastolic: 98,
      heartRate: 106,
      respiratoryRate: 22,
      temperatureCelsius: 36.4,
      oxygenSaturation: 94,
      painScale: 8,
      recordedAt: '2026-12-18T10:00:00.000Z',
    },
    consciousnessLevel: 'L\u00facido, ansioso e orientado (Glasgow 15)',
    generalAppearance:
      'P\u00e1lido, sudorese fria profusa, em sofrimento por dor tor\u00e1cica, taquic\u00e1rdico.',
    clinicalStatus: 'Aten\u00e7\u00e3o cl\u00ednica',
    evolutionNotes: [
      'Admiss\u00e3o na emerg\u00eancia simulada com dor tor\u00e1cica t\u00edpica.',
      'PA elevada e taquicardia aguardando monitoriza\u00e7\u00e3o e ECG.',
    ],
    activeLesions: [],
  },
  sceneConfig: {
    initialPose: 'elevated',
    initialAccessories: { oxygenMask: false, ivAccess: false },
    hotspots: [
      {
        region: 'CHEST',
        label: 'Tórax / precórdio',
        position3D: [0.04, 1.145, -0.37],
        description:
          'Dor opressiva retroesternal, sem altera\u00e7\u00e3o \u00e0 palpa\u00e7\u00e3o. Ausculta com bulhas r\u00edtmicas e taquic\u00e1rdicas.',
      },
      {
        region: 'LEFT_ARM',
        label: 'Bra\u00e7o esquerdo (irradia\u00e7\u00e3o)',
        position3D: [0.235, 1.08, -0.36],
        description:
          'Referida irradia\u00e7\u00e3o da dor para o bra\u00e7o esquerdo, sem sinais de trauma ou edema.',
      },
    ],
    accessoryTriggers: [
      { accessory: 'oxygenMask', codes: ['OXIGENOTERAPIA_SE_HIPOXEMIA'] },
      { accessory: 'ivAccess', codes: ['ACESSO_VENOSO_PERIFERICO', 'MORFINA_2MG_IV'] },
    ],
    suggestedQuestions: [
      'O que o senhor est\u00e1 sentindo?',
      'Quando come\u00e7ou a dor no peito?',
      'A dor irradia para algum lugar?',
      'Tem suor frio, n\u00e1usea ou falta de ar?',
      'Tem alergias ou usa medica\u00e7\u00f5es?',
    ],
    dialogue: [
      {
        pattern: '(quando|come[c\u00e7]ou|in[i\u00ed]cio|h[a\u00e1] quanto)',
        answer:
          'Come\u00e7ou h\u00e1 uns 40 minutos, quando eu estava sentado em casa. Um aperto forte no meio do peito, como um peso em cima de mim.',
        symptoms: [
          {
            id: 'dor-toracica-opressiva',
            label: 'Dor tor\u00e1cica opressiva',
            bodyRegion: 'CHEST',
            onset: 'H\u00e1 40 minutos',
            intensity: 'Intensa, em repouso',
          },
        ],
      },
      {
        pattern: '(irradia|bra[c\u00e7]o|queixo|mand[i\u00ed]bula|dor|aperto|peito)',
        answer:
          'A dor vai do peito para o bra\u00e7o esquerdo e at\u00e9 o queixo. N\u00e3o melhora quando mudo de posi\u00e7\u00e3o.',
        symptoms: [
          {
            id: 'irradiacao-braco-esquerdo',
            label: 'Irradia\u00e7\u00e3o da dor para o bra\u00e7o esquerdo',
            bodyRegion: 'LEFT_ARM',
            onset: 'H\u00e1 40 minutos',
            intensity: 'Intensa',
          },
        ],
      },
      {
        pattern: '(suor|n[a\u00e1]usea|enjo|v[o\u00f4]mit|falta de ar|palpita)',
        answer:
          'Estou suando frio e com muito enjoo. Sinto um pouco de falta de ar tamb\u00e9m.',
        symptoms: [
          {
            id: 'sudorese-fria',
            label: 'Sudorese fria',
            bodyRegion: null,
            onset: 'H\u00e1 40 minutos',
            intensity: 'Profusa',
          },
          {
            id: 'nausea',
            label: 'N\u00e1usea',
            bodyRegion: 'ABDOMEN',
            onset: 'H\u00e1 40 minutos',
            intensity: 'Moderada',
          },
        ],
      },
      {
        pattern: '(press[a\u00e3]o|diabet|colesterol|fuma|hist[o\u00f3]ri|infarto|cora[c\u00e7][a\u00e3]o|fam[i\u00ed]lia)',
        answer:
          'Sou hipertenso e diab\u00e9tico, fumei por 30 anos e parei h\u00e1 5. Meu pai morreu de infarto aos 58.',
        symptoms: [],
      },
    ],
  },
  scenarioRules: buildScenarioRules(carlosMeds, carlosInterventions, {
    heartRateDelta: 3,
    systolicDelta: 4,
    diastolicDelta: 2,
    temperatureDelta: 0,
    oxygenDelta: -1,
    painDelta: 1,
  }),
  evaluationCriteria: {
    expectedFindingRegions: ['CHEST', 'LEFT_ARM'],
    minInterviewQuestions: 3,
    keyQuestions: [
      'In\u00edcio e car\u00e1ter da dor tor\u00e1cica',
      'Irradia\u00e7\u00e3o e sintomas associados',
      'Fatores de risco e hist\u00f3rico familiar',
    ],
    essentialExamCodes: ['ECG', 'TROPONINA'],
    recommendedMedicationCodes: ['AAS_300MG', 'NITROGLICERINA_SL_5MG'],
    recommendedInterventionCodes: [
      'MONITORIZACAO_CARDIACA_CONTINUA',
      'REPOUSO_ABSOLUTO',
    ],
    unnecessaryExamCodes: ['ULTRASSOM_ABDOMINAL'],
    expectedDiagnosisKeywords: [
      'infarto',
      'iam',
      'sindrome coronariana',
      'sca',
      'angina',
      'isquemia',
      'supradesnivelamento',
    ],
    expectedDischargeDecisions: ['INTERNAR', 'TRANSFERIR'],
    criticalEarlyActions: {
      withinEvents: 6,
      anyOf: [
        { type: 'EXAMINATION_REQUESTED', code: 'ECG' },
        { type: 'EQUIPMENT_USED', code: 'ECG_APARELHO' },
        { type: 'EQUIPMENT_USED', code: 'MONITOR' },
      ],
      penaltyPoints: 20,
      message:
        'ECG ou monitoriza\u00e7\u00e3o cont\u00ednua n\u00e3o foram realizados nos primeiros eventos cr\u00edticos do atendimento (meta: ECG em at\u00e9 10 minutos).',
    },
    learningPoints: [
      'Na dor tor\u00e1cica t\u00edpica, o ECG de 12 deriva\u00e7\u00f5es e a monitoriza\u00e7\u00e3o devem ser imediatos.',
      'AAS precoce e analgesia/anti-isqu\u00eamicos s\u00e3o parte do tratamento; AINEs s\u00e3o contraindicados na SCA.',
      'O paciente com suspeita de infarto deve ser internado ou transferido para unidade com hemodin\u00e2mica.',
    ],
  },
  examinations: [
    imagingExam(
      'ECG',
      'ECG de 12 Deriva\u00e7\u00f5es (priorit\u00e1rio)',
      'CARDIOLOGY',
      'Eletrocardiograma imediato em 12 deriva\u00e7\u00f5es para identifica\u00e7\u00e3o de isquemia.',
      900,
      '/exames/ecg-12-derivacoes.svg',
      'Tra\u00e7ado eletrocardiogr\u00e1fico fict\u00edcio com supradesnivelamento do segmento ST em parede inferior.',
      'Laudo fict\u00edcio: taquicardia sinusal, supradesnivelamento de ST em DII, DIII e aVF com infradesnivelamento recíproco em aVL \u2014 compat\u00edvel com infarto agudo da parede inferior.',
      [
        row('Frequ\u00eancia card\u00edaca', '108', 'bpm', '60 a 100', 'HIGH'),
        row('Segmento ST (DII, DIII, aVF)', '+2,5', 'mm', '< 1', 'HIGH'),
        row('Intervalo QTc', '430', 'ms', '< 450'),
      ],
    ),
    labExam(
      'TROPONINA',
      'Troponina I Ultrassens\u00edvel',
      'Marcador de les\u00e3o mioc\u00e1rdica.',
      1100,
      [row('Troponina I', '0,42', 'ng/mL', '< 0,04', 'HIGH')],
      'Laudo fict\u00edcio: troponina elevada, compat\u00edvel com necrose mioc\u00e1rdica em evolu\u00e7\u00e3o.',
    ),
    imagingExam(
      'RAIO_X_TORAX',
      'Raio-X de T\u00f3rax (PA)',
      'IMAGING',
      'Radiografia tor\u00e1cica para avalia\u00e7\u00e3o de congest\u00e3o pulmonar e mediastino.',
      1200,
      '/exames/raio-x-torax.svg',
      'Imagem radiogr\u00e1fica fict\u00edcia de t\u00f3rax com \u00edndice cardiotor\u00e1cico no limite superior.',
      'Laudo fict\u00edcio: \u00e1rea card\u00edaca no limite superior, sem congest\u00e3o pulmonar ou alargamento mediastinal.',
    ),
    labExam(
      'HEMOGRAMA',
      'Hemograma Completo',
      'Avalia\u00e7\u00e3o das s\u00e9ries sangu\u00edneas antes de antitromb\u00f3ticos.',
      900,
      [
        row('Hemoglobina', '14,6', 'g/dL', '13,5 a 17,5'),
        row('Leuc\u00f3citos totais', '11.800', '/mm\u00b3', '4.000 a 11.000', 'HIGH'),
        row('Plaquetas', '231.000', '/mm\u00b3', '150.000 a 450.000'),
      ],
      'Laudo fict\u00edcio: leucocitose leve, esperada no estresse agudo; plaquetas normais.',
    ),
    imagingExam(
      'ULTRASSOM_ABDOMINAL',
      'Ultrassonografia Abdominal',
      'IMAGING',
      'Ultrassonografia de abdome total.',
      1300,
      '/exames/ultrassom-abdominal.svg',
      'Imagem de ultrassom abdominal fict\u00edcia sem altera\u00e7\u00f5es.',
      'Laudo fict\u00edcio: sem altera\u00e7\u00f5es ecogr\u00e1ficas relevantes.',
    ),
  ],
  medications: carlosMeds,
  interventions: carlosInterventions,
  equipments: standardEquipments('IDLE'),
};

// ---------------------------------------------------------------------------
// 4. Ana Beatriz Mendes \u2014 Cirurgia Geral / Gastroenterologia
// ---------------------------------------------------------------------------

const anaMeds: CatalogMedication[] = [
  med(
    'DIPIRONA_1G',
    'Dipirona 1 g (fict\u00edcio)',
    'Ampola 500 mg/mL',
    '1 g',
    'IV',
    'Analg\u00e9sico/antit\u00e9rmico \u2014 contraindicado pela alergia \u00e0 Dipirona registrada no prontu\u00e1rio.',
    'Contraindicado: urtic\u00e1ria pr\u00e9via \u00e0 Dipirona.',
    { allergenKeywords: ['dipirona'], safe: false },
  ),
  med(
    'PARACETAMOL_1G',
    'Paracetamol 1 g (fict\u00edcio)',
    'Comprimido 750 mg / Solu\u00e7\u00e3o IV',
    '1 g',
    'VO',
    'Analg\u00e9sico e antit\u00e9rmico seguro, sem restri\u00e7\u00e3o de alergia neste caso.',
    'Analgesia leve (-2 EVA) e discreta queda da temperatura (-0,3 \u00b0C).',
    { effect: { painDelta: -2, temperatureDelta: -0.3, heartRateDelta: -2 } },
  ),
  med(
    'ONDANSETRONA_4MG',
    'Ondansetrona 4 mg (fict\u00edcio)',
    'Ampola 4 mg/2 mL',
    '4 mg',
    'IV',
    'Antiem\u00e9tico para controle de n\u00e1useas e v\u00f4mitos.',
    'Al\u00edvio da n\u00e1usea com discreta redu\u00e7\u00e3o da FC (-1 bpm).',
    { effect: { heartRateDelta: -1 } },
  ),
  med(
    'CEFTRIAXONA_1G_IV',
    'Ceftriaxona 1 g (fict\u00edcio)',
    'Frasco-ampola 1 g',
    '1 g',
    'IV',
    'Antibi\u00f3tico de amplo espectro iniciado ap\u00f3s confirma\u00e7\u00e3o diagn\u00f3stica e avalia\u00e7\u00e3o cir\u00fargica.',
    'Cobertura antimicrobiana; queda t\u00e9rmica discreta (-0,2 \u00b0C).',
    { effect: { temperatureDelta: -0.2 } },
  ),
  med(
    'LAXATIVO_ENEMA',
    'Enema laxativo (fict\u00edcio)',
    'Solu\u00e7\u00e3o retal 120 mL',
    '120 mL',
    'Retal',
    'Contraindicado na suspeita de abdome agudo inflamat\u00f3rio (risco de perfura\u00e7\u00e3o).',
    'Contraindicado no abdome agudo.',
    { safe: false },
  ),
];

const anaInterventions: CatalogIntervention[] = [
  intervention(
    'JEJUM_ABSOLUTO',
    'Jejum absoluto',
    'Suporte Cl\u00ednico',
    'Manuten\u00e7\u00e3o em jejum para poss\u00edvel abordagem cir\u00fargica.',
    { effect: { nextClinicalStatus: 'Em jejum para avalia\u00e7\u00e3o cir\u00fargica' } },
  ),
  intervention(
    'HIDRATACAO_EV',
    'Hidrata\u00e7\u00e3o venosa com cristaloide',
    'Suporte Cl\u00ednico',
    'Infus\u00e3o de soro fisiol\u00f3gico 0,9% para reposi\u00e7\u00e3o vol\u00eamica e conforto.',
    { effect: { heartRateDelta: -4, systolicDelta: 3 } },
  ),
  IV_ACCESS,
  intervention(
    'AVALIACAO_CIRURGICA_URGENTE',
    'Avalia\u00e7\u00e3o da cirurgia geral',
    'Interconsulta',
    'Acionamento da equipe de cirurgia geral para decis\u00e3o sobre apendicectomia.',
    { effect: { nextClinicalStatus: 'Aguardando decis\u00e3o cir\u00fargica' } },
  ),
  intervention(
    'ALTA_SEM_INVESTIGACAO',
    'Alta sem investiga\u00e7\u00e3o complementar',
    'Restrito no Cen\u00e1rio',
    'Dispensa com dor abdominal em fossa il\u00edaca direita sem propedêutica \u2014 n\u00e3o permitida.',
    { allowed: false },
  ),
];

const anaCase: ScenarioCase = {
  slug: 'ana-mendes-cirurgia-dor-abdominal',
  title: 'Dor abdominal migrat\u00f3ria h\u00e1 12 horas',
  description:
    'Jovem com dor periumbilical que migrou para a fossa il\u00edaca direita, n\u00e1useas e febr\u00edcula. Treino de abdome agudo inflamat\u00f3rio e bloqueio de Dipirona.',
  specialty: 'Cirurgia Geral',
  difficulty: 'INTERMEDIARIO',
  triageLevel: 'AMARELO',
  estimatedMinutes: 12,
  patient: {
    name: 'Ana Beatriz Mendes',
    age: 27,
    sex: 'FEMININO',
    weightKg: 58,
    medicalRecordCode: 'MED-2026-0004',
  },
  record: {
    chiefComplaint:
      'Dor abdominal iniciada na regi\u00e3o umbilical que migrou para o quadrante inferior direito h\u00e1 12 horas, com perda de apetite e n\u00e1useas.',
    clinicalHistory:
      'Caso cl\u00ednico 100% fict\u00edcio. Dor peri-umbilical h\u00e1 12 horas, migrando para a fossa il\u00edaca direita, pior ao caminhar e tossir. Vomitou uma vez, apetite ausente e febr\u00edcula ontem \u00e0 noite. DUM h\u00e1 3 semanas, em uso de anticoncepcional oral.',
    allergies: ['Dipirona (urtic\u00e1ria pr\u00e9via)'],
    medications: ['Anticoncepcional oral combinado (uso cont\u00ednuo)'],
    notes:
      'Dados simulados para treino de abdome agudo. Considerar \u03b2-hCG antes de exames de imagem.',
  },
  initialState: {
    vitalSigns: {
      bloodPressureSystolic: 116,
      bloodPressureDiastolic: 72,
      heartRate: 96,
      respiratoryRate: 19,
      temperatureCelsius: 37.9,
      oxygenSaturation: 98,
      painScale: 7,
      recordedAt: '2026-12-18T10:00:00.000Z',
    },
    consciousnessLevel: 'L\u00facida e orientada (Glasgow 15)',
    generalAppearance:
      'Fácies de dor, posição antálgica com flexão do quadril direito, hidratada, corada.',
    clinicalStatus: 'Aten\u00e7\u00e3o cl\u00ednica',
    evolutionNotes: [
      'Admiss\u00e3o no pronto atendimento simulado com dor abdominal aguda.',
      'Febr\u00edcula e taquicardia leve aguardando investiga\u00e7\u00e3o.',
    ],
    activeLesions: [],
  },
  sceneConfig: {
    initialPose: 'supine',
    initialAccessories: { oxygenMask: false, ivAccess: false },
    hotspots: [
      {
        region: 'ABDOMEN',
        label: 'Fossa il\u00edaca direita',
        position3D: [-0.07, 1.13, -0.02],
        description:
          'Dor \u00e0 palpa\u00e7\u00e3o profunda em fossa il\u00edaca direita com descompress\u00e3o brusca dolorosa (Blumberg) e defesa localizada.',
      },
    ],
    accessoryTriggers: [
      {
        accessory: 'ivAccess',
        codes: ['ACESSO_VENOSO_PERIFERICO', 'HIDRATACAO_EV', 'ONDANSETRONA_4MG'],
      },
    ],
    suggestedQuestions: [
      'O que a senhora est\u00e1 sentindo?',
      'Quando e onde come\u00e7ou a dor?',
      'Teve n\u00e1usea, v\u00f4mito ou perda de apetite?',
      'Teve febre? Quando foi a \u00faltima menstrua\u00e7\u00e3o?',
      'Tem alergias ou usa medica\u00e7\u00f5es?',
    ],
    dialogue: [
      {
        pattern: '(quando|onde|come[c\u00e7]ou|in[i\u00ed]cio|h[a\u00e1] quanto)',
        answer:
          'Come\u00e7ou h\u00e1 umas 12 horas, em volta do umbigo. Depois foi descendo e agora d\u00f3i bem embaixo, do lado direito da barriga.',
        symptoms: [
          {
            id: 'dor-abdominal-migratoria',
            label: 'Dor abdominal migrat\u00f3ria para fossa il\u00edaca direita',
            bodyRegion: 'ABDOMEN',
            onset: 'H\u00e1 12 horas',
            intensity: 'Intensa (7/10)',
          },
        ],
      },
      {
        pattern: '(n[a\u00e1]usea|v[o\u00f4]mit|apetite|fome|enjo)',
        answer:
          'Perdi totalmente a fome, estou enjoada e vomitei uma vez de manh\u00e3.',
        symptoms: [
          {
            id: 'nausea-vomito',
            label: 'N\u00e1usea com um epis\u00f3dio de v\u00f4mito',
            bodyRegion: 'ABDOMEN',
            onset: 'H\u00e1 10 horas',
            intensity: 'Moderada',
          },
          {
            id: 'anorexia',
            label: 'Perda de apetite',
            bodyRegion: null,
            onset: 'H\u00e1 12 horas',
            intensity: 'Total',
          },
        ],
      },
      {
        pattern: '(febre|calafrio|diarr|intestin|evacu|menstru|gr[a\u00e1]vid|dum)',
        answer:
          'Tive uma febrinha ontem \u00e0 noite. Meu intestino est\u00e1 preso hoje. A \u00faltima menstrua\u00e7\u00e3o foi h\u00e1 umas 3 semanas e uso p\u00edlula.',
        symptoms: [
          {
            id: 'febricula',
            label: 'Febr\u00edcula',
            bodyRegion: null,
            onset: 'Ontem \u00e0 noite',
            intensity: 'Leve',
          },
        ],
      },
      {
        pattern: '(dor|d[o\u00f3]i|piora|movimento|tosse|andar|pular)',
        answer:
          'A dor piora quando ando, tusso ou me mexo. Fico melhor deitada com as pernas dobradas.',
        symptoms: [],
      },
    ],
  },
  scenarioRules: buildScenarioRules(anaMeds, anaInterventions, {
    heartRateDelta: 2,
    systolicDelta: 0,
    diastolicDelta: 0,
    temperatureDelta: 0.2,
    oxygenDelta: 0,
    painDelta: 1,
  }),
  evaluationCriteria: {
    expectedFindingRegions: ['ABDOMEN'],
    minInterviewQuestions: 3,
    keyQuestions: [
      'In\u00edcio e migra\u00e7\u00e3o da dor',
      'N\u00e1usea, v\u00f4mito e apetite',
      'Febre e \u00faltima menstrua\u00e7\u00e3o',
      'Alergias (Dipirona)',
    ],
    essentialExamCodes: ['HEMOGRAMA', 'PCR', 'BHCG', 'ULTRASSOM_ABDOMINAL'],
    recommendedMedicationCodes: ['PARACETAMOL_1G', 'ONDANSETRONA_4MG'],
    recommendedInterventionCodes: [
      'JEJUM_ABSOLUTO',
      'AVALIACAO_CIRURGICA_URGENTE',
      'HIDRATACAO_EV',
    ],
    unnecessaryExamCodes: ['ECG'],
    expectedDiagnosisKeywords: [
      'apendicite',
      'abdome agudo',
      'abdome agudo inflamatorio',
    ],
    expectedDischargeDecisions: ['INTERNAR', 'TRANSFERIR'],
    learningPoints: [
      'A dor migrat\u00f3ria para a fossa il\u00edaca direita com febr\u00edcula e leucocitose sugere apendicite aguda.',
      'Dipirona est\u00e1 contraindicada por alergia; prefira analgesia alternativa segura.',
      'Em mulheres em idade f\u00e9rtil, solicite \u03b2-hCG e evite laxativos no abdome agudo.',
    ],
  },
  examinations: [
    labExam(
      'HEMOGRAMA',
      'Hemograma Completo',
      'Avalia\u00e7\u00e3o das s\u00e9ries sangu\u00edneas e resposta inflamat\u00f3ria.',
      900,
      [
        row('Hemoglobina', '13,2', 'g/dL', '12,0 a 16,0'),
        row('Leuc\u00f3citos totais', '14.800', '/mm\u00b3', '4.000 a 11.000', 'HIGH'),
        row('Neutr\u00f3filos', '82', '%', '45 a 70', 'HIGH'),
        row('Plaquetas', '289.000', '/mm\u00b3', '150.000 a 450.000'),
      ],
      'Laudo fict\u00edcio: leucocitose com desvio \u00e0 esquerda, compat\u00edvel com processo inflamat\u00f3rio/infeccioso agudo.',
    ),
    labExam(
      'PCR',
      'Prote\u00edna C Reativa (PCR)',
      'Marcador inflamat\u00f3rio.',
      900,
      [row('PCR', '48', 'mg/L', '< 5', 'HIGH')],
      'Laudo fict\u00edcio: PCR elevada.',
    ),
    imagingExam(
      'ULTRASSOM_ABDOMINAL',
      'Ultrassonografia Abdominal',
      'IMAGING',
      'Ultrassonografia de abdome com foco em fossa il\u00edaca direita.',
      1300,
      '/exames/ultrassom-abdominal.svg',
      'Imagem de ultrassom fict\u00edcia com estrutura tubular n\u00e3o compress\u00edvel em fossa il\u00edaca direita.',
      'Laudo fict\u00edcio: ap\u00eandice cecal n\u00e3o compress\u00edvel de 9 mm com gordura periapendicular ecog\u00eanica \u2014 sinais de apendicite aguda.',
    ),
    labExam(
      'BHCG',
      '\u03b2-hCG Qualitativo',
      'Teste de gravidez em mulher em idade f\u00e9rtil antes de exames de imagem e cirurgia.',
      800,
      [row('\u03b2-hCG', 'Negativo', '', 'Negativo')],
      'Laudo fict\u00edcio: teste de gravidez negativo.',
    ),
    imagingExam(
      'ECG',
      'Eletrocardiograma (ECG)',
      'CARDIOLOGY',
      'Eletrocardiograma de repouso.',
      1100,
      '/exames/ecg-12-derivacoes.svg',
      'Tra\u00e7ado eletrocardiogr\u00e1fico fict\u00edcio com ritmo sinusal.',
      'Laudo fict\u00edcio: ritmo sinusal, FC 94 bpm, sem altera\u00e7\u00f5es.',
      [row('Frequ\u00eancia card\u00edaca', '94', 'bpm', '60 a 100')],
    ),
  ],
  medications: anaMeds,
  interventions: anaInterventions,
  equipments: standardEquipments('IN_USE'),
};

// ---------------------------------------------------------------------------
// 5. Jo\u00e3o Pedro Oliveira \u2014 Neurologia / Cl\u00ednica M\u00e9dica
// ---------------------------------------------------------------------------

const joaoMeds: CatalogMedication[] = [
  med(
    'SORO_FISIOLOGICO_09',
    'Soro Fisiol\u00f3gico 0,9% (fict\u00edcio)',
    'Bolsa 500 mL',
    '500 mL em 4 horas',
    'IV',
    'Cristaloide isot\u00f4nico para manuten\u00e7\u00e3o de volemia, sem solu\u00e7\u00f5es glicosadas no AVC agudo.',
    'Manuten\u00e7\u00e3o da volemia sem altera\u00e7\u00e3o relevante da PA.',
    { effect: { heartRateDelta: -1, nextClinicalStatus: 'Hidratado e monitorizado' } },
  ),
  med(
    'PARACETAMOL_500MG',
    'Paracetamol 500 mg (fict\u00edcio)',
    'Comprimido 500 mg',
    '500 mg',
    'VO',
    'Antit\u00e9rmico seguro caso a temperatura se eleve. Cuidado com via oral se houver disfagia.',
    'Efeito antit\u00e9rmico discreto; sem impacto na PA.',
    { effect: { temperatureDelta: -0.2 } },
  ),
  med(
    'NIFEDIPINA_SL_10MG',
    'Nifedipina sublingual 10 mg (fict\u00edcio)',
    'C\u00e1psula 10 mg',
    '10 mg',
    'SL',
    'Redu\u00e7\u00e3o abrupta da PA \u00e9 contraindicada no AVC isqu\u00eamico agudo (piora da penumbra isqu\u00eamica).',
    'Contraindicado: queda abrupta da press\u00e3o arterial.',
    { safe: false },
  ),
  med(
    'AAS_300MG',
    '\u00c1cido Acetilsalic\u00edlico 300 mg (fict\u00edcio)',
    'Comprimido',
    '300 mg',
    'VO',
    'Restrito at\u00e9 a exclus\u00e3o de hemorragia por TC de cr\u00e2nio e a decis\u00e3o de reperfus\u00e3o.',
    'Restrito antes da TC de cr\u00e2nio.',
    { safe: false },
  ),
  med(
    'GLICOSE_50_EV',
    'Glicose 50% (fict\u00edcio)',
    'Ampola 20 mL',
    '20 mL',
    'IV',
    'Indicada apenas na hipoglicemia confirmada \u2014 neste caso a glicemia est\u00e1 normal.',
    'Sem indica\u00e7\u00e3o: hiperglicemia iatrog\u00eanica prejudica o AVC.',
    { safe: false },
  ),
];

const joaoInterventions: CatalogIntervention[] = [
  intervention(
    'ACIONAR_PROTOCOLO_AVC',
    'Acionar protocolo de AVC',
    'Fluxo Assistencial',
    'Ativa\u00e7\u00e3o da equipe de neurologia e do fluxo priorit\u00e1rio para TC e decis\u00e3o de reperfus\u00e3o.',
    { effect: { nextClinicalStatus: 'Protocolo AVC ativado' } },
  ),
  intervention(
    'AVALIACAO_NEUROLOGICA_NIHSS',
    'Avalia\u00e7\u00e3o neurol\u00f3gica (NIHSS)',
    'Avalia\u00e7\u00e3o',
    'Aplica\u00e7\u00e3o da escala NIHSS para quantificar o d\u00e9ficit neurol\u00f3gico.',
    { effect: { heartRateDelta: 1 } },
  ),
  intervention(
    'MONITORIZACAO_CONTINUA',
    'Monitoriza\u00e7\u00e3o cont\u00ednua (ECG, SpO\u2082, PA)',
    'Monitoriza\u00e7\u00e3o',
    'Monitoriza\u00e7\u00e3o multiparam\u00e9trica cont\u00ednua em busca de arritmias e varia\u00e7\u00f5es pressoricas.',
    { effect: { heartRateDelta: -1 } },
  ),
  intervention(
    'POSICIONAR_CABECEIRA_30',
    'Cabeceira a 30\u00b0 e jejum (disfagia)',
    'Suporte Cl\u00ednico',
    'Posicionamento da cabeceira a 30\u00b0 e jejum at\u00e9 avalia\u00e7\u00e3o da degluti\u00e7\u00e3o.',
    { effect: { systolicDelta: -2, nextClinicalStatus: 'Cabeceira elevada e em jejum' } },
  ),
  IV_ACCESS,
];

const joaoCase: ScenarioCase = {
  slug: 'joao-oliveira-neurologia-deficit',
  title: 'Confus\u00e3o s\u00fabita com fraqueza \u00e0 direita',
  description:
    'Idoso com confus\u00e3o mental s\u00fabita, fala arrastada e perda de for\u00e7a em bra\u00e7o e perna direitos h\u00e1 1 hora. Treino de AVC agudo, glicemia capilar imediata e seguran\u00e7a com contraste iodado.',
  specialty: 'Neurologia',
  difficulty: 'AVANCADO',
  triageLevel: 'LARANJA',
  estimatedMinutes: 15,
  patient: {
    name: 'Jo\u00e3o Pedro Oliveira',
    age: 71,
    sex: 'MASCULINO',
    weightKg: 80,
    medicalRecordCode: 'MED-2026-0005',
  },
  record: {
    chiefComplaint:
      'Confus\u00e3o mental s\u00fabita, fala arrastada leve e perda de for\u00e7a no bra\u00e7o e na perna direitos iniciados h\u00e1 1 hora.',
    clinicalHistory:
      'Caso cl\u00ednico 100% fict\u00edcio. Hipertenso e dislipid\u00eamico, com fibrila\u00e7\u00e3o atrial paroxística sem anticoagula\u00e7\u00e3o. Sintomas iniciaram h\u00e1 1 hora, de forma s\u00fabita, percebidos pela esposa. Rea\u00e7\u00e3o anafil\u00e1tica pr\u00e9via a contraste iodado.',
    allergies: ['Contraste iodado (rea\u00e7\u00e3o anafil\u00e1tica pr\u00e9via)'],
    medications: [
      'Losartana 50 mg (2x ao dia)',
      'Sinvastatina 20 mg (noite)',
      '\u00c1cido acetilsalic\u00edlico 100 mg (uso irregular)',
    ],
    notes:
      'Dados simulados para treino de AVC isqu\u00eamico agudo. Janela terap\u00eautica em curso.',
  },
  initialState: {
    vitalSigns: {
      bloodPressureSystolic: 176,
      bloodPressureDiastolic: 102,
      heartRate: 84,
      respiratoryRate: 18,
      temperatureCelsius: 36.6,
      oxygenSaturation: 96,
      painScale: 0,
      recordedAt: '2026-12-18T10:00:00.000Z',
    },
    consciousnessLevel: 'Confuso, desorientado no tempo (Glasgow 14)',
    generalAppearance:
      'Fala arrastada, desvio leve de rima labial \u00e0 direita, for\u00e7a diminu\u00edda em hemicorpo direito.',
    clinicalStatus: 'Aten\u00e7\u00e3o cl\u00ednica',
    evolutionNotes: [
      'Admiss\u00e3o na emerg\u00eancia simulada com d\u00e9ficit neurol\u00f3gico agudo.',
      'Janela de 1 hora do in\u00edcio dos sintomas; glicemia e imagem aguardando solicita\u00e7\u00e3o.',
    ],
    activeLesions: [],
  },
  sceneConfig: {
    initialPose: 'elevated',
    initialAccessories: { oxygenMask: false, ivAccess: false },
    hotspots: [
      {
        region: 'HEAD',
        label: 'Cabe\u00e7a / neuro',
        position3D: [0, 1.225, -0.72],
        description:
          'Pupilas isoc\u00f3ricas e fotorreagentes, desvio de rima labial \u00e0 direita e fala arrastada.',
      },
      {
        region: 'RIGHT_ARM',
        label: 'Bra\u00e7o direito (for\u00e7a)',
        position3D: [-0.235, 1.08, -0.36],
        description:
          'For\u00e7a grau 2 em bra\u00e7o direito, reflexos aumentados, sem sinais de trauma.',
      },
      {
        region: 'RIGHT_LEG',
        label: 'Perna direita (for\u00e7a)',
        position3D: [-0.105, 1.16, 0.28],
        description:
          'For\u00e7a grau 3 em perna direita, sinal de Babinski positivo \u00e0 direita.',
      },
    ],
    accessoryTriggers: [
      {
        accessory: 'ivAccess',
        codes: ['ACESSO_VENOSO_PERIFERICO', 'SORO_FISIOLOGICO_09'],
      },
    ],
    suggestedQuestions: [
      'O que o senhor est\u00e1 sentindo?',
      'Quando come\u00e7aram os sintomas?',
      'Est\u00e1 com fraqueza no bra\u00e7o ou na perna?',
      'Tem dor de cabe\u00e7a ou altera\u00e7\u00e3o da vis\u00e3o?',
      'Tem alergias ou usa medica\u00e7\u00f5es?',
    ],
    dialogue: [
      {
        pattern: '(quando|come[c\u00e7]ou|in[i\u00ed]cio|h[a\u00e1] quanto)',
        answer:
          'Foi de repente... faz uma hora, eu tomava caf\u00e9... minha esposa disse que minha fala ficou enrolada.',
        symptoms: [
          {
            id: 'fala-arrastada',
            label: 'Fala arrastada de in\u00edcio s\u00fabito',
            bodyRegion: 'HEAD',
            onset: 'H\u00e1 1 hora',
            intensity: 'Leve a moderada',
          },
        ],
      },
      {
        pattern: '(for[c\u00e7]a|bra[c\u00e7]o|perna|mover|dorm|fraco|pesad)',
        answer:
          'O bra\u00e7o e a perna do lado direito est\u00e3o pesados... n\u00e3o obedecem direito.',
        symptoms: [
          {
            id: 'fraqueza-braco-direito',
            label: 'Perda de for\u00e7a no bra\u00e7o direito',
            bodyRegion: 'RIGHT_ARM',
            onset: 'H\u00e1 1 hora',
            intensity: 'Moderada a grave',
          },
          {
            id: 'fraqueza-perna-direita',
            label: 'Perda de for\u00e7a na perna direita',
            bodyRegion: 'RIGHT_LEG',
            onset: 'H\u00e1 1 hora',
            intensity: 'Moderada',
          },
        ],
      },
      {
        pattern: '(cabe[c\u00e7]a|dor|vis[a\u00e3]o|enxerg|tontur|confus|lembr|orienta)',
        answer:
          'Estou meio confuso... sem dor de cabe\u00e7a forte. A vista est\u00e1 um pouco emba\u00e7ada.',
        symptoms: [
          {
            id: 'confusao-mental',
            label: 'Confus\u00e3o mental de in\u00edcio s\u00fabito',
            bodyRegion: 'HEAD',
            onset: 'H\u00e1 1 hora',
            intensity: 'Moderada',
          },
        ],
      },
      {
        pattern: '(hist[o\u00f3]ri|press[a\u00e3]o|diabet|cora[c\u00e7][a\u00e3]o|arritmia|anticoag)',
        answer:
          'Tenho press\u00e3o alta e o colesterol. O m\u00e9dico j\u00e1 falou de uma arritmia, mas n\u00e3o tomo anticoagulante.',
        symptoms: [],
      },
    ],
  },
  scenarioRules: buildScenarioRules(joaoMeds, joaoInterventions, {
    heartRateDelta: 1,
    systolicDelta: 2,
    diastolicDelta: 1,
    temperatureDelta: 0,
    oxygenDelta: -1,
    painDelta: 0,
  }),
  evaluationCriteria: {
    expectedFindingRegions: ['HEAD', 'RIGHT_ARM', 'RIGHT_LEG'],
    minInterviewQuestions: 3,
    keyQuestions: [
      'Hor\u00e1rio de in\u00edcio dos sintomas (janela terap\u00eautica)',
      'D\u00e9ficit motor e fala',
      'Antecedentes (HAS, FA, anticoagula\u00e7\u00e3o)',
      'Alergia a contraste iodado',
    ],
    essentialExamCodes: ['GLICEMIA_CAPILAR', 'TC_CRANIO'],
    recommendedMedicationCodes: ['SORO_FISIOLOGICO_09'],
    recommendedInterventionCodes: [
      'ACIONAR_PROTOCOLO_AVC',
      'AVALIACAO_NEUROLOGICA_NIHSS',
      'MONITORIZACAO_CONTINUA',
    ],
    unnecessaryExamCodes: ['ANGIOTC_CONTRASTE'],
    expectedDiagnosisKeywords: [
      'avc',
      'acidente vascular',
      'isquemic',
      'ataque isquemico',
      'deficit neurologico',
    ],
    expectedDischargeDecisions: ['INTERNAR', 'TRANSFERIR'],
    criticalEarlyActions: {
      withinEvents: 6,
      anyOf: [{ type: 'EXAMINATION_REQUESTED', code: 'GLICEMIA_CAPILAR' }],
      penaltyPoints: 20,
      message:
        'Glicemia capilar imediata n\u00e3o foi solicitada nos primeiros eventos \u2014 obrigat\u00f3ria para descartar hipoglicemia como imitador de AVC.',
    },
    learningPoints: [
      'No d\u00e9ficit neurol\u00f3gico agudo, a glicemia capilar imediata descarta hipoglicemia e a TC de cr\u00e2nio sem contraste exclui hemorragia.',
      'Contraste iodado est\u00e1 contraindicado por alergia anafil\u00e1tica registrada: bloqueie exames com contraste.',
      'N\u00e3o reduza a PA abruptamente no AVC isqu\u00eamico agudo; acione o protocolo de AVC e registre o hor\u00e1rio de in\u00edcio.',
    ],
  },
  examinations: [
    labExam(
      'GLICEMIA_CAPILAR',
      'Glicemia Capilar Imediata',
      'Teste r\u00e1pido de glicose \u00e0 beira-leito (obrigat\u00f3rio no d\u00e9ficit neurol\u00f3gico agudo).',
      300,
      [row('Glicemia capilar', '112', 'mg/dL', '70 a 140')],
      'Laudo fict\u00edcio: glicemia normal, afastando hipoglicemia como causa do d\u00e9ficit.',
    ),
    imagingExam(
      'TC_CRANIO',
      'TC de Cr\u00e2nio sem Contraste',
      'IMAGING',
      'Tomografia computadorizada de cr\u00e2nio sem contraste para excluir hemorragia.',
      1200,
      '/exames/tc-cranio.svg',
      'Imagem de TC de cr\u00e2nio fict\u00edcia sem hemorragia intracraniana.',
      'Laudo fict\u00edcio: sem hemorragia intracraniana; discreto apagamento de sulcos em territ\u00f3rio de ACM esquerda.',
    ),
    imagingExam(
      'ANGIOTC_CONTRASTE',
      'Angio-TC de Cr\u00e2nio com Contraste Iodado',
      'IMAGING',
      'Angiotomografia com contraste iodado para avalia\u00e7\u00e3o de oclus\u00e3o vascular.',
      1400,
      '/exames/tc-cranio.svg',
      'Angio-TC fict\u00edcia.',
      'Laudo fict\u00edcio.',
      null,
      ['contraste', 'iodado'],
    ),
    imagingExam(
      'ECG',
      'Eletrocardiograma (ECG)',
      'CARDIOLOGY',
      'ECG de 12 deriva\u00e7\u00f5es para investigar fibrila\u00e7\u00e3o atrial.',
      1000,
      '/exames/ecg-12-derivacoes.svg',
      'Tra\u00e7ado eletrocardiogr\u00e1fico fict\u00edcio com ritmo irregular.',
      'Laudo fict\u00edcio: fibrila\u00e7\u00e3o atrial com resposta ventricular controlada a 84 bpm.',
      [row('Frequ\u00eancia card\u00edaca', '84', 'bpm', '60 a 100')],
    ),
    labExam(
      'COAGULOGRAMA',
      'Coagulograma (TP/INR e TTPA)',
      'Avalia\u00e7\u00e3o da coagula\u00e7\u00e3o antes de decis\u00e3o de reperfus\u00e3o.',
      900,
      [
        row('INR', '1,0', '', '0,8 a 1,2'),
        row('TTPA (rela\u00e7\u00e3o)', '1,0', '', '0,8 a 1,2'),
        row('Plaquetas', '214.000', '/mm\u00b3', '150.000 a 450.000'),
      ],
      'Laudo fict\u00edcio: coagulograma normal.',
    ),
  ],
  medications: joaoMeds,
  interventions: joaoInterventions,
  equipments: standardEquipments('IN_USE'),
};

export const SCENARIO_CASES: ScenarioCase[] = [
  robertoCase,
  marianaCase,
  carlosCase,
  anaCase,
  joaoCase,
];

export const DEMO_USERS = [
  {
    name: 'Estudante Demonstra\u00e7\u00e3o',
    email: 'estudante@medisimbr.com',
    password: 'Medisim@2026',
    role: 'STUDENT' as const,
    institution: 'Universidade Fict\u00edcia MEDISIM',
    courseOrSpecialty: 'Medicina',
  },
  {
    name: 'Instrutor Demonstra\u00e7\u00e3o',
    email: 'instrutor@medisimbr.com',
    password: 'Medisim@2026',
    role: 'INSTRUCTOR' as const,
    institution: 'Universidade Fict\u00edcia MEDISIM',
    courseOrSpecialty: 'Cl\u00ednica M\u00e9dica',
  },
];

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '?';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

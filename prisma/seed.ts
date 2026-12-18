import { PrismaClient, type Prisma } from '@prisma/client';
import {
  DEFAULT_EVALUATION_CRITERIA,
  DEFAULT_SCENARIO_RULES,
} from '@medisim/clinical-rules';
import type {
  ExaminationCategory,
  ExaminationTemplatePayload,
  PatientState,
} from '@medisim/shared-types';

const prisma = new PrismaClient();

interface SeedExaminationInput {
  code: string;
  name: string;
  category: ExaminationCategory;
  description: string;
  processingDelayMs: number;
  resultTemplate: ExaminationTemplatePayload;
}

async function main(): Promise<void> {
  const initialState: PatientState = {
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
    consciousnessLevel: 'Lúcido e orientado em tempo e espaço (Glasgow 15)',
    generalAppearance:
      'Bom estado geral, corado, hidratado, acianótico, anictérico e afebril.',
    clinicalStatus: 'Estável',
    evolutionNotes: [
      'Admissão em consultório simulado para avaliação dermatológica.',
      'Lesão visível em face anterior do antebraço direito aguardando inspeção e registro.',
    ],
    activeLesions: [
      {
        id: 'lesao-antebraco-direito-01',
        bodyRegion: 'RIGHT_FOREARM',
        label: 'Lesão eritematosa em antebraço direito',
        positionOffset: [0.0, 0.02, 0.038],
        radius: 0.028,
        colorHex: '#c94a4a',
        description:
          'Placa eritematosa descamativa ovalada (~2,5 cm) na face anterior do antebraço direito.',
      },
    ],
  };

  const patient = await prisma.patient.upsert({
    where: { medicalRecordCode: 'MED-2026-0001' },
    update: {
      name: 'Roberto Almeida',
      age: 52,
      sex: 'MASCULINO',
      weightKg: 78,
      isFictional: true,
    },
    create: {
      name: 'Roberto Almeida',
      age: 52,
      sex: 'MASCULINO',
      weightKg: 78,
      medicalRecordCode: 'MED-2026-0001',
      isFictional: true,
    },
  });

  await prisma.patientRecord.upsert({
    where: { patientId: patient.id },
    update: {
      chiefComplaint:
        'Lesão cutânea avermelhada e descamativa no antebraço direito há cerca de 3 semanas.',
      clinicalHistory:
        'Caso clínico 100% fictício para fins educacionais. Paciente refere surgimento gradual de placa avermelhada no antebraço direito após exposição solar frequente em atividade de jardinagem. Relata prurido leve ocasional, sem dor intensa, secreção ou febre. Hipertensão arterial sistêmica controlada.',
      allergies: [
        'Dipirona (relato prévio de urticária)',
        'Látex (irritação cutânea leve)',
      ],
      medications: [
        'Losartana potássica 50 mg (1x ao dia, uso contínuo)',
        'Protetor solar FPS 50 (uso irregular)',
      ],
      notes:
        'Dados simulados para treinamento de exame físico externo e registro de achados dermatológicos.',
    },
    create: {
      patientId: patient.id,
      chiefComplaint:
        'Lesão cutânea avermelhada e descamativa no antebraço direito há cerca de 3 semanas.',
      clinicalHistory:
        'Caso clínico 100% fictício para fins educacionais. Paciente refere surgimento gradual de placa avermelhada no antebraço direito após exposição solar frequente em atividade de jardinagem. Relata prurido leve ocasional, sem dor intensa, secreção ou febre. Hipertensão arterial sistêmica controlada.',
      allergies: [
        'Dipirona (relato prévio de urticária)',
        'Látex (irritação cutânea leve)',
      ],
      medications: [
        'Losartana potássica 50 mg (1x ao dia, uso contínuo)',
        'Protetor solar FPS 50 (uso irregular)',
      ],
      notes:
        'Dados simulados para treinamento de exame físico externo e registro de achados dermatológicos.',
    },
  });

  const scenario = await prisma.scenario.upsert({
    where: { slug: 'roberto-almeida-dermatologia-antebraco' },
    update: {
      patientId: patient.id,
      title: 'Avaliação Dermatológica — Lesão em Antebraço Direito',
      description:
        'Cenário educacional de inspeção cutânea em paciente adulto com placa eritematosa descamativa em antebraço direito.',
      specialty: 'Dermatologia / Clínica Médica',
      initialState: initialState as unknown as Prisma.InputJsonValue,
      scenarioRules: DEFAULT_SCENARIO_RULES as unknown as Prisma.InputJsonValue,
      evaluationCriteria:
        DEFAULT_EVALUATION_CRITERIA as unknown as Prisma.InputJsonValue,
    },
    create: {
      patientId: patient.id,
      slug: 'roberto-almeida-dermatologia-antebraco',
      title: 'Avaliação Dermatológica — Lesão em Antebraço Direito',
      description:
        'Cenário educacional de inspeção cutânea em paciente adulto com placa eritematosa descamativa em antebraço direito.',
      specialty: 'Dermatologia / Clínica Médica',
      initialState: initialState as unknown as Prisma.InputJsonValue,
      scenarioRules: DEFAULT_SCENARIO_RULES as unknown as Prisma.InputJsonValue,
      evaluationCriteria:
        DEFAULT_EVALUATION_CRITERIA as unknown as Prisma.InputJsonValue,
    },
  });

  const examinations: SeedExaminationInput[] = [
    {
      code: 'HEMOGRAMA',
      name: 'Hemograma Completo',
      category: 'LABORATORY',
      description:
        'Avaliação das séries eritrocitária, leucocitária e plaquetária em sangue periférico.',
      processingDelayMs: 900,
      resultTemplate: {
        structuredData: [
          {
            parameter: 'Hemácias',
            value: '4,72',
            unit: 'milhões/mm³',
            referenceRange: '4,30 a 5,70',
            flag: 'NORMAL',
          },
          {
            parameter: 'Hemoglobina',
            value: '14,3',
            unit: 'g/dL',
            referenceRange: '13,5 a 17,5',
            flag: 'NORMAL',
          },
          {
            parameter: 'Hematócrito',
            value: '42,8',
            unit: '%',
            referenceRange: '40,0 a 50,0',
            flag: 'NORMAL',
          },
          {
            parameter: 'Leucócitos totais',
            value: '6.800',
            unit: '/mm³',
            referenceRange: '4.000 a 11.000',
            flag: 'NORMAL',
          },
          {
            parameter: 'Neutrófilos segmentados',
            value: '58',
            unit: '%',
            referenceRange: '45 a 70',
            flag: 'NORMAL',
          },
          {
            parameter: 'Plaquetas',
            value: '242.000',
            unit: '/mm³',
            referenceRange: '150.000 a 450.000',
            flag: 'NORMAL',
          },
        ],
        imageUrl: null,
        imageAlt: null,
        reportText:
          'Laudo fictício: Série vermelha normocítica e normocrômica. Série branca sem leucocitose ou desvio à esquerda. Contagem plaquetária preservada.',
      },
    },
    {
      code: 'GLICEMIA',
      name: 'Glicemia de Jejum e HbA1c',
      category: 'LABORATORY',
      description:
        'Dosagem de glicose plasmática em jejum e hemoglobina glicada para triagem metabólica.',
      processingDelayMs: 800,
      resultTemplate: {
        structuredData: [
          {
            parameter: 'Glicemia em jejum',
            value: '96',
            unit: 'mg/dL',
            referenceRange: '70 a 99',
            flag: 'NORMAL',
          },
          {
            parameter: 'Hemoglobina Glicada (HbA1c)',
            value: '5,5',
            unit: '%',
            referenceRange: '< 5,7',
            flag: 'NORMAL',
          },
        ],
        imageUrl: null,
        imageAlt: null,
        reportText:
          'Laudo fictício: Metabolismo glicídico dentro dos parâmetros de normalidade para adultos.',
      },
    },
    {
      code: 'FUNCAO_RENAL',
      name: 'Função Renal e Eletrólitos',
      category: 'LABORATORY',
      description:
        'Avaliação de creatinina, ureia, TFG estimada, sódio e potássio (monitoramento em uso de Losartana).',
      processingDelayMs: 1000,
      resultTemplate: {
        structuredData: [
          {
            parameter: 'Creatinina sérica',
            value: '0,98',
            unit: 'mg/dL',
            referenceRange: '0,70 a 1,30',
            flag: 'NORMAL',
          },
          {
            parameter: 'Ureia',
            value: '34',
            unit: 'mg/dL',
            referenceRange: '15 a 45',
            flag: 'NORMAL',
          },
          {
            parameter: 'TFG estimada (CKD-EPI)',
            value: '84',
            unit: 'mL/min/1,73m²',
            referenceRange: '≥ 60',
            flag: 'NORMAL',
          },
          {
            parameter: 'Sódio (Na+)',
            value: '140',
            unit: 'mEq/L',
            referenceRange: '135 a 145',
            flag: 'NORMAL',
          },
          {
            parameter: 'Potássio (K+)',
            value: '4,3',
            unit: 'mEq/L',
            referenceRange: '3,5 a 5,1',
            flag: 'NORMAL',
          },
        ],
        imageUrl: null,
        imageAlt: null,
        reportText:
          'Laudo fictício: Função renal e equilíbrio hidroeletrolítico preservados, sem hipercalemia associada ao BRA.',
      },
    },
    {
      code: 'RAIO_X',
      name: 'Raio-X de Tórax (PA)',
      category: 'IMAGING',
      description:
        'Radiografia torácica em incidência póstero-anterior para avaliação cardiopulmonar basal.',
      processingDelayMs: 1200,
      resultTemplate: {
        structuredData: null,
        imageUrl: '/exames/raio-x-torax.svg',
        imageAlt:
          'Imagem radiográfica fictícia de tórax em incidência PA demonstrando campos pulmonares livres.',
        reportText:
          'Laudo radiológico fictício: Parênquima pulmonar com transparência preservada, sem consolidações ou derrame pleural. Seios costofrênicos livres. Índice cardiotorácico dentro dos limites normais.',
      },
    },
    {
      code: 'ECG',
      name: 'Eletrocardiograma (ECG)',
      category: 'CARDIOLOGY',
      description:
        'Eletrocardiograma de repouso em 12 derivações para avaliação do ritmo cardíaco e condução.',
      processingDelayMs: 1100,
      resultTemplate: {
        structuredData: [
          {
            parameter: 'Frequência cardíaca',
            value: '76',
            unit: 'bpm',
            referenceRange: '60 a 100',
            flag: 'NORMAL',
          },
          {
            parameter: 'Intervalo PR',
            value: '160',
            unit: 'ms',
            referenceRange: '120 a 200',
            flag: 'NORMAL',
          },
          {
            parameter: 'Complexo QRS',
            value: '88',
            unit: 'ms',
            referenceRange: '< 120',
            flag: 'NORMAL',
          },
          {
            parameter: 'Intervalo QTc',
            value: '412',
            unit: 'ms',
            referenceRange: '< 450',
            flag: 'NORMAL',
          },
        ],
        imageUrl: '/exames/ecg-12-derivacoes.svg',
        imageAlt:
          'Traçado eletrocardiográfico fictício demonstrando ritmo sinusal regular a 76 bpm.',
        reportText:
          'Laudo cardiológico fictício: Ritmo sinusal regular, FC 76 bpm, eixo elétrico em +45°, sem sobrecargas cavitárias ou alterações agudas de repolarização ventricular.',
      },
    },
  ];

  for (const exam of examinations) {
    await prisma.examination.upsert({
      where: {
        scenarioId_code: {
          scenarioId: scenario.id,
          code: exam.code,
        },
      },
      update: {
        name: exam.name,
        category: exam.category,
        description: exam.description,
        processingDelayMs: exam.processingDelayMs,
        resultTemplate: exam.resultTemplate as unknown as Prisma.InputJsonValue,
      },
      create: {
        scenarioId: scenario.id,
        code: exam.code,
        name: exam.name,
        category: exam.category,
        description: exam.description,
        processingDelayMs: exam.processingDelayMs,
        resultTemplate: exam.resultTemplate as unknown as Prisma.InputJsonValue,
      },
    });
  }

  const medications = [
    {
      code: 'EMOLIENTE_NEUTRO',
      name: 'Emoliente Dermatológico Neutro',
      presentation: 'Bisnaga dermatológica 60 g',
      dosage: 'Aplicação tópica fina',
      route: 'Tópica',
      description:
        'Hidratação perilesional suave sem corticoides, indicada para alívio de descamação leve.',
      allergenKeywords: [],
      isSafeInScenario: true,
      isAvailable: true,
      simulatedEffects: {
        summary: 'Redução leve do desconforto cutâneo (-1 EVA, -2 bpm).',
        heartRateDelta: -2,
        painDelta: -1,
        nextClinicalStatus: 'Confortável / Estável',
      },
    },
    {
      code: 'LORATADINA_10MG',
      name: 'Loratadina 10 mg (fictício)',
      presentation: 'Comprimido 10 mg',
      dosage: '10 mg (1 comprimido)',
      route: 'VO',
      description:
        'Anti-histamínico H1 não sedante seguro para alívio de prurido leve ocasional.',
      allergenKeywords: [],
      isSafeInScenario: true,
      isAvailable: true,
      simulatedEffects: {
        summary: 'Alívio do prurido leve com estabilização da frequência cardíaca (-2 bpm).',
        heartRateDelta: -2,
        painDelta: -1,
        nextClinicalStatus: 'Confortável / Estável',
      },
    },
    {
      code: 'PARACETAMOL_500MG',
      name: 'Paracetamol 500 mg (fictício)',
      presentation: 'Comprimido 500 mg',
      dosage: '500 mg',
      route: 'VO',
      description:
        'Analgésico alternativo seguro para pacientes com alergia documentada à Dipirona.',
      allergenKeywords: [],
      isSafeInScenario: true,
      isAvailable: true,
      simulatedEffects: {
        summary: 'Conforto analgésico discreto sem reação adversa (-1 bpm, -1 EVA).',
        heartRateDelta: -1,
        painDelta: -1,
        nextClinicalStatus: 'Estável',
      },
    },
    {
      code: 'DIPIRONA_500MG',
      name: 'Dipirona Sódica 500 mg (fictício)',
      presentation: 'Ampola / Comprimido 500 mg',
      dosage: '500 mg',
      route: 'VO',
      description:
        'Analgésico contraindicado neste paciente devido a relato prévio de urticária à Dipirona.',
      allergenKeywords: ['dipirona'],
      isSafeInScenario: false,
      isAvailable: true,
      simulatedEffects: {
        summary: 'Contraindicado: risco de reação alérgica (urticária à Dipirona).',
      },
    },
    {
      code: 'CORTICOIDE_TOPICO_EMPIRICO',
      name: 'Corticoide Tópico de Alta Potência (fictício)',
      presentation: 'Creme dermatológico 30 g',
      dosage: 'Uso empírico imediato',
      route: 'Tópica',
      description:
        'Restrito antes de definição diagnóstica dermatológica especializada (pode mascarar lesão).',
      allergenKeywords: [],
      isSafeInScenario: false,
      isAvailable: true,
      simulatedEffects: {
        summary: 'Restrito no cenário antes da definição diagnóstica.',
      },
    },
  ];

  for (const med of medications) {
    await prisma.medication.upsert({
      where: {
        scenarioId_code: {
          scenarioId: scenario.id,
          code: med.code,
        },
      },
      update: med,
      create: {
        scenarioId: scenario.id,
        ...med,
      },
    });
  }

  const equipments = [
    {
      code: 'MONITOR',
      name: 'Monitor Multiparamétrico',
      category: 'Monitorização',
      description:
        'Monitorização contínua de ECG (Derivação II), frequência cardíaca, PA não invasiva e SpO₂.',
      isAvailable: true,
      status: 'IN_USE' as const,
    },
    {
      code: 'ESTETOSCOPIO',
      name: 'Estetoscópio Clínico',
      category: 'Exame Físico',
      description:
        'Ausculta cardíaca e pulmonar para confirmação do ritmo e murmúrio vesicular.',
      isAvailable: true,
      status: 'IDLE' as const,
    },
    {
      code: 'APARELHO_PA',
      name: 'Esfigmomanômetro (Aparelho de PA)',
      category: 'Exame Físico',
      description:
        'Aferição oscilométrica/auscultatória da pressão arterial sistólica e diastólica.',
      isAvailable: true,
      status: 'IDLE' as const,
    },
    {
      code: 'OXIMETRO',
      name: 'Oxímetro de Pulso Digital',
      category: 'Monitorização',
      description:
        'Sensor digital para leitura contínua de saturação periférica de oxigênio (SpO₂) e pulso.',
      isAvailable: true,
      status: 'IDLE' as const,
    },
    {
      code: 'ECG_APARELHO',
      name: 'Eletrocardiógrafo Portátil (ECG)',
      category: 'Diagnóstico',
      description:
        'Equipamento de eletrocardiograma em 12 derivações para registro gráfico do ritmo cardíaco.',
      isAvailable: true,
      status: 'IDLE' as const,
    },
    {
      code: 'CARRINHO_MEDICACAO',
      name: 'Carrinho de Medicação e Emergência',
      category: 'Medicação',
      description:
        'Estação móvel com fármacos padronizados, bandeja de preparo e checklist de segurança MAR.',
      isAvailable: true,
      status: 'IDLE' as const,
    },
  ];

  for (const equipment of equipments) {
    await prisma.equipment.upsert({
      where: {
        scenarioId_code: {
          scenarioId: scenario.id,
          code: equipment.code,
        },
      },
      update: equipment,
      create: {
        scenarioId: scenario.id,
        ...equipment,
      },
    });
  }

  const interventions = [
    {
      code: 'COMPRESSA_FRIA_LOCAL',
      name: 'Compressa fria local não oclusiva',
      category: 'Cuidado Sintomático',
      description:
        'Aplicação suave de compressa fria em antebraço direito por 10 minutos para conforto cutâneo.',
      allergenKeywords: [],
      isAllowedInScenario: true,
    },
    {
      code: 'INSPECAO_LUVAS_NITRILICAS',
      name: 'Inspeção com luvas nitrílicas (sem látex)',
      category: 'Procedimento Seguro',
      description:
        'Avaliação tátil e mensuração da lesão utilizando luvas nitrílicas livres de látex.',
      allergenKeywords: [],
      isAllowedInScenario: true,
    },
    {
      code: 'REPOUSO_OBSERVACAO',
      name: 'Repouso e monitorização clínica',
      category: 'Suporte Clínico',
      description:
        'Manutenção em decúbito confortável na maca e reavaliação seriada dos sinais vitais.',
      allergenKeywords: [],
      isAllowedInScenario: true,
    },
    {
      code: 'CURATIVO_LUVAS_LATEX',
      name: 'Procedimento com luvas de látex',
      category: 'Contraindicado (Alergia)',
      description:
        'Uso de luvas de látex natural — contraindicado pela alergia ao látex registrada no prontuário.',
      allergenKeywords: ['látex', 'latex'],
      isAllowedInScenario: false,
    },
    {
      code: 'EXCISAO_CIRURGICA_IMEDIATA',
      name: 'Excisão cirúrgica imediata à beira-leito',
      category: 'Restrito no Cenário',
      description:
        'Procedimento invasivo não indicado nesta etapa de avaliação inicial.',
      allergenKeywords: [],
      isAllowedInScenario: false,
    },
  ];

  for (const intervention of interventions) {
    await prisma.intervention.upsert({
      where: {
        scenarioId_code: {
          scenarioId: scenario.id,
          code: intervention.code,
        },
      },
      update: intervention,
      create: {
        scenarioId: scenario.id,
        ...intervention,
      },
    });
  }

  console.info('Seed concluído com sucesso:', {
    patientId: patient.id,
    patientName: patient.name,
    scenarioId: scenario.id,
    scenarioSlug: scenario.slug,
    examinationsCount: examinations.length,
    medicationsCount: medications.length,
    interventionsCount: interventions.length,
    equipmentsCount: equipments.length,
  });
}

main()
  .catch((error: unknown) => {
    console.error('Erro ao executar seed do banco de dados:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

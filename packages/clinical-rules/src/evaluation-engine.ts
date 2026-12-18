import type {
  BodyRegion,
  DischargeDecision,
  EvaluationCriteria,
  EvaluationScoreItem,
  SessionEventType,
} from '@medisim/shared-types';

export const DEFAULT_EVALUATION_CRITERIA: EvaluationCriteria = {
  expectedFindingRegions: ['RIGHT_ARM', 'RIGHT_FOREARM'],
  minInterviewQuestions: 2,
  recommendedMedicationCodes: ['EMOLIENTE_NEUTRO', 'LORATADINA_10MG'],
  recommendedInterventionCodes: [
    'COMPRESSA_FRIA_LOCAL',
    'INSPECAO_LUVAS_NITRILICAS',
  ],
  unnecessaryExamCodes: ['RAIO_X', 'ECG'],
  expectedDiagnosisKeywords: [
    'dermatite',
    'eczema',
    'ceratose',
    'actinica',
    'psoriase',
    'placa',
    'lesao cutanea',
  ],
  expectedDischargeDecisions: ['ALTA', 'ENCAMINHAR'],
  learningPoints: [
    'Sempre conferir alergias registradas no prontuário (como Dipirona e Látex) antes de prescrever medicações ou escolher insumos para procedimentos.',
    'Na avaliação dermatológica focalizada com sinais vitais estáveis, anamnese dirigida e exame físico detalhado são prioritários em relação a exames de imagem/cardiológicos sem indicação clínica.',
    'Registrar localização anatômica, tamanho, cor, formato e superfície favorece a continuidade segura do acompanhamento ambulatorial.',
  ],
};

export interface EvaluationSessionInput {
  findings: Array<{ bodyRegion: BodyRegion; location: string }>;
  events: Array<{ type: SessionEventType; payload: Record<string, unknown> | null }>;
  requestedExaminations: Array<{ code: string; name: string }>;
  primaryDiagnosis: string | null;
  differentialDiagnoses: string[];
  justification: string | null;
  dischargeDecision: DischargeDecision | null;
}

export interface ComputedEvaluationResult {
  totalScore: number;
  maxScore: number;
  percentage: number;
  breakdown: EvaluationScoreItem[];
  strengths: string[];
  omissions: string[];
  unnecessaryExams: string[];
  learningPoints: string[];
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function extractPayloadCode(
  payload: Record<string, unknown> | null,
): string | null {
  if (!payload) {
    return null;
  }
  const code = payload.code;
  return typeof code === 'string' ? code.trim().toUpperCase() : null;
}

export function evaluateClinicalSession(
  input: EvaluationSessionInput,
  criteria: EvaluationCriteria = DEFAULT_EVALUATION_CRITERIA,
): ComputedEvaluationResult {
  const breakdown: EvaluationScoreItem[] = [];
  const strengths: string[] = [];
  const omissions: string[] = [];
  const unnecessaryExams: string[] = [];

  // 1. Anamnese (20 pts)
  const questionCount = input.events.filter(
    (event) => event.type === 'PATIENT_QUESTION_ASKED',
  ).length;
  let interviewPoints = 0;
  let interviewStatus: EvaluationScoreItem['status'] = 'missed';

  if (questionCount >= criteria.minInterviewQuestions) {
    interviewPoints = 20;
    interviewStatus = 'full';
    strengths.push(
      `Anamnese conduzida com ${questionCount} pergunta(s) ao paciente virtual.`,
    );
  } else if (questionCount > 0) {
    interviewPoints = 10;
    interviewStatus = 'partial';
    omissions.push(
      'Anamnese resumida: recomenda-se explorar início, sintomas associados, alergias e medicações.',
    );
  } else {
    omissions.push('Nenhuma pergunta clínica foi realizada ao paciente.');
  }

  breakdown.push({
    category: 'Anamnese',
    label: 'Entrevista com o paciente virtual',
    pointsEarned: interviewPoints,
    maxPoints: 20,
    status: interviewStatus,
    details: `${questionCount} pergunta(s) registrada(s) (meta: ${criteria.minInterviewQuestions}+).`,
  });

  // 2. Exame físico 3D e achados (25 pts)
  const hasExpectedFinding = input.findings.some((finding) =>
    criteria.expectedFindingRegions.includes(finding.bodyRegion),
  );
  let findingPoints = 0;
  let findingStatus: EvaluationScoreItem['status'] = 'missed';

  if (hasExpectedFinding) {
    findingPoints = 25;
    findingStatus = 'full';
    strengths.push(
      'Lesão cutânea identificada e documentada na Ficha de Observação da região acometida.',
    );
  } else if (input.findings.length > 0) {
    findingPoints = 10;
    findingStatus = 'partial';
    omissions.push(
      'Achados registrados, porém sem documentação específica da lesão no membro superior direito.',
    );
  } else {
    omissions.push(
      'Ausência de registro de achados dermatológicos no exame físico 3D.',
    );
  }

  breakdown.push({
    category: 'Exame Físico',
    label: 'Inspeção 3D e registro de achados',
    pointsEarned: findingPoints,
    maxPoints: 25,
    status: findingStatus,
    details: `${input.findings.length} achado(s) salvo(s) no prontuário.`,
  });

  // 3. Medicação segura e intervenções (20 pts)
  const administeredCodes = new Set(
    input.events
      .filter((event) => event.type === 'MEDICATION_ADMINISTERED')
      .map((event) => extractPayloadCode(event.payload))
      .filter((code): code is string => code !== null),
  );
  const performedCodes = new Set(
    input.events
      .filter((event) => event.type === 'INTERVENTION_PERFORMED')
      .map((event) => extractPayloadCode(event.payload))
      .filter((code): code is string => code !== null),
  );

  const hasRecommendedMed = criteria.recommendedMedicationCodes.some((code) =>
    administeredCodes.has(code.toUpperCase()),
  );
  const hasRecommendedIntervention =
    criteria.recommendedInterventionCodes.some((code) =>
      performedCodes.has(code.toUpperCase()),
    );

  let carePoints = 0;
  let careStatus: EvaluationScoreItem['status'] = 'missed';

  if (hasRecommendedMed && hasRecommendedIntervention) {
    carePoints = 20;
    careStatus = 'full';
    strengths.push(
      'Conduta terapêutica e procedimento seguros aplicados respeitando alergias do paciente.',
    );
  } else if (hasRecommendedMed || hasRecommendedIntervention) {
    carePoints = 12;
    careStatus = 'partial';
    if (!hasRecommendedMed) {
      omissions.push(
        'Nenhuma medicação segura de suporte sintomático foi administrada.',
      );
    }
    if (!hasRecommendedIntervention) {
      omissions.push(
        'Nenhum procedimento/cuidado local seguro foi realizado na sessão.',
      );
    }
  } else {
    omissions.push(
      'Nenhuma medicação ou intervenção segura de cuidado foi executada.',
    );
  }

  breakdown.push({
    category: 'Conduta Clínica',
    label: 'Medicações e procedimentos seguros',
    pointsEarned: carePoints,
    maxPoints: 20,
    status: careStatus,
    details: `${administeredCodes.size} medicação(ões) e ${performedCodes.size} intervenção(ões) registrada(s).`,
  });

  // 4. Raciocínio Diagnóstico (20 pts)
  let diagnosisPoints = 0;
  let diagnosisStatus: EvaluationScoreItem['status'] = 'missed';

  if (input.primaryDiagnosis && input.primaryDiagnosis.trim().length > 0) {
    const normalizedDiag = normalizeText(input.primaryDiagnosis);
    const matchesKeyword = criteria.expectedDiagnosisKeywords.some((keyword) =>
      normalizedDiag.includes(normalizeText(keyword)),
    );
    const hasJustification =
      Boolean(input.justification) &&
      (input.justification?.trim().length ?? 0) >= 10;

    if (matchesKeyword && hasJustification) {
      diagnosisPoints = 20;
      diagnosisStatus = 'full';
      strengths.push(
        `Hipótese diagnóstica coerente com o quadro dermatológico ("${input.primaryDiagnosis}").`,
      );
    } else {
      diagnosisPoints = 10;
      diagnosisStatus = 'partial';
      omissions.push(
        'Hipótese diagnóstica registrada com baixa correlação dermatológica ou justificativa curta.',
      );
    }
  } else {
    omissions.push('Hipótese diagnóstica principal não foi registrada.');
  }

  breakdown.push({
    category: 'Diagnóstico',
    label: 'Hipótese principal, diferenciais e justificativa',
    pointsEarned: diagnosisPoints,
    maxPoints: 20,
    status: diagnosisStatus,
    details: input.primaryDiagnosis
      ? `Principal: ${input.primaryDiagnosis} (${input.differentialDiagnoses.length} diferencial(is)).`
      : 'Não registrado.',
  });

  // 5. Encerramento e uso racional de exames (15 pts)
  let closurePoints = 0;
  let closureStatus: EvaluationScoreItem['status'] = 'missed';

  for (const exam of input.requestedExaminations) {
    if (
      criteria.unnecessaryExamCodes.some(
        (code) => code.toUpperCase() === exam.code.toUpperCase(),
      )
    ) {
      unnecessaryExams.push(
        `${exam.name} (${exam.code}) — não indicado para lesão cutânea localizada sem sinais sistêmicos.`,
      );
    }
  }

  if (input.dischargeDecision) {
    const isExpectedDecision = criteria.expectedDischargeDecisions.includes(
      input.dischargeDecision,
    );
    const rawDecisionPoints = isExpectedDecision ? 15 : 6;
    const examPenalty = unnecessaryExams.length * 3;
    closurePoints = Math.max(0, rawDecisionPoints - examPenalty);

    if (isExpectedDecision && unnecessaryExams.length === 0) {
      closureStatus = 'full';
      strengths.push(
        `Decisão de encerramento adequada (${input.dischargeDecision}) com uso racional de exames.`,
      );
    } else {
      closureStatus = closurePoints > 0 ? 'partial' : 'missed';
      if (!isExpectedDecision) {
        omissions.push(
          `Decisão de encerramento (${input.dischargeDecision}) pouco compatível com caso ambulatorial estável.`,
        );
      }
    }
  } else {
    omissions.push('Decisão final de encerramento não foi registrada.');
  }

  breakdown.push({
    category: 'Encerramento',
    label: 'Decisão final e uso racional de exames',
    pointsEarned: closurePoints,
    maxPoints: 15,
    status: closureStatus,
    details: input.dischargeDecision
      ? `Decisão: ${input.dischargeDecision} • Exames desnecessários: ${unnecessaryExams.length}.`
      : 'Encerramento pendente.',
  });

  const maxScore = breakdown.reduce((acc, item) => acc + item.maxPoints, 0);
  const totalScore = breakdown.reduce((acc, item) => acc + item.pointsEarned, 0);
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

  return {
    totalScore,
    maxScore,
    percentage,
    breakdown,
    strengths,
    omissions,
    unnecessaryExams,
    learningPoints: criteria.learningPoints,
  };
}

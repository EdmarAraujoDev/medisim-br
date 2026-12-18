import { BODY_REGIONS } from '@medisim/shared-types';
import { z } from 'zod';

export const bodyRegionSchema = z.enum(BODY_REGIONS, {
  errorMap: () => ({ message: 'Região anatômica inválida.' }),
});

export const clinicalStatusSchema = z.enum([
  'stable',
  'warning',
  'critical',
  'cardiac_arrest',
  'deceased',
]);

export const vitalSignsSchema = z.object({
  bloodPressureSystolic: z.number().int().min(0).max(300),
  bloodPressureDiastolic: z.number().int().min(0).max(200),
  heartRate: z.number().int().min(0).max(260),
  respiratoryRate: z.number().int().min(0).max(80),
  temperatureCelsius: z.number().min(30).max(45),
  oxygenSaturation: z.number().int().min(0).max(100),
  painScale: z.number().int().min(0).max(10),
  recordedAt: z.string().datetime({ message: 'Data/hora dos sinais vitais inválida.' }),
});

export const lesionMarkerSchema = z.object({
  id: z.string().min(1),
  bodyRegion: bodyRegionSchema,
  label: z.string().trim().min(1),
  positionOffset: z.tuple([z.number(), z.number(), z.number()]),
  radius: z.number().positive(),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor hexadecimal inválida.'),
  description: z.string().trim().min(1),
});

export const reportedSymptomSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(2).max(160),
  bodyRegion: bodyRegionSchema.nullable().optional().default(null),
  onset: z.string().trim().max(120).nullable().optional().default(null),
  intensity: z.string().trim().max(120).nullable().optional().default(null),
  status: z.literal('reported'),
  reportedAt: z.string().datetime(),
});

export const patientStateSchema = z.object({
  vitalSigns: vitalSignsSchema,
  consciousnessLevel: z.string().trim().min(1),
  generalAppearance: z.string().trim().min(1),
  clinicalStatus: z.string().trim().min(1).optional(),
  statusStage: clinicalStatusSchema.optional(),
  causeOfDeath: z.string().trim().min(1).nullable().optional(),
  pendingCauseOfDeath: z.string().trim().min(1).nullable().optional(),
  rescueWindowActionsLeft: z.number().int().min(0).max(10).nullable().optional(),
  irrelevantActionsCount: z.number().int().min(0).max(100).optional(),
  evolutionNotes: z.array(z.string().trim().min(1)),
  activeLesions: z.array(lesionMarkerSchema),
  reportedSymptoms: z.array(reportedSymptomSchema).optional(),
});

export const createSessionSchema = z.object({
  scenarioId: z.string().uuid('Identificador do cenário inválido.'),
});

export const sessionIdParamSchema = z.object({
  id: z.string().uuid('Identificador da sessão inválido.'),
});

const requiredTextField = (fieldLabel: string, min = 2, max = 200) =>
  z
    .string({ required_error: `O campo "${fieldLabel}" é obrigatório.` })
    .trim()
    .min(min, `O campo "${fieldLabel}" deve ter pelo menos ${min} caracteres.`)
    .max(max, `O campo "${fieldLabel}" deve ter no máximo ${max} caracteres.`);

export const createFindingSchema = z.object({
  bodyRegion: bodyRegionSchema,
  location: requiredTextField('Localização', 3, 200),
  size: requiredTextField('Tamanho', 2, 120),
  color: requiredTextField('Cor', 2, 120),
  shape: requiredTextField('Formato', 2, 120),
  surface: requiredTextField('Superfície', 2, 120),
  observation: requiredTextField('Observação', 5, 1000),
});

export const askQuestionSchema = z.object({
  question: requiredTextField('Pergunta ao paciente', 3, 500),
});

export const patientAgentSymptomSchema = z.object({
  id: z.string().trim().min(1, 'Identificador do sintoma obrigatório.'),
  label: z
    .string()
    .trim()
    .min(2, 'Descrição do sintoma obrigatória.')
    .max(160, 'Descrição do sintoma muito longa.'),
  bodyRegion: bodyRegionSchema.nullable().optional().default(null),
  onset: z.string().trim().max(120).nullable().optional().default(null),
  intensity: z.string().trim().max(120).nullable().optional().default(null),
  status: z.literal('reported', {
    errorMap: () => ({ message: 'Status do sintoma deve ser "reported".' }),
  }),
});

export const patientAgentResponseSchema = z.object({
  answer: z
    .string({ required_error: 'A resposta do paciente é obrigatória.' })
    .trim()
    .min(2, 'A resposta do paciente é muito curta.')
    .max(1500, 'A resposta do paciente excedeu o limite permitido.'),
  reportedSymptoms: z.array(patientAgentSymptomSchema).max(10),
});

export const labResultRowSchema = z.object({
  parameter: z.string().trim().min(1),
  value: z.string().trim().min(1),
  unit: z.string().trim(),
  referenceRange: z.string().trim().min(1),
  flag: z.enum(['NORMAL', 'HIGH', 'LOW']),
});

export const examinationTemplateSchema = z.object({
  structuredData: z.array(labResultRowSchema).nullable(),
  imageUrl: z.string().trim().min(1).nullable(),
  imageAlt: z.string().trim().min(1).nullable(),
  reportText: z.string().trim().min(5),
});

export const requestExaminationSchema = z.object({
  examinationCode: z
    .string({ required_error: 'O código do exame é obrigatório.' })
    .trim()
    .min(2, 'O código do exame é inválido.')
    .max(60, 'O código do exame excedeu o tamanho máximo.'),
});

export const allowedInterventionRuleSchema = z.object({
  code: z.string().trim().min(2).max(60),
  label: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(300),
  heartRateDelta: z.number().int().optional(),
  systolicDelta: z.number().int().optional(),
  diastolicDelta: z.number().int().optional(),
  respiratoryRateDelta: z.number().int().optional(),
  temperatureDelta: z.number().optional(),
  oxygenDelta: z.number().int().optional(),
  painDelta: z.number().int().optional(),
  nextClinicalStatus: z.string().trim().min(2).max(80).optional(),
});

export const scenarioRulesSchema = z.object({
  allowTimeProgression: z.boolean(),
  maxTimeStepMinutes: z.number().int().positive().max(480),
  allowedInterventions: z.array(allowedInterventionRuleSchema),
  forbiddenInterventions: z.array(z.string().trim().min(1)),
  timeDriftPer15Min: z.object({
    heartRateDelta: z.number().int(),
    systolicDelta: z.number().int(),
    diastolicDelta: z.number().int(),
    temperatureDelta: z.number(),
    oxygenDelta: z.number().int(),
    painDelta: z.number().int(),
  }),
});

export const simulationStepSchema = z.object({
  event: z.discriminatedUnion('type', [
    z.object({
      type: z.literal('time_elapsed'),
      minutes: z
        .number({ required_error: 'Informe os minutos decorridos.' })
        .int('Os minutos devem ser um número inteiro.')
        .min(1, 'O avanço mínimo de tempo é de 1 minuto.')
        .max(240, 'O avanço máximo por etapa é de 240 minutos.'),
    }),
    z.object({
      type: z.literal('intervention'),
      interventionCode: z
        .string({ required_error: 'Informe o código da intervenção.' })
        .trim()
        .min(2, 'Código de intervenção inválido.')
        .max(60),
    }),
  ]),
});

export const administerMedicationSchema = z.object({
  medicationCode: z
    .string({ required_error: 'O código da medicação é obrigatório.' })
    .trim()
    .min(2, 'Código de medicação inválido.')
    .max(60),
  selectedRoute: z
    .string()
    .trim()
    .min(2, 'Via de administração inválida.')
    .max(40)
    .optional(),
});

export const equipmentIdParamSchema = z
  .string({ required_error: 'Identificador do equipamento obrigatório.' })
  .trim()
  .min(1, 'Identificador do equipamento inválido.')
  .max(80);

export const useEquipmentSchema = z
  .object({
    action: z.enum(['toggle', 'activate', 'deactivate']).optional(),
  })
  .optional()
  .default({});

export const performInterventionSchema = z.object({
  interventionCode: z
    .string({ required_error: 'O código da intervenção é obrigatório.' })
    .trim()
    .min(2, 'Código de intervenção inválido.')
    .max(60),
});

export const dischargeDecisionSchema = z.enum(
  ['OBSERVAR', 'INTERNAR', 'TRANSFERIR', 'ENCAMINHAR', 'ALTA'],
  {
    errorMap: () => ({
      message:
        'Decisão de encerramento inválida (use Observar, Internar, Transferir, Encaminhar ou Alta).',
    }),
  },
);

export const diagnosisSchema = z.object({
  primaryDiagnosis: requiredTextField('Hipótese diagnóstica principal', 3, 200),
  differentialDiagnoses: z
    .array(z.string().trim().min(2).max(160))
    .max(6)
    .default([]),
  justification: requiredTextField('Justificativa clínica', 10, 1200),
});

export const dischargeSchema = z.object({
  decision: dischargeDecisionSchema,
  dischargeNotes: requiredTextField('Conduta e orientações finais', 5, 1000),
});

export const criticalEarlyActionsSchema = z.object({
  withinEvents: z.number().int().min(1).max(30),
  anyOf: z
    .array(
      z.object({
        type: z.enum(['EXAMINATION_REQUESTED', 'EQUIPMENT_USED']),
        code: z.string().trim().min(1),
      }),
    )
    .min(1),
  penaltyPoints: z.number().int().min(1).max(50),
  message: z.string().trim().min(5),
});

export const evaluationCriteriaSchema = z.object({
  expectedFindingRegions: z.array(bodyRegionSchema),
  minInterviewQuestions: z.number().int().min(1).max(10),
  keyQuestions: z.array(z.string().trim().min(1)).optional(),
  essentialExamCodes: z.array(z.string().trim().min(1)).optional(),
  recommendedMedicationCodes: z.array(z.string().trim().min(1)),
  recommendedInterventionCodes: z.array(z.string().trim().min(1)),
  unnecessaryExamCodes: z.array(z.string().trim().min(1)),
  expectedDiagnosisKeywords: z.array(z.string().trim().min(1)),
  expectedDischargeDecisions: z.array(dischargeDecisionSchema),
  criticalEarlyActions: criticalEarlyActionsSchema.optional(),
  learningPoints: z.array(z.string().trim().min(1)),
});

export const scenarioDifficultySchema = z.enum([
  'BASICO',
  'INTERMEDIARIO',
  'AVANCADO',
]);

export const triageLevelSchema = z.enum([
  'AZUL',
  'VERDE',
  'AMARELO',
  'LARANJA',
  'VERMELHO',
]);

export const sceneConfigSchema = z.object({
  initialPose: z.enum(['supine', 'elevated']),
  initialAccessories: z.object({
    oxygenMask: z.boolean(),
    ivAccess: z.boolean(),
  }),
  hotspots: z.array(
    z.object({
      region: bodyRegionSchema,
      label: z.string().trim().min(2),
      position3D: z.tuple([z.number(), z.number(), z.number()]),
      description: z.string().trim().min(5),
    }),
  ),
  accessoryTriggers: z.array(
    z.object({
      accessory: z.enum(['oxygenMask', 'ivAccess']),
      codes: z.array(z.string().trim().min(1)),
    }),
  ),
  suggestedQuestions: z.array(z.string().trim().min(3)).min(2),
  dialogue: z.array(
    z.object({
      pattern: z.string().min(2),
      answer: z.string().trim().min(5),
      symptoms: z
        .array(
          z.object({
            id: z.string().trim().min(1),
            label: z.string().trim().min(2),
            bodyRegion: bodyRegionSchema.nullable(),
            onset: z.string().nullable(),
            intensity: z.string().nullable(),
          }),
        )
        .optional(),
    }),
  ),
});

const passwordSchema = z
  .string({ required_error: 'A senha é obrigatória.' })
  .min(6, 'A senha deve ter pelo menos 6 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.')
  .refine((value) => /[A-Za-z]/.test(value), {
    message: 'A senha deve conter ao menos uma letra.',
  })
  .refine((value) => /\d/.test(value), {
    message: 'A senha deve conter ao menos um número.',
  });

export const userRoleSchema = z.enum(['STUDENT', 'INSTRUCTOR'], {
  errorMap: () => ({ message: 'Perfil inválido (use Estudante ou Instrutor).' }),
});

export const registerSchema = z.object({
  name: requiredTextField('Nome', 3, 120),
  email: z
    .string({ required_error: 'O e-mail é obrigatório.' })
    .trim()
    .toLowerCase()
    .email('Informe um e-mail válido.')
    .max(160),
  password: passwordSchema,
  role: userRoleSchema,
  institution: z.string().trim().max(160).optional(),
  courseOrSpecialty: requiredTextField('Curso ou especialidade', 2, 120),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'O e-mail é obrigatório.' })
    .trim()
    .toLowerCase()
    .email('Informe um e-mail válido.'),
  password: z
    .string({ required_error: 'A senha é obrigatória.' })
    .min(1, 'A senha é obrigatória.'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z
    .string({ required_error: 'Refresh token obrigatório.' })
    .min(10, 'Refresh token inválido.'),
});

export const updateProfileSchema = z
  .object({
    name: requiredTextField('Nome', 3, 120).optional(),
    institution: z.string().trim().max(160).nullable().optional(),
    courseOrSpecialty: requiredTextField('Curso ou especialidade', 2, 120).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type SessionIdParam = z.infer<typeof sessionIdParamSchema>;
export type CreateFindingInput = z.infer<typeof createFindingSchema>;
export type PatientStateInput = z.infer<typeof patientStateSchema>;
export type AskQuestionInput = z.infer<typeof askQuestionSchema>;
export type PatientAgentResponse = z.infer<typeof patientAgentResponseSchema>;
export type RequestExaminationInput = z.infer<typeof requestExaminationSchema>;
export type SimulationStepInput = z.infer<typeof simulationStepSchema>;
export type AdministerMedicationInput = z.infer<
  typeof administerMedicationSchema
>;
export type UseEquipmentInput = z.infer<typeof useEquipmentSchema>;
export type PerformInterventionInput = z.infer<
  typeof performInterventionSchema
>;
export type DiagnosisInput = z.infer<typeof diagnosisSchema>;
export type DischargeInput = z.infer<typeof dischargeSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

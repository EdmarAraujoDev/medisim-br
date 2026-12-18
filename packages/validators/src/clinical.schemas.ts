import { BODY_REGIONS } from '@medisim/shared-types';
import { z } from 'zod';

export const bodyRegionSchema = z.enum(BODY_REGIONS, {
  errorMap: () => ({ message: 'Região anatômica inválida.' }),
});

export const vitalSignsSchema = z.object({
  bloodPressureSystolic: z.number().int().min(40).max(300),
  bloodPressureDiastolic: z.number().int().min(20).max(200),
  heartRate: z.number().int().min(20).max(260),
  respiratoryRate: z.number().int().min(4).max(80),
  temperatureCelsius: z.number().min(30).max(45),
  oxygenSaturation: z.number().int().min(50).max(100),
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

export const patientStateSchema = z.object({
  vitalSigns: vitalSignsSchema,
  consciousnessLevel: z.string().trim().min(1),
  generalAppearance: z.string().trim().min(1),
  evolutionNotes: z.array(z.string().trim().min(1)),
  activeLesions: z.array(lesionMarkerSchema),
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

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type SessionIdParam = z.infer<typeof sessionIdParamSchema>;
export type CreateFindingInput = z.infer<typeof createFindingSchema>;
export type PatientStateInput = z.infer<typeof patientStateSchema>;

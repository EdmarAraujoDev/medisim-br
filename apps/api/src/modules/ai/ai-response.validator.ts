import { BadGatewayException } from '@nestjs/common';
import {
  type PatientAgentResponse,
  patientAgentResponseSchema,
} from '@medisim/validators';

const DIAGNOSIS_LEAK_PATTERNS: RegExp[] = [
  /\bmeu diagn[oó]stico\s+[eé]\b/i,
  /\bo diagn[oó]stico\s+[eé]\b/i,
  /\bdiagn[oó]stico\s+de\b/i,
  /\btenho\s+(psor[ií]ase|carcinoma|melanoma|dermatite\s+seborreica|ceratose\s+act[ií]nica|eczema|l[uú]pus|micose|tinea)\b/i,
];

export function containsDiagnosticLeakage(answer: string): boolean {
  return DIAGNOSIS_LEAK_PATTERNS.some((pattern) => pattern.test(answer));
}

export function parseAndValidatePatientAgentResponse(
  rawText: string,
): PatientAgentResponse {
  let decoded: unknown;

  try {
    decoded = JSON.parse(rawText);
  } catch {
    throw new BadGatewayException(
      'Resposta da IA fora do formato JSON esperado.',
    );
  }

  const parsed = patientAgentResponseSchema.safeParse(decoded);
  if (!parsed.success) {
    throw new BadGatewayException({
      message: 'Resposta da IA não atende ao contrato clínico esperado.',
      errors: parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'response',
        message: issue.message,
      })),
    });
  }

  if (containsDiagnosticLeakage(parsed.data.answer)) {
    throw new BadGatewayException(
      'Resposta da IA rejeitada por violar a regra de não revelar diagnóstico.',
    );
  }

  return parsed.data;
}

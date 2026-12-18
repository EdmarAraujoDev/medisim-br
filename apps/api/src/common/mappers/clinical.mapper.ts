import type {
  Finding as PrismaFinding,
  Patient as PrismaPatient,
  PatientRecord as PrismaPatientRecord,
  Prisma,
  Scenario as PrismaScenario,
  Session as PrismaSession,
  SessionEvent as PrismaSessionEvent,
} from '@prisma/client';
import type {
  Finding,
  PatientRecord,
  PatientState,
  PatientWithRecord,
  Scenario,
  ScenarioDifficulty,
  ScenarioWithPatient,
  SceneConfig,
  SessionDetail,
  SessionEvent,
  TriageLevel,
} from '@medisim/shared-types';
import { patientStateSchema, sceneConfigSchema } from '@medisim/validators';

export type PatientWithPrismaRecord = Omit<PrismaPatient, 'weightKg'> & {
  weightKg?: number;
  record: PrismaPatientRecord | null;
};

export type ScenarioWithOptionalMetadata = Omit<
  PrismaScenario,
  'difficulty' | 'triageLevel' | 'estimatedMinutes' | 'sceneConfig'
> & {
  difficulty?: ScenarioDifficulty;
  triageLevel?: TriageLevel;
  estimatedMinutes?: number;
  sceneConfig?: Prisma.JsonValue | null;
};

export type ScenarioWithPrismaPatient = ScenarioWithOptionalMetadata & {
  patient: PatientWithPrismaRecord;
};

export type SessionWithPrismaRelations = Omit<PrismaSession, 'userId'> & {
  userId?: string | null;
  patient: PatientWithPrismaRecord;
  scenario: ScenarioWithOptionalMetadata;
  findings: PrismaFinding[];
  events: PrismaSessionEvent[];
};

function toPatientState(value: Prisma.JsonValue): PatientState {
  return patientStateSchema.parse(value);
}

function toRecordPayload(
  value: Prisma.JsonValue | null,
): Record<string, unknown> | null {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

export function mapPatientRecord(record: PrismaPatientRecord): PatientRecord {
  return {
    id: record.id,
    patientId: record.patientId,
    chiefComplaint: record.chiefComplaint,
    clinicalHistory: record.clinicalHistory,
    allergies: record.allergies,
    medications: record.medications,
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function mapPatientWithRecord(
  patient: PatientWithPrismaRecord,
): PatientWithRecord {
  return {
    id: patient.id,
    name: patient.name,
    age: patient.age,
    sex: patient.sex,
    weightKg: patient.weightKg,
    medicalRecordCode: patient.medicalRecordCode,
    isFictional: patient.isFictional,
    createdAt: patient.createdAt.toISOString(),
    updatedAt: patient.updatedAt.toISOString(),
    record: patient.record ? mapPatientRecord(patient.record) : null,
  };
}

export function mapScenario(scenario: ScenarioWithOptionalMetadata): Scenario {
  let parsedSceneConfig: SceneConfig | null = null;
  if (scenario.sceneConfig) {
    const result = sceneConfigSchema.safeParse(scenario.sceneConfig);
    if (result.success) {
      parsedSceneConfig = result.data;
    }
  }

  return {
    id: scenario.id,
    patientId: scenario.patientId,
    slug: scenario.slug,
    title: scenario.title,
    description: scenario.description,
    specialty: scenario.specialty,
    difficulty: scenario.difficulty ?? 'BASICO',
    triageLevel: scenario.triageLevel ?? 'VERDE',
    estimatedMinutes: scenario.estimatedMinutes ?? 10,
    sceneConfig: parsedSceneConfig,
    initialState: toPatientState(scenario.initialState),
    createdAt: scenario.createdAt.toISOString(),
    updatedAt: scenario.updatedAt.toISOString(),
  };
}

export function mapScenarioWithPatient(
  scenario: ScenarioWithPrismaPatient,
): ScenarioWithPatient {
  return {
    ...mapScenario(scenario),
    patient: mapPatientWithRecord(scenario.patient),
  };
}

export function mapFinding(finding: PrismaFinding): Finding {
  return {
    id: finding.id,
    sessionId: finding.sessionId,
    bodyRegion: finding.bodyRegion,
    location: finding.location,
    size: finding.size,
    color: finding.color,
    shape: finding.shape,
    surface: finding.surface,
    observation: finding.observation,
    createdAt: finding.createdAt.toISOString(),
    updatedAt: finding.updatedAt.toISOString(),
  };
}

export function mapSessionEvent(event: PrismaSessionEvent): SessionEvent {
  return {
    id: event.id,
    sessionId: event.sessionId,
    type: event.type,
    description: event.description,
    payload: toRecordPayload(event.payload),
    createdAt: event.createdAt.toISOString(),
  };
}

export function mapSessionDetail(
  session: SessionWithPrismaRelations,
): SessionDetail {
  return {
    id: session.id,
    patientId: session.patientId,
    scenarioId: session.scenarioId,
    status: session.status,
    currentState: toPatientState(session.currentState),
    startedAt: session.startedAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
    endedAt: session.endedAt ? session.endedAt.toISOString() : null,
    patient: mapPatientWithRecord(session.patient),
    scenario: mapScenario(session.scenario),
    findings: session.findings.map(mapFinding),
    events: session.events.map(mapSessionEvent),
  };
}

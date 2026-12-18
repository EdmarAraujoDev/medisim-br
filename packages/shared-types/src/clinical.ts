import type { BodyRegion } from './body-region';

export type PatientSex = 'MASCULINO' | 'FEMININO' | 'OUTRO';

export type SessionStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

export type SessionEventType =
  | 'SESSION_STARTED'
  | 'REGION_EXAMINED'
  | 'FINDING_RECORDED'
  | 'EVOLUTION_UPDATED'
  | 'PATIENT_QUESTION_ASKED'
  | 'EXAMINATION_REQUESTED'
  | 'SIMULATION_STEP'
  | 'MEDICATION_ADMINISTERED'
  | 'INTERVENTION_PERFORMED'
  | 'EQUIPMENT_USED'
  | 'DIAGNOSIS_RECORDED'
  | 'SESSION_DISCHARGED';

export type EquipmentStatus = 'idle' | 'in_use' | 'unavailable';

export type DischargeDecision =
  | 'OBSERVAR'
  | 'INTERNAR'
  | 'TRANSFERIR'
  | 'ENCAMINHAR'
  | 'ALTA';

export type ExaminationCategory = 'LABORATORY' | 'IMAGING' | 'CARDIOLOGY';

export type ExaminationRequestStatus = 'PROCESSING' | 'COMPLETED';

export type ExaminationParameterFlag = 'NORMAL' | 'HIGH' | 'LOW';

export interface Patient {
  id: string;
  name: string;
  age: number;
  sex: PatientSex;
  weightKg?: number;
  medicalRecordCode: string;
  isFictional: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PatientRecord {
  id: string;
  patientId: string;
  chiefComplaint: string;
  clinicalHistory: string;
  allergies: string[];
  medications: string[];
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VitalSigns {
  bloodPressureSystolic: number;
  bloodPressureDiastolic: number;
  heartRate: number;
  respiratoryRate: number;
  temperatureCelsius: number;
  oxygenSaturation: number;
  painScale: number;
  recordedAt: string;
}

export interface LesionMarker {
  id: string;
  bodyRegion: BodyRegion;
  label: string;
  positionOffset: [number, number, number];
  radius: number;
  colorHex: string;
  description: string;
}

export interface ReportedSymptom {
  id: string;
  label: string;
  bodyRegion: BodyRegion | null;
  onset: string | null;
  intensity: string | null;
  status: 'reported';
  reportedAt: string;
}

export interface PatientState {
  vitalSigns: VitalSigns;
  consciousnessLevel: string;
  generalAppearance: string;
  clinicalStatus?: string;
  evolutionNotes: string[];
  activeLesions: LesionMarker[];
  reportedSymptoms?: ReportedSymptom[];
}

export interface Scenario {
  id: string;
  patientId: string;
  slug: string;
  title: string;
  description: string;
  specialty: string;
  initialState: PatientState;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  id: string;
  patientId: string;
  scenarioId: string;
  status: SessionStatus;
  currentState: PatientState;
  startedAt: string;
  updatedAt: string;
  endedAt: string | null;
}

export interface SessionEvent {
  id: string;
  sessionId: string;
  type: SessionEventType;
  description: string;
  payload: Record<string, unknown> | null;
  createdAt: string;
}

export interface Finding {
  id: string;
  sessionId: string;
  bodyRegion: BodyRegion;
  location: string;
  size: string;
  color: string;
  shape: string;
  surface: string;
  observation: string;
  createdAt: string;
  updatedAt: string;
}

export interface PatientWithRecord extends Patient {
  record: PatientRecord | null;
}

export interface ScenarioWithPatient extends Scenario {
  patient: PatientWithRecord;
}

export interface SessionDetail extends Session {
  patient: PatientWithRecord;
  scenario: Scenario;
  findings: Finding[];
  events: SessionEvent[];
}

export interface CreateSessionPayload {
  scenarioId: string;
}

export interface CreateFindingPayload {
  bodyRegion: BodyRegion;
  location: string;
  size: string;
  color: string;
  shape: string;
  surface: string;
  observation: string;
}

export interface AskQuestionPayload {
  question: string;
}

export interface AskQuestionResponse {
  event: SessionEvent;
  answer: string;
  reportedSymptoms: ReportedSymptom[];
  allReportedSymptoms: ReportedSymptom[];
}

export interface LabResultRow {
  parameter: string;
  value: string;
  unit: string;
  referenceRange: string;
  flag: ExaminationParameterFlag;
}

export interface ExaminationTemplatePayload {
  structuredData: LabResultRow[] | null;
  imageUrl: string | null;
  imageAlt: string | null;
  reportText: string;
}

export interface ExaminationCatalogItem {
  id: string;
  code: string;
  name: string;
  category: ExaminationCategory;
  description: string;
  processingDelayMs: number;
  alreadyRequested?: boolean;
}

export interface ExaminationResultDto {
  id: string;
  sessionId: string;
  examinationId: string;
  code: string;
  name: string;
  category: ExaminationCategory;
  status: ExaminationRequestStatus;
  availableAt: string;
  requestedAt: string;
  completedAt: string | null;
  structuredData: LabResultRow[] | null;
  imageUrl: string | null;
  imageAlt: string | null;
  reportText: string | null;
}

export interface RequestExaminationPayload {
  examinationCode: string;
}

export type ClinicalSimulationEventType =
  | 'question'
  | 'finding'
  | 'examination'
  | 'time_elapsed'
  | 'intervention';

export type ClinicalSimulationEvent =
  | {
      type: 'question';
      question: string;
      discoveredSymptomsCount: number;
    }
  | {
      type: 'finding';
      bodyRegion: BodyRegion;
      location: string;
    }
  | {
      type: 'examination';
      code: string;
      name: string;
    }
  | {
      type: 'time_elapsed';
      minutes: number;
    }
  | {
      type: 'intervention';
      interventionCode: string;
      label?: string;
    };

export interface AllowedInterventionRule {
  code: string;
  label: string;
  description: string;
  heartRateDelta?: number;
  systolicDelta?: number;
  diastolicDelta?: number;
  respiratoryRateDelta?: number;
  temperatureDelta?: number;
  oxygenDelta?: number;
  painDelta?: number;
  nextClinicalStatus?: string;
}

export interface ScenarioRules {
  allowTimeProgression: boolean;
  maxTimeStepMinutes: number;
  allowedInterventions: AllowedInterventionRule[];
  forbiddenInterventions: string[];
  timeDriftPer15Min: {
    heartRateDelta: number;
    systolicDelta: number;
    diastolicDelta: number;
    temperatureDelta: number;
    oxygenDelta: number;
    painDelta: number;
  };
}

export interface SimulationStepPayload {
  event:
    | { type: 'time_elapsed'; minutes: number }
    | { type: 'intervention'; interventionCode: string };
}

export interface SimulationStepResponse {
  currentState: PatientState;
  event: SessionEvent;
  appliedSummary: string;
}

export interface MedicationSimulatedEffects {
  summary: string;
  heartRateDelta?: number;
  systolicDelta?: number;
  diastolicDelta?: number;
  painDelta?: number;
  nextClinicalStatus?: string;
}

export interface MedicationCatalogItem {
  id: string;
  code: string;
  name: string;
  presentation?: string;
  dosage: string;
  route: string;
  description: string;
  allergenKeywords: string[];
  isSafeInScenario: boolean;
  isAvailable?: boolean;
  simulatedEffects?: MedicationSimulatedEffects | null;
  matchedAllergy?: string | null;
  alreadyAdministered?: boolean;
}

export interface AdministerMedicationPayload {
  medicationCode: string;
  selectedRoute?: string;
}

export interface EquipmentItemDto {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  isAvailable: boolean;
  status: EquipmentStatus;
  lastUsedAt: string | null;
}

export interface UseEquipmentPayload {
  action?: 'toggle' | 'activate' | 'deactivate';
}

export interface UseEquipmentResponse {
  equipment: EquipmentItemDto;
  event: SessionEvent;
  readingSummary: string;
}

export interface AdministerMedicationResponse {
  medication: MedicationCatalogItem;
  currentState: PatientState;
  event: SessionEvent;
}

export interface InterventionCatalogItem {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  allergenKeywords: string[];
  isAllowedInScenario: boolean;
  alreadyPerformed?: boolean;
}

export interface PerformInterventionPayload {
  interventionCode: string;
}

export interface PerformInterventionResponse {
  intervention: InterventionCatalogItem;
  currentState: PatientState;
  event: SessionEvent;
}

export interface DiagnosisPayload {
  primaryDiagnosis: string;
  differentialDiagnoses: string[];
  justification: string;
}

export interface DischargePayload {
  decision: DischargeDecision;
  dischargeNotes: string;
}

export interface EvaluationCriteria {
  expectedFindingRegions: BodyRegion[];
  minInterviewQuestions: number;
  recommendedMedicationCodes: string[];
  recommendedInterventionCodes: string[];
  unnecessaryExamCodes: string[];
  expectedDiagnosisKeywords: string[];
  expectedDischargeDecisions: DischargeDecision[];
  learningPoints: string[];
}

export interface EvaluationScoreItem {
  category: string;
  label: string;
  pointsEarned: number;
  maxPoints: number;
  status: 'full' | 'partial' | 'missed';
  details: string;
}

export interface EvaluationReportDto {
  id: string;
  sessionId: string;
  primaryDiagnosis: string | null;
  differentialDiagnoses: string[];
  justification: string | null;
  dischargeDecision: DischargeDecision | null;
  dischargeNotes: string | null;
  totalScore: number;
  maxScore: number;
  percentage: number;
  breakdown: EvaluationScoreItem[];
  strengths: string[];
  omissions: string[];
  unnecessaryExams: string[];
  learningPoints: string[];
  evaluatedAt: string;
}

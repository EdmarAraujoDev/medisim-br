import type {
  BodyRegion,
  DialogueEntry,
  PatientSex,
} from '@medisim/shared-types';

export interface AllowedPatientContext {
  patientName: string;
  age: number;
  sex: PatientSex;
  chiefComplaint: string;
  revealedClinicalHistory: string;
  allergies: string[];
  medications: string[];
  visibleLesions: Array<{
    bodyRegion: BodyRegion;
    label: string;
    description: string;
  }>;
  revealedSymptoms: Array<{
    id: string;
    label: string;
    status: 'reported';
  }>;
  previousTurns: Array<{
    question: string;
    answer: string;
  }>;
  dialogue?: DialogueEntry[];
}

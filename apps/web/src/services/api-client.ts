import type {
  AskQuestionPayload,
  AskQuestionResponse,
  CreateFindingPayload,
  CreateSessionPayload,
  ExaminationCatalogItem,
  ExaminationResultDto,
  Finding,
  PatientWithRecord,
  RequestExaminationPayload,
  ScenarioRules,
  ScenarioWithPatient,
  SessionDetail,
  SimulationStepPayload,
  SimulationStepResponse,
} from '@medisim/shared-types';

const DEFAULT_API_URL = 'http://localhost:3000';

export const API_BASE_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? DEFAULT_API_URL
).replace(/\/$/, '');

export interface ApiFieldError {
  field: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors?: ApiFieldError[],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Erro na comunicação com a API (HTTP ${response.status}).`;
    let errors: ApiFieldError[] | undefined;

    try {
      const payload = (await response.json()) as {
        message?: string | string[];
        errors?: ApiFieldError[];
      };
      if (typeof payload.message === 'string') {
        message = payload.message;
      } else if (Array.isArray(payload.message) && payload.message[0]) {
        message = payload.message[0];
      }
      errors = payload.errors;
    } catch {
      // Mantém mensagem padrão quando o corpo não é JSON.
    }

    throw new ApiError(message, response.status, errors);
  }

  return (await response.json()) as T;
}

export function fetchPatients(): Promise<PatientWithRecord[]> {
  return apiFetch<PatientWithRecord[]>('/patients');
}

export function fetchScenarios(): Promise<ScenarioWithPatient[]> {
  return apiFetch<ScenarioWithPatient[]>('/scenarios');
}

export function createSession(
  payload: CreateSessionPayload,
): Promise<SessionDetail> {
  return apiFetch<SessionDetail>('/sessions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchSession(sessionId: string): Promise<SessionDetail> {
  return apiFetch<SessionDetail>(`/sessions/${encodeURIComponent(sessionId)}`);
}

export function createFinding(
  sessionId: string,
  payload: CreateFindingPayload,
): Promise<Finding> {
  return apiFetch<Finding>(
    `/sessions/${encodeURIComponent(sessionId)}/findings`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function askPatientQuestion(
  sessionId: string,
  payload: AskQuestionPayload,
): Promise<AskQuestionResponse> {
  return apiFetch<AskQuestionResponse>(
    `/sessions/${encodeURIComponent(sessionId)}/questions`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function fetchExaminationCatalog(
  sessionId: string,
): Promise<ExaminationCatalogItem[]> {
  return apiFetch<ExaminationCatalogItem[]>(
    `/sessions/${encodeURIComponent(sessionId)}/examinations/catalog`,
  );
}

export function fetchRequestedExaminations(
  sessionId: string,
): Promise<ExaminationResultDto[]> {
  return apiFetch<ExaminationResultDto[]>(
    `/sessions/${encodeURIComponent(sessionId)}/examinations`,
  );
}

export function requestExamination(
  sessionId: string,
  payload: RequestExaminationPayload,
): Promise<ExaminationResultDto> {
  return apiFetch<ExaminationResultDto>(
    `/sessions/${encodeURIComponent(sessionId)}/examinations`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function fetchSimulationRules(
  sessionId: string,
): Promise<ScenarioRules> {
  return apiFetch<ScenarioRules>(
    `/sessions/${encodeURIComponent(sessionId)}/simulation/rules`,
  );
}

export function triggerSimulationStep(
  sessionId: string,
  payload: SimulationStepPayload,
): Promise<SimulationStepResponse> {
  return apiFetch<SimulationStepResponse>(
    `/sessions/${encodeURIComponent(sessionId)}/simulation/events`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

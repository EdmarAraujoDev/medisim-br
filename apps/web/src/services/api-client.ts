import type {
  AdministerMedicationPayload,
  AdministerMedicationResponse,
  AskQuestionPayload,
  AskQuestionResponse,
  AuthProfileResponse,
  AuthResponse,
  AuthUser,
  CreateFindingPayload,
  CreateSessionPayload,
  DiagnosisPayload,
  DischargePayload,
  EquipmentItemDto,
  EvaluationReportDto,
  ExaminationCatalogItem,
  ExaminationResultDto,
  Finding,
  InterventionCatalogItem,
  LoginPayload,
  MedicationCatalogItem,
  PatientWithRecord,
  PerformInterventionPayload,
  PerformInterventionResponse,
  RegisterPayload,
  RequestExaminationPayload,
  ScenarioCatalogItem,
  ScenarioRules,
  SessionDetail,
  SimulationStepPayload,
  SimulationStepResponse,
  UpdateProfilePayload,
  UseEquipmentPayload,
  UseEquipmentResponse,
} from '@medisim/shared-types';
import {
  clearStoredAuth,
  getStoredAuth,
  setStoredAuth,
} from './auth-storage';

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

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

async function tryRefreshAccessToken(): Promise<string | null> {
  const stored = getStoredAuth();
  if (!stored?.refreshToken) {
    return null;
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: stored.refreshToken }),
        });
        if (!response.ok) {
          return null;
        }
        const data = (await response.json()) as AuthResponse;
        setStoredAuth({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          user: data.user,
        });
        return data.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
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

  return new ApiError(message, response.status, errors);
}

interface ApiFetchOptions extends RequestInit {
  skipAuth?: boolean;
  hasRetried?: boolean;
}

async function apiFetch<T>(
  path: string,
  init: ApiFetchOptions = {},
): Promise<T> {
  const { skipAuth = false, hasRetried = false, ...requestInit } = init;
  const storedAuth = skipAuth ? null : getStoredAuth();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(requestInit.headers as Record<string, string> | undefined),
  };

  if (storedAuth?.accessToken) {
    headers.Authorization = `Bearer ${storedAuth.accessToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...requestInit,
    headers,
  });

  if (
    response.status === 401 &&
    !skipAuth &&
    !hasRetried &&
    path !== '/auth/login' &&
    path !== '/auth/register' &&
    path !== '/auth/refresh'
  ) {
    const nextToken = await tryRefreshAccessToken();
    if (nextToken) {
      return apiFetch<T>(path, {
        ...init,
        hasRetried: true,
      });
    }
    clearStoredAuth();
    unauthorizedHandler?.();
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as T;
}

// ---------------------------------------------------------------------------
// Autenticação e Perfil
// ---------------------------------------------------------------------------

export function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  });
}

export function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  });
}

export function fetchAuthMe(): Promise<AuthProfileResponse> {
  return apiFetch<AuthProfileResponse>('/auth/me');
}

export function updateAuthProfile(
  payload: UpdateProfilePayload,
): Promise<AuthUser> {
  return apiFetch<AuthUser>('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// ---------------------------------------------------------------------------
// Pacientes, Cenários e Sessões
// ---------------------------------------------------------------------------

export function fetchPatients(): Promise<PatientWithRecord[]> {
  return apiFetch<PatientWithRecord[]>('/patients');
}

export function fetchScenarios(): Promise<ScenarioCatalogItem[]> {
  return apiFetch<ScenarioCatalogItem[]>('/scenarios');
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

export function fetchMedicationCatalog(
  sessionId: string,
): Promise<MedicationCatalogItem[]> {
  return apiFetch<MedicationCatalogItem[]>(
    `/sessions/${encodeURIComponent(sessionId)}/medications/catalog`,
  );
}

export function administerMedication(
  sessionId: string,
  payload: AdministerMedicationPayload,
): Promise<AdministerMedicationResponse> {
  return apiFetch<AdministerMedicationResponse>(
    `/sessions/${encodeURIComponent(sessionId)}/medications`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function fetchInterventionCatalog(
  sessionId: string,
): Promise<InterventionCatalogItem[]> {
  return apiFetch<InterventionCatalogItem[]>(
    `/sessions/${encodeURIComponent(sessionId)}/interventions/catalog`,
  );
}

export function performIntervention(
  sessionId: string,
  payload: PerformInterventionPayload,
): Promise<PerformInterventionResponse> {
  return apiFetch<PerformInterventionResponse>(
    `/sessions/${encodeURIComponent(sessionId)}/interventions`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function saveDiagnosis(
  sessionId: string,
  payload: DiagnosisPayload,
): Promise<unknown> {
  return apiFetch<unknown>(
    `/sessions/${encodeURIComponent(sessionId)}/diagnosis`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function dischargeSession(
  sessionId: string,
  payload: DischargePayload,
): Promise<unknown> {
  return apiFetch<unknown>(
    `/sessions/${encodeURIComponent(sessionId)}/discharge`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function fetchEvaluationReport(
  sessionId: string,
): Promise<EvaluationReportDto> {
  return apiFetch<EvaluationReportDto>(
    `/sessions/${encodeURIComponent(sessionId)}/evaluation`,
  );
}

export function fetchSessionEquipments(
  sessionId: string,
): Promise<EquipmentItemDto[]> {
  return apiFetch<EquipmentItemDto[]>(
    `/sessions/${encodeURIComponent(sessionId)}/equipments`,
  );
}

export function useSessionEquipment(
  sessionId: string,
  equipmentIdOrCode: string,
  payload: UseEquipmentPayload = {},
): Promise<UseEquipmentResponse> {
  return apiFetch<UseEquipmentResponse>(
    `/sessions/${encodeURIComponent(sessionId)}/equipments/${encodeURIComponent(equipmentIdOrCode)}/use`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

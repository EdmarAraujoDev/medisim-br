import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ScenarioWithPatient, SessionDetail } from '@medisim/shared-types';
import {
  ApiError,
  createSession,
  fetchScenarios,
  fetchSession,
} from './api-client';
import {
  clearStoredSessionId,
  getStoredSessionId,
  setStoredSessionId,
} from './session-storage';

const PREFERRED_SCENARIO_SLUG = 'roberto-almeida-dermatologia-antebraco';

let inFlightCreation: Promise<SessionDetail> | null = null;

function selectInitialScenario(
  scenarios: ScenarioWithPatient[],
): ScenarioWithPatient | undefined {
  return (
    scenarios.find((scenario) => scenario.slug === PREFERRED_SCENARIO_SLUG) ??
    scenarios[0]
  );
}

function createSessionSingleFlight(scenarioId: string): Promise<SessionDetail> {
  if (!inFlightCreation) {
    inFlightCreation = createSession({ scenarioId }).finally(() => {
      inFlightCreation = null;
    });
  }
  return inFlightCreation;
}

export interface UseClinicalSessionResult {
  session: SessionDetail | undefined;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string | null;
  retry: () => void;
}

export function useClinicalSession(): UseClinicalSessionResult {
  const queryClient = useQueryClient();
  const [sessionId, setSessionId] = useState<string | null>(() =>
    getStoredSessionId(),
  );
  const [creationError, setCreationError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const sessionQuery = useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => {
      if (!sessionId) {
        throw new Error('Sessão não informada.');
      }
      return fetchSession(sessionId);
    },
    enabled: Boolean(sessionId),
    retry: false,
  });

  const scenariosQuery = useQuery({
    queryKey: ['scenarios'],
    queryFn: fetchScenarios,
    enabled: !sessionId,
    retry: 1,
  });

  useEffect(() => {
    if (
      sessionId &&
      sessionQuery.isError &&
      sessionQuery.error instanceof ApiError &&
      sessionQuery.error.status === 404
    ) {
      clearStoredSessionId();
      setSessionId(null);
    }
  }, [sessionId, sessionQuery.isError, sessionQuery.error]);

  useEffect(() => {
    if (sessionId || !scenariosQuery.data || scenariosQuery.data.length === 0) {
      return;
    }

    const targetScenario = selectInitialScenario(scenariosQuery.data);
    if (!targetScenario) {
      setCreationError('Nenhum cenário clínico educacional encontrado.');
      return;
    }

    let cancelled = false;
    setIsCreating(true);
    setCreationError(null);

    void createSessionSingleFlight(targetScenario.id)
      .then((createdSession) => {
        if (cancelled) {
          return;
        }
        setStoredSessionId(createdSession.id);
        queryClient.setQueryData(['session', createdSession.id], createdSession);
        setSessionId(createdSession.id);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : 'Não foi possível iniciar a sessão clínica.';
        setCreationError(message);
      })
      .finally(() => {
        if (!cancelled) {
          setIsCreating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId, scenariosQuery.data, queryClient]);

  const retry = useCallback(() => {
    setCreationError(null);
    if (sessionId) {
      void sessionQuery.refetch();
      return;
    }
    void scenariosQuery.refetch();
  }, [sessionId, sessionQuery, scenariosQuery]);

  const isLoading = Boolean(
    (sessionId && sessionQuery.isLoading) ||
      (!sessionId && (scenariosQuery.isLoading || isCreating)),
  );

  const errorMessage =
    creationError ??
    (sessionQuery.isError
      ? sessionQuery.error instanceof Error
        ? sessionQuery.error.message
        : 'Erro ao carregar a sessão clínica.'
      : scenariosQuery.isError
        ? scenariosQuery.error instanceof Error
          ? scenariosQuery.error.message
          : 'Erro ao consultar os cenários disponíveis.'
        : null);

  return {
    session: sessionQuery.data,
    isLoading,
    isError: Boolean(errorMessage),
    errorMessage,
    retry,
  };
}

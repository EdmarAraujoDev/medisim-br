import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EquipmentItemDto, SessionDetail } from '@medisim/shared-types';
import {
  ApiError,
  fetchSessionEquipments,
  useSessionEquipment,
} from './api-client';
import { useClinicalUiStore } from '../stores/clinical-ui.store';

export function useSessionEquipments(sessionId: string | undefined) {
  const queryClient = useQueryClient();
  const showToast = useClinicalUiStore((state) => state.showToast);

  const equipmentsQuery = useQuery({
    queryKey: ['session-equipments', sessionId],
    queryFn: () => fetchSessionEquipments(sessionId!),
    enabled: Boolean(sessionId),
  });

  const useEquipmentMutation = useMutation({
    mutationFn: ({
      equipmentIdOrCode,
      action,
    }: {
      equipmentIdOrCode: string;
      action?: 'toggle' | 'activate' | 'deactivate';
    }) => useSessionEquipment(sessionId!, equipmentIdOrCode, { action }),
    onSuccess: async (result) => {
      queryClient.setQueryData<EquipmentItemDto[]>(
        ['session-equipments', sessionId],
        (current) => {
          if (!current) {
            return [result.equipment];
          }
          return current.map((item) =>
            item.id === result.equipment.id ? result.equipment : item,
          );
        },
      );
      queryClient.setQueryData<SessionDetail>(
        ['session', sessionId],
        (current) => {
          if (!current) {
            return current;
          }
          const nextState = result.currentState ?? current.currentState;
          const nextStatus =
            nextState.statusStage === 'deceased'
              ? 'ENDED_DECEASED'
              : current.status;
          return {
            ...current,
            status: nextStatus,
            currentState: nextState,
            events: [...current.events, result.event],
          };
        },
      );
      showToast('info', result.readingSummary);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['session-equipments', sessionId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['session', sessionId],
        }),
      ]);
    },
    onError: (error: unknown) => {
      const text =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Não foi possível acionar o equipamento clínico.';
      showToast('error', text);
    },
  });

  const equipments = equipmentsQuery.data ?? [];
  const isMonitorActive =
    equipments.find((eq) => eq.code === 'MONITOR')?.status !== 'idle';
  const isOximeterActive =
    equipments.find((eq) => eq.code === 'OXIMETRO')?.status === 'in_use';

  return {
    equipments,
    isLoading: equipmentsQuery.isLoading,
    isMonitorActive,
    isOximeterActive,
    isUsingEquipment: useEquipmentMutation.isPending,
    toggleEquipment: (
      equipmentIdOrCode: string,
      action: 'toggle' | 'activate' | 'deactivate' = 'toggle',
    ) => useEquipmentMutation.mutate({ equipmentIdOrCode, action }),
  };
}

import { type FormEvent, useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Stethoscope, X } from 'lucide-react';
import {
  BODY_REGION_LABELS,
  type BodyRegion,
  type SessionDetail,
} from '@medisim/shared-types';
import { createFindingSchema } from '@medisim/validators';
import { DEFAULT_LOCATION_HINTS } from '../../scenes/scene-resources';
import { ApiError, createFinding } from '../../services/api-client';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

interface ObservationSheetModalProps {
  sessionId: string;
  selectedRegion: BodyRegion;
  onClose: () => void;
}

interface FormState {
  location: string;
  size: string;
  color: string;
  shape: string;
  surface: string;
  observation: string;
}

const COLOR_PRESETS = [
  'Eritematosa',
  'Acastanhada',
  'Hipocrômica',
  'Normocrômica',
];

const SHAPE_PRESETS = [
  'Placa ovalada',
  'Circular',
  'Irregular',
  'Pápula',
];

const SURFACE_PRESETS = [
  'Descamativa',
  'Lisa',
  'Crostosa',
  'Elevada',
];

export function ObservationSheetModal({
  sessionId,
  selectedRegion,
  onClose,
}: ObservationSheetModalProps) {
  const queryClient = useQueryClient();
  const setActiveRecordTab = useClinicalUiStore(
    (state) => state.setActiveRecordTab,
  );

  const [form, setForm] = useState<FormState>({
    location: DEFAULT_LOCATION_HINTS[selectedRegion] ?? BODY_REGION_LABELS[selectedRegion],
    size: '',
    color: '',
    shape: '',
    surface: '',
    observation: '',
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    setForm({
      location:
        DEFAULT_LOCATION_HINTS[selectedRegion] ??
        BODY_REGION_LABELS[selectedRegion],
      size: '',
      color: '',
      shape: '',
      surface: '',
      observation: '',
    });
    setFieldErrors({});
    setSubmitError(null);
  }, [selectedRegion]);

  const mutation = useMutation({
    mutationFn: (payload: FormState) =>
      createFinding(sessionId, {
        bodyRegion: selectedRegion,
        ...payload,
      }),
    onSuccess: async (savedFinding) => {
      queryClient.setQueryData<SessionDetail>(
        ['session', sessionId],
        (current) => {
          if (!current) {
            return current;
          }
          const regionLabel = BODY_REGION_LABELS[savedFinding.bodyRegion];
          const evolutionLine = `[Achado — ${regionLabel}] ${savedFinding.location}: ${savedFinding.shape}, ${savedFinding.color}, superfície ${savedFinding.surface.toLowerCase()}.`;
          return {
            ...current,
            findings: [...current.findings, savedFinding],
            currentState: {
              ...current.currentState,
              evolutionNotes: [
                ...current.currentState.evolutionNotes,
                evolutionLine,
              ],
            },
          };
        },
      );

      await queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
      setActiveRecordTab('achados');
      onClose();
    },
    onError: (error: unknown) => {
      if (error instanceof ApiError) {
        if (error.errors && error.errors.length > 0) {
          const nextErrors: Record<string, string> = {};
          for (const item of error.errors) {
            nextErrors[item.field] = item.message;
          }
          setFieldErrors(nextErrors);
        }
        setSubmitError(error.message);
        return;
      }
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Erro ao salvar o achado clínico.',
      );
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    const parsed = createFindingSchema.safeParse({
      bodyRegion: selectedRegion,
      ...form,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const fieldKey = issue.path[0];
        if (typeof fieldKey === 'string' && !nextErrors[fieldKey]) {
          nextErrors[fieldKey] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    mutation.mutate({
      location: parsed.data.location,
      size: parsed.data.size,
      color: parsed.data.color,
      shape: parsed.data.shape,
      surface: parsed.data.surface,
      observation: parsed.data.observation,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="observation-sheet-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-clinical-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <Stethoscope className="h-4 w-4 text-sky-200" aria-hidden="true" />
            <div>
              <h2
                id="observation-sheet-title"
                className="text-sm font-semibold"
              >
                Ficha de Observação Clínica
              </h2>
              <p className="text-xs text-sky-200">
                Região: {BODY_REGION_LABELS[selectedRegion]}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ficha de observação"
            className="rounded-md p-1 text-sky-100 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {submitError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
            >
              {submitError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="finding-location"
              className="block text-xs font-semibold text-slate-800"
            >
              Localização *
            </label>
            <input
              id="finding-location"
              type="text"
              value={form.location}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, location: e.target.value }))
              }
              placeholder="Ex.: Antebraço direito, face anterior"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none"
            />
            {fieldErrors.location ? (
              <p className="mt-1 text-[11px] text-red-600">
                {fieldErrors.location}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="finding-size"
                className="block text-xs font-semibold text-slate-800"
              >
                Tamanho *
              </label>
              <input
                id="finding-size"
                type="text"
                value={form.size}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, size: e.target.value }))
                }
                placeholder="Ex.: 2,5 cm x 1,8 cm"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none"
              />
              {fieldErrors.size ? (
                <p className="mt-1 text-[11px] text-red-600">
                  {fieldErrors.size}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="finding-color"
                className="block text-xs font-semibold text-slate-800"
              >
                Cor *
              </label>
              <input
                id="finding-color"
                type="text"
                value={form.color}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, color: e.target.value }))
                }
                placeholder="Ex.: Eritematosa"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, color: preset }))
                    }
                    className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 hover:bg-clinical-100 hover:text-clinical-900"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              {fieldErrors.color ? (
                <p className="mt-1 text-[11px] text-red-600">
                  {fieldErrors.color}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="finding-shape"
                className="block text-xs font-semibold text-slate-800"
              >
                Formato *
              </label>
              <input
                id="finding-shape"
                type="text"
                value={form.shape}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, shape: e.target.value }))
                }
                placeholder="Ex.: Placa ovalada"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {SHAPE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, shape: preset }))
                    }
                    className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 hover:bg-clinical-100 hover:text-clinical-900"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              {fieldErrors.shape ? (
                <p className="mt-1 text-[11px] text-red-600">
                  {fieldErrors.shape}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="finding-surface"
                className="block text-xs font-semibold text-slate-800"
              >
                Superfície *
              </label>
              <input
                id="finding-surface"
                type="text"
                value={form.surface}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, surface: e.target.value }))
                }
                placeholder="Ex.: Descamativa"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {SURFACE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, surface: preset }))
                    }
                    className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 hover:bg-clinical-100 hover:text-clinical-900"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              {fieldErrors.surface ? (
                <p className="mt-1 text-[11px] text-red-600">
                  {fieldErrors.surface}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="finding-observation"
              className="block text-xs font-semibold text-slate-800"
            >
              Observação Clínica *
            </label>
            <textarea
              id="finding-observation"
              rows={3}
              value={form.observation}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, observation: e.target.value }))
              }
              placeholder="Descreva bordas, sinais inflamatórios, distribuição ou outros detalhes observados na inspeção..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-clinical-700 focus:outline-none"
            />
            {fieldErrors.observation ? (
              <p className="mt-1 text-[11px] text-red-600">
                {fieldErrors.observation}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-clinical-900 px-4 py-2 text-xs font-semibold text-white hover:bg-clinical-800 disabled:opacity-60"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Salvando...
                </>
              ) : (
                'Salvar Achado'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

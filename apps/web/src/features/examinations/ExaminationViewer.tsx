import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Clock,
  FlaskConical,
  ImageIcon,
  Loader2,
  Maximize2,
  X,
} from 'lucide-react';
import type {
  ExaminationParameterFlag,
  ExaminationResultDto,
} from '@medisim/shared-types';
import { fetchRequestedExaminations } from '../../services/api-client';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

interface ExaminationViewerProps {
  sessionId: string;
}

const FLAG_LABELS: Record<
  ExaminationParameterFlag,
  { label: string; className: string }
> = {
  NORMAL: {
    label: 'Normal',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  HIGH: {
    label: 'Elevado',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  LOW: {
    label: 'Reduzido',
    className: 'bg-sky-50 text-sky-800 border-sky-200',
  },
};

function ExaminationCard({
  exam,
  onExpandImage,
}: {
  exam: ExaminationResultDto;
  onExpandImage: (url: string, alt: string, title: string) => void;
}) {
  const isProcessing = exam.status === 'PROCESSING';

  return (
    <article className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-clinical-900">{exam.name}</h3>
          <p className="text-[11px] text-slate-500">
            Solicitado às{' '}
            {new Date(exam.requestedAt).toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
        {isProcessing ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            Processando
          </span>
        ) : (
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
            Disponível
          </span>
        )}
      </div>

      {isProcessing ? (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-dashed border-amber-300 bg-white px-3 py-2.5 text-[11px] text-slate-600">
          <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          <span>Aguardando liberação do resultado pelo setor responsável...</span>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {exam.structuredData && exam.structuredData.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-clinical-50 text-clinical-900">
                    <th className="px-2.5 py-1.5 font-semibold">Parâmetro</th>
                    <th className="px-2.5 py-1.5 font-semibold">Resultado</th>
                    <th className="px-2.5 py-1.5 font-semibold">Referência</th>
                    <th className="px-2.5 py-1.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exam.structuredData.map((row) => {
                    const flag = FLAG_LABELS[row.flag];
                    return (
                      <tr key={row.parameter}>
                        <td className="px-2.5 py-1.5 font-medium text-slate-800">
                          {row.parameter}
                        </td>
                        <td className="px-2.5 py-1.5 font-semibold text-slate-900">
                          {row.value} {row.unit}
                        </td>
                        <td className="px-2.5 py-1.5 text-slate-500">
                          {row.referenceRange}
                        </td>
                        <td className="px-2.5 py-1.5">
                          <span
                            className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${flag.className}`}
                          >
                            {flag.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}

          {exam.imageUrl ? (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
              <div className="flex items-center justify-between bg-slate-800 px-3 py-1.5 text-[11px] text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  Imagem médica (lazy loading)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onExpandImage(
                      exam.imageUrl!,
                      exam.imageAlt ?? exam.name,
                      exam.name,
                    )
                  }
                  className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-white/20"
                >
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  Ampliar
                </button>
              </div>
              <img
                src={exam.imageUrl}
                alt={exam.imageAlt ?? exam.name}
                loading="lazy"
                decoding="async"
                className="max-h-52 w-full object-contain bg-slate-950 p-1"
              />
            </div>
          ) : null}

          {exam.reportText ? (
            <p className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-700">
              {exam.reportText}
            </p>
          ) : null}
        </div>
      )}
    </article>
  );
}

export function ExaminationViewer({ sessionId }: ExaminationViewerProps) {
  const setExamCatalogOpen = useClinicalUiStore(
    (state) => state.setExamCatalogOpen,
  );
  const [expandedImage, setExpandedImage] = useState<{
    url: string;
    alt: string;
    title: string;
  } | null>(null);

  const examinationsQuery = useQuery({
    queryKey: ['examinations', sessionId],
    queryFn: () => fetchRequestedExaminations(sessionId),
    refetchInterval: (query) =>
      query.state.data?.some((exam) => exam.status === 'PROCESSING')
        ? 500
        : false,
  });

  if (examinationsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-8 text-xs text-slate-600">
        <Loader2
          className="mr-2 h-4 w-4 animate-spin text-clinical-800"
          aria-hidden="true"
        />
        Carregando exames solicitados...
      </div>
    );
  }

  if (examinationsQuery.isError) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800"
      >
        Erro ao consultar os exames solicitados.
      </div>
    );
  }

  const examinations = examinationsQuery.data ?? [];

  if (examinations.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
        <FlaskConical
          className="mx-auto h-6 w-6 text-slate-400"
          aria-hidden="true"
        />
        <p className="mt-2 text-xs font-medium text-slate-700">
          Nenhum exame complementar solicitado ainda.
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          Use o botão <strong>Solicitar exames</strong> na barra inferior para
          escolher exames laboratoriais ou de imagem.
        </p>
        <button
          type="button"
          onClick={() => setExamCatalogOpen(true)}
          className="mt-3 rounded-lg bg-clinical-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-clinical-800"
        >
          Abrir catálogo de exames
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {examinations.map((exam) => (
        <ExaminationCard
          key={exam.id}
          exam={exam}
          onExpandImage={(url, alt, title) =>
            setExpandedImage({ url, alt, title })
          }
        />
      ))}

      {expandedImage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Visualização ampliada: ${expandedImage.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
        >
          <div className="w-full max-w-3xl overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-white">
              <span className="text-xs font-semibold">
                {expandedImage.title}
              </span>
              <button
                type="button"
                onClick={() => setExpandedImage(null)}
                aria-label="Fechar visualização ampliada"
                className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <img
              src={expandedImage.url}
              alt={expandedImage.alt}
              loading="lazy"
              className="max-h-[75vh] w-full object-contain bg-slate-950 p-3"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default ExaminationViewer;

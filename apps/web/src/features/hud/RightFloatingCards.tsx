import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  FlaskConical,
  ImageIcon,
  Loader2,
  Plus,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BODY_REGION_LABELS,
  type ExaminationParameterFlag,
  type ExaminationResultDto,
  type SessionDetail,
} from '@medisim/shared-types';
import { fetchRequestedExaminations } from '../../services/api-client';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

interface RightFloatingCardsProps {
  session: SessionDetail;
}

const FLAG_STYLES: Record<
  ExaminationParameterFlag,
  { label: string; badge: string }
> = {
  NORMAL: {
    label: 'Normal',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  HIGH: {
    label: 'Elevado',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  LOW: {
    label: 'Reduzido',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
  },
};

function FloatingExaminationsCard({
  sessionId,
  onClose,
}: {
  sessionId: string;
  onClose: () => void;
}) {
  const setExamCatalogOpen = useClinicalUiStore(
    (state) => state.setExamCatalogOpen,
  );
  const [imageIndex, setImageIndex] = useState(0);
  const [imageZoom, setImageZoom] = useState(1);

  const examinationsQuery = useQuery({
    queryKey: ['examinations', sessionId],
    queryFn: () => fetchRequestedExaminations(sessionId),
    refetchInterval: (query) =>
      query.state.data?.some((exam) => exam.status === 'PROCESSING')
        ? 500
        : false,
  });

  const exams = examinationsQuery.data ?? [];
  const labExams = exams.filter(
    (exam) =>
      exam.status === 'COMPLETED' &&
      exam.structuredData &&
      exam.structuredData.length > 0,
  );
  const imageExams = exams.filter(
    (exam) => exam.status === 'COMPLETED' && Boolean(exam.imageUrl),
  );
  const safeImageIndex =
    imageExams.length > 0 ? Math.min(imageIndex, imageExams.length - 1) : 0;
  const activeImageExam: ExaminationResultDto | undefined =
    imageExams[safeImageIndex];

  return (
    <section
      aria-label="Cartão flutuante de exames"
      className="pointer-events-auto flex max-h-[58vh] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-2xl backdrop-blur-md"
    >
      <header className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-900 px-4 py-2.5 text-white">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          <h2 className="text-xs font-semibold tracking-wide">
            Exames Complementares
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExamCatalogOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-cyan-600 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-cyan-500"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Solicitar
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel flutuante de exames"
            className="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
        {examinationsQuery.isLoading ? (
          <div className="flex items-center justify-center py-6 text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-cyan-600" />
            Carregando exames...
          </div>
        ) : exams.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
            <p className="font-semibold text-slate-800">
              Nenhum exame solicitado ainda
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Solicite exames laboratoriais, Raio-X ou ECG para visualizar os
              laudos aqui.
            </p>
          </div>
        ) : null}

        {exams
          .filter((exam) => exam.status === 'PROCESSING')
          .map((exam) => (
            <div
              key={exam.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900"
            >
              <span className="font-semibold">{exam.name}</span>
              <span className="inline-flex items-center gap-1 font-medium">
                <Clock className="h-3 w-3 animate-spin" aria-hidden="true" />
                Processando...
              </span>
            </div>
          ))}

        {/* Tabela laboratorial limpa com cabeçalho ciano/azul hospitalar */}
        {labExams.map((exam) => (
          <div
            key={exam.id}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
          >
            <div className="flex items-center justify-between bg-slate-50 px-3 py-2">
              <span className="text-[11px] font-semibold text-slate-900">
                {exam.name}
              </span>
              <span className="text-[10px] font-medium text-emerald-700">
                Disponível
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead>
                  <tr className="bg-cyan-700 text-white">
                    <th className="px-2.5 py-1.5 font-semibold">Exame</th>
                    <th className="px-2.5 py-1.5 font-semibold">Resultado</th>
                    <th className="px-2.5 py-1.5 font-semibold">Unidade</th>
                    <th className="px-2.5 py-1.5 font-semibold">Referência</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exam.structuredData?.map((row) => {
                    const style = FLAG_STYLES[row.flag];
                    return (
                      <tr key={row.parameter} className="hover:bg-slate-50/80">
                        <td className="px-2.5 py-1.5 font-medium text-slate-800">
                          <div>{row.parameter}</div>
                          {row.flag !== 'NORMAL' ? (
                            <span
                              className={`mt-0.5 inline-block rounded border px-1 py-0.2 text-[9px] font-semibold ${style.badge}`}
                            >
                              {style.label}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-2.5 py-1.5 font-semibold tabular-nums text-slate-950">
                          {row.value}
                        </td>
                        <td className="px-2.5 py-1.5 text-slate-500">
                          {row.unit || '—'}
                        </td>
                        <td className="px-2.5 py-1.5 tabular-nums text-slate-600">
                          {row.referenceRange}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {exam.reportText ? (
              <p className="border-t border-slate-100 bg-slate-50/60 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
                {exam.reportText}
              </p>
            ) : null}
          </div>
        ))}

        {/* Visualizador de imagem médica com navegação e zoom */}
        {activeImageExam ? (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <ImageIcon
                  className="h-3.5 w-3.5 shrink-0 text-cyan-300"
                  aria-hidden="true"
                />
                <span className="truncate text-[11px] font-semibold">
                  {activeImageExam.name}
                </span>
              </div>

              <div className="flex items-center gap-1">
                {imageExams.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setImageIndex((prev) =>
                          prev === 0 ? imageExams.length - 1 : prev - 1,
                        );
                        setImageZoom(1);
                      }}
                      aria-label="Imagem anterior"
                      className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-nums text-[10px] text-slate-400">
                      {safeImageIndex + 1}/{imageExams.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setImageIndex((prev) => (prev + 1) % imageExams.length);
                        setImageZoom(1);
                      }}
                      aria-label="Próxima imagem"
                      className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : null}

                <button
                  type="button"
                  onClick={() =>
                    setImageZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))
                  }
                  aria-label="Reduzir zoom"
                  className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="tabular-nums text-[10px] text-slate-300">
                  {Math.round(imageZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setImageZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))
                  }
                  aria-label="Ampliar zoom"
                  className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-52 overflow-auto bg-slate-950 p-2">
              <img
                src={activeImageExam.imageUrl ?? ''}
                alt={activeImageExam.imageAlt ?? activeImageExam.name}
                loading="lazy"
                decoding="async"
                style={{
                  transform: `scale(${imageZoom})`,
                  transformOrigin: 'center center',
                }}
                className="mx-auto max-h-44 w-full object-contain transition-transform duration-150"
              />
            </div>

            {activeImageExam.reportText ? (
              <p className="border-t border-slate-800 bg-slate-900/90 px-3 py-2 text-[11px] leading-relaxed text-slate-300">
                {activeImageExam.reportText}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function FloatingFindingsCard({
  session,
  onClose,
}: {
  session: SessionDetail;
  onClose: () => void;
}) {
  const setSelectedRegion = useClinicalUiStore(
    (state) => state.setSelectedRegion,
  );

  return (
    <section
      aria-label="Cartão flutuante de achados"
      className="pointer-events-auto flex max-h-[42vh] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-2xl backdrop-blur-md"
    >
      <header className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-900 px-4 py-2.5 text-white">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-rose-300" aria-hidden="true" />
          <h2 className="text-xs font-semibold">
            Achados Registrados ({session.findings.length})
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedRegion('RIGHT_ARM')}
            className="rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-500"
          >
            + Novo Achado
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel flutuante de achados"
            className="rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5 text-xs">
        {session.findings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
            <p className="font-semibold text-slate-800">
              Nenhum achado registrado ainda
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Clique em uma região do paciente ou no hotspot (+) da lesão.
            </p>
          </div>
        ) : (
          session.findings.map((finding) => (
            <article
              key={finding.id}
              className="rounded-xl border border-slate-200 bg-slate-50/80 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-800 ring-1 ring-blue-600/15">
                  {BODY_REGION_LABELS[finding.bodyRegion]}
                </span>
                <time className="tabular-nums text-[10px] text-slate-500">
                  {new Date(finding.createdAt).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </time>
              </div>
              <p className="mt-1.5 font-semibold text-slate-900">
                {finding.location}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                {finding.shape} • {finding.color} • {finding.size}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                {finding.observation}
              </p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

export function RightFloatingCards({ session }: RightFloatingCardsProps) {
  const isExamsFloatingOpen = useClinicalUiStore(
    (state) => state.isExamsFloatingOpen,
  );
  const setExamsFloatingOpen = useClinicalUiStore(
    (state) => state.setExamsFloatingOpen,
  );
  const isFindingsFloatingOpen = useClinicalUiStore(
    (state) => state.isFindingsFloatingOpen,
  );
  const setFindingsFloatingOpen = useClinicalUiStore(
    (state) => state.setFindingsFloatingOpen,
  );

  if (!isExamsFloatingOpen && !isFindingsFloatingOpen) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed top-16 right-4 z-25 flex w-[380px] max-w-[calc(100vw-2rem)] flex-col gap-3">
      {isExamsFloatingOpen ? (
        <FloatingExaminationsCard
          sessionId={session.id}
          onClose={() => setExamsFloatingOpen(false)}
        />
      ) : null}

      {isFindingsFloatingOpen ? (
        <FloatingFindingsCard
          session={session}
          onClose={() => setFindingsFloatingOpen(false)}
        />
      ) : null}
    </div>
  );
}

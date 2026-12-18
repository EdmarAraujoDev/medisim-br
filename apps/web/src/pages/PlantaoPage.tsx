import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Filter,
  Loader2,
  LogOut,
  Play,
  Search,
  Stethoscope,
  X,
} from 'lucide-react';
import type {
  PatientSex,
  ScenarioCatalogItem,
  ScenarioDifficulty,
  TriageLevel,
} from '@medisim/shared-types';
import { useAuth } from '../features/auth/AuthContext';
import { createSession, fetchScenarios } from '../services/api-client';
import { useClinicalUiStore } from '../stores/clinical-ui.store';

const TRIAGE_META: Record<
  TriageLevel,
  { label: string; stripe: string; pill: string; badge: string }
> = {
  VERMELHO: {
    label: 'Vermelho • Emergência',
    stripe: 'bg-rose-600',
    pill: 'border-rose-300 bg-rose-50 text-rose-800',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  LARANJA: {
    label: 'Laranja • Muito Urgente',
    stripe: 'bg-orange-500',
    pill: 'border-orange-300 bg-orange-50 text-orange-800',
    badge: 'bg-orange-100 text-orange-800 border-orange-200',
  },
  AMARELO: {
    label: 'Amarelo • Urgente',
    stripe: 'bg-amber-400',
    pill: 'border-amber-300 bg-amber-50 text-amber-900',
    badge: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  VERDE: {
    label: 'Verde • Pouco Urgente',
    stripe: 'bg-emerald-500',
    pill: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  AZUL: {
    label: 'Azul • Não Urgente',
    stripe: 'bg-sky-500',
    pill: 'border-sky-300 bg-sky-50 text-sky-800',
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
  },
};

const DIFFICULTY_LABELS: Record<ScenarioDifficulty, string> = {
  BASICO: 'Básico',
  INTERMEDIARIO: 'Intermediário',
  AVANCADO: 'Avançado',
};

const SEX_LABELS: Record<PatientSex, string> = {
  MASCULINO: 'Masculino',
  FEMININO: 'Feminino',
  OUTRO: 'Outro',
};

export function PlantaoPage() {
  const navigate = useNavigate();
  const { user, stats, logout } = useAuth();
  const resetForSession = useClinicalUiStore((state) => state.resetForSession);

  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('TODAS');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('TODAS');
  const [triageFilter, setTriageFilter] = useState<string>('TODAS');
  const [briefingScenario, setBriefingScenario] =
    useState<ScenarioCatalogItem | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const scenariosQuery = useQuery({
    queryKey: ['scenarios'],
    queryFn: fetchScenarios,
  });

  const startSessionMutation = useMutation({
    mutationFn: (scenarioId: string) => createSession({ scenarioId }),
    onSuccess: (session) => {
      resetForSession(session.id, {
        initialPose: session.scenario.sceneConfig?.initialPose ?? 'supine',
        initialAccessories: session.scenario.sceneConfig?.initialAccessories,
      });
      setBriefingScenario(null);
      void navigate(`/simulador/${session.id}`);
    },
    onError: (error: unknown) => {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Não foi possível iniciar o atendimento.',
      );
    },
  });

  const scenarios = scenariosQuery.data ?? [];

  const specialties = useMemo(
    () => Array.from(new Set(scenarios.map((item) => item.specialty))),
    [scenarios],
  );

  const filteredScenarios = useMemo(() => {
    const term = search.trim().toLowerCase();
    return scenarios.filter((item) => {
      if (specialtyFilter !== 'TODAS' && item.specialty !== specialtyFilter) {
        return false;
      }
      if (
        difficultyFilter !== 'TODAS' &&
        item.difficulty !== difficultyFilter
      ) {
        return false;
      }
      if (triageFilter !== 'TODAS' && item.triageLevel !== triageFilter) {
        return false;
      }
      if (term) {
        const haystack = `${item.patient.name} ${item.title} ${item.specialty} ${item.patient.record?.chiefComplaint ?? ''}`.toLowerCase();
        if (!haystack.includes(term)) {
          return false;
        }
      }
      return true;
    });
  }, [difficultyFilter, scenarios, search, specialtyFilter, triageFilter]);

  const handleResumeSession = (scenario: ScenarioCatalogItem) => {
    const existingId = scenario.userProgress.sessionId;
    if (!existingId) {
      return;
    }
    resetForSession(existingId, {
      initialPose: scenario.sceneConfig?.initialPose ?? 'supine',
      initialAccessories: scenario.sceneConfig?.initialAccessories,
    });
    setBriefingScenario(null);
    void navigate(`/simulador/${existingId}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Cabeçalho Institucional */}
      <header className="border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight">
                  MEDISIM BR — Central de Plantão
                </span>
                <span className="rounded-full border border-blue-400/30 bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-blue-200">
                  {user?.role === 'INSTRUCTOR' ? 'Instrutor' : 'Estudante'}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Olá, <strong className="text-white">{user?.name}</strong> •{' '}
                {user?.courseOrSpecialty}
                {user?.institution ? ` • ${user.institution}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2 text-xs">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                  Concluídos
                </span>
                <span className="font-bold tabular-nums text-emerald-400">
                  {stats?.completedCases ?? 0}/{scenarios.length || 5}
                </span>
              </div>
              <div className="h-6 w-px bg-slate-800" aria-hidden="true" />
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                  Ativas
                </span>
                <span className="font-bold tabular-nums text-sky-400">
                  {stats?.activeSessions ?? 0}
                </span>
              </div>
              <div className="h-6 w-px bg-slate-800" aria-hidden="true" />
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                  Média Geral
                </span>
                <span className="font-bold tabular-nums text-amber-300">
                  {stats?.averageScore !== null &&
                  stats?.averageScore !== undefined
                    ? `${stats.averageScore}%`
                    : '—'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-700 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Barra de Filtros e Triagem de Manchester */}
        <section
          aria-label="Filtros de triagem e casos clínicos"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.5fr_1fr_1fr]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome do paciente ou queixa..."
                aria-label="Buscar paciente ou queixa"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <select
                aria-label="Filtrar por especialidade"
                value={specialtyFilter}
                onChange={(e) => setSpecialtyFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-600 focus:bg-white"
              >
                <option value="TODAS">Todas as especialidades</option>
                {specialties.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Filtrar por dificuldade"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-600 focus:bg-white"
            >
              <option value="TODAS">Todas as dificuldades</option>
              <option value="BASICO">Básico</option>
              <option value="INTERMEDIARIO">Intermediário</option>
              <option value="AVANCADO">Avançado</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Triagem de Manchester:
            </span>
            <button
              type="button"
              onClick={() => setTriageFilter('TODAS')}
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                triageFilter === 'TODAS'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Todas
            </button>
            {(['VERDE', 'AMARELO', 'LARANJA', 'VERMELHO'] as const).map(
              (level) => {
                const meta = TRIAGE_META[level];
                const isSelected = triageFilter === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setTriageFilter(level)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all ${
                      isSelected
                        ? `${meta.pill} ring-2 ring-slate-900/15`
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${meta.stripe}`}
                      aria-hidden="true"
                    />
                    {level.charAt(0) + level.slice(1).toLowerCase()}
                  </button>
                );
              },
            )}
          </div>
        </section>

        {/* Grid de Casos Clínicos */}
        {scenariosQuery.isLoading ? (
          <div className="flex items-center justify-center py-16 text-xs text-slate-600">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
            Carregando casos clínicos do plantão...
          </div>
        ) : scenariosQuery.isError ? (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-xs text-rose-800"
          >
            Não foi possível carregar os cenários clínicos. Tente atualizar a
            página.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredScenarios.map((scenario) => {
              const triage = TRIAGE_META[scenario.triageLevel];
              const vitals = scenario.initialState.vitalSigns;
              const isSpO2Low = vitals.oxygenSaturation < 94;
              const isHrHigh = vitals.heartRate >= 100;
              const isBpHigh =
                vitals.bloodPressureSystolic >= 140 ||
                vitals.bloodPressureDiastolic >= 90;
              const isTempHigh = vitals.temperatureCelsius >= 37.8;

              return (
                <article
                  key={scenario.id}
                  className="relative flex overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition-all hover:border-blue-300 hover:shadow-md"
                >
                  <div
                    aria-hidden="true"
                    className={`w-2 shrink-0 ${triage.stripe}`}
                  />

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${triage.badge}`}
                        >
                          {triage.label}
                        </span>

                        {scenario.userProgress.status === 'COMPLETED' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            <Award className="h-3 w-3" />
                            Concluído
                            {scenario.userProgress.scorePercentage !== null
                              ? ` — Nota ${scenario.userProgress.scorePercentage}%`
                              : ''}
                          </span>
                        ) : scenario.userProgress.status === 'IN_PROGRESS' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-800">
                            <Activity className="h-3 w-3" />
                            Em andamento
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            Novo
                          </span>
                        )}
                      </div>

                      <h2 className="mt-3 text-base font-bold text-slate-900">
                        {scenario.patient.name}
                      </h2>
                      <p className="tabular-nums text-xs text-slate-500">
                        {scenario.patient.age} anos •{' '}
                        {SEX_LABELS[scenario.patient.sex]} •{' '}
                        {scenario.specialty}
                      </p>

                      <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-700">
                        {scenario.patient.record?.chiefComplaint ??
                          scenario.description}
                      </p>
                    </div>

                    <div className="mt-4 space-y-3">
                      {/* Mini barra de sinais vitais */}
                      <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-slate-200 bg-slate-950 p-2 text-center text-[10px] tabular-nums text-white">
                        <div>
                          <span className="block text-[9px] text-slate-400">
                            PA
                          </span>
                          <span
                            className={`font-bold ${
                              isBpHigh ? 'text-rose-400' : 'text-amber-300'
                            }`}
                          >
                            {vitals.bloodPressureSystolic}/
                            {vitals.bloodPressureDiastolic}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-slate-400">
                            FC
                          </span>
                          <span
                            className={`font-bold ${
                              isHrHigh ? 'text-amber-300' : 'text-emerald-400'
                            }`}
                          >
                            {vitals.heartRate}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-slate-400">
                            SpO₂
                          </span>
                          <span
                            className={`font-bold ${
                              isSpO2Low ? 'text-rose-400' : 'text-cyan-300'
                            }`}
                          >
                            {vitals.oxygenSaturation}%
                          </span>
                        </div>
                        <div>
                          <span className="block text-[9px] text-slate-400">
                            Temp
                          </span>
                          <span
                            className={`font-bold ${
                              isTempHigh ? 'text-amber-300' : 'text-sky-200'
                            }`}
                          >
                            {vitals.temperatureCelsius
                              .toFixed(1)
                              .replace('.', ',')}
                            °C
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                            {DIFFICULTY_LABELS[scenario.difficulty]}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="h-3 w-3" />
                            {scenario.estimatedMinutes} min
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setBriefingScenario(scenario);
                          }}
                          className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                        >
                          Abrir Briefing
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal de Pré-Atendimento (Briefing) */}
      {briefingScenario ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="briefing-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                  Briefing de Pré-Atendimento • {briefingScenario.specialty}
                </span>
                <h2 id="briefing-title" className="mt-0.5 text-base font-bold">
                  {briefingScenario.patient.name} ({briefingScenario.patient.age}{' '}
                  anos)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBriefingScenario(null)}
                aria-label="Fechar briefing"
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              {actionError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-800"
                >
                  {actionError}
                </div>
              ) : null}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="font-bold text-slate-900">
                  {briefingScenario.title}
                </h3>
                <p className="mt-1.5 leading-relaxed text-slate-700">
                  {briefingScenario.description}
                </p>
              </div>

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Queixa na Triagem
                </h3>
                <p className="mt-1 rounded-xl border border-slate-200 bg-white p-3.5 leading-relaxed text-slate-800">
                  {briefingScenario.patient.record?.chiefComplaint}
                </p>
              </div>

              {(briefingScenario.patient.record?.allergies.length ?? 0) > 0 ? (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <div>
                    <span className="font-bold">Alerta de Alergias: </span>
                    <span>
                      {briefingScenario.patient.record?.allergies.join(' • ')}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Sem alergias medicamentosas conhecidas na triagem.</span>
                </div>
              )}

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Objetivos Educacionais
                </h3>
                <ul className="mt-1.5 space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5 text-slate-700">
                  <li>
                    • Conduzir anamnese dirigida e registrar achados no exame
                    físico 3D.
                  </li>
                  <li>
                    • Solicitar exames pertinentes respeitando segurança e
                    alergias.
                  </li>
                  <li>
                    • Definir conduta terapêutica e encerramento compatíveis com
                    a gravidade.
                  </li>
                </ul>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setBriefingScenario(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancelar
              </button>

              {briefingScenario.userProgress.status === 'IN_PROGRESS' &&
              briefingScenario.userProgress.sessionId ? (
                <button
                  type="button"
                  onClick={() => handleResumeSession(briefingScenario)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Retomar Sessão
                </button>
              ) : null}

              <button
                type="button"
                disabled={startSessionMutation.isPending}
                onClick={() => startSessionMutation.mutate(briefingScenario.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {startSessionMutation.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Preparando sala 3D...
                  </>
                ) : (
                  <>
                    <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                    Iniciar Atendimento 3D
                  </>
                )}
              </button>
            </footer>
          </div>
        </div>
      ) : null}
    </div>
  );
}

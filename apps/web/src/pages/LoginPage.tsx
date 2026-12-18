import { type FormEvent, useState } from 'react';
import {
  Activity,
  Cpu,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import type { UserRole } from '@medisim/shared-types';
import { loginSchema, registerSchema } from '@medisim/validators';
import { useAuth } from '../features/auth/AuthContext';
import { ApiError } from '../services/api-client';

type AuthTab = 'login' | 'register';

export function LoginPage() {
  const { login, register } = useAuth();
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('STUDENT');
  const [regInstitution, setRegInstitution] = useState('');
  const [regCourse, setRegCourse] = useState('Medicina');

  const validateLoginField = (email: string, password: string) => {
    const result = loginSchema.safeParse({ email, password });
    if (result.success) {
      setFieldErrors({});
      return true;
    }
    const next: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!next[key]) {
        next[key] = issue.message;
      }
    }
    setFieldErrors(next);
    return false;
  };

  const validateRegisterFields = (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    institution?: string;
    courseOrSpecialty: string;
  }) => {
    const result = registerSchema.safeParse(payload);
    if (result.success) {
      setFieldErrors({});
      return true;
    }
    const next: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!next[key]) {
        next[key] = issue.message;
      }
    }
    setFieldErrors(next);
    return false;
  };

  const handleLoginSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!validateLoginField(loginEmail, loginPassword)) {
      return;
    }
    setIsSubmitting(true);
    try {
      await login({ email: loginEmail, password: loginPassword });
    } catch (error: unknown) {
      setFormError(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : 'Não foi possível realizar o login.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const payload = {
      name: regName,
      email: regEmail,
      password: regPassword,
      role: regRole,
      institution: regInstitution.trim() || undefined,
      courseOrSpecialty: regCourse,
    };
    if (!validateRegisterFields(payload)) {
      return;
    }
    setIsSubmitting(true);
    try {
      await register(payload);
    } catch (error: unknown) {
      setFormError(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : 'Não foi possível criar a conta.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async (email: string) => {
    setFormError(null);
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await login({ email, password: 'Medisim@2026' });
    } catch (error: unknown) {
      setFormError(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : 'Erro ao entrar com usuário de demonstração.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-slate-50 lg:grid-cols-[1.08fr_1fr]">
      {/* Coluna Esquerda Institucional */}
      <aside className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-8 text-white sm:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl"
        />

        <div className="relative">
          <div className="inline-flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/30">
              <Stethoscope className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight">
                MEDISIM BR
              </span>
              <span className="ml-2.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-medium text-blue-200">
                Simulador Clínico 3D
              </span>
            </div>
          </div>

          <h1 className="mt-10 max-w-lg text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
            Treinamento clínico interativo para raciocínio diagnóstico seguro
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300">
            Conduza entrevistas, examine pacientes em 3D, solicite exames e
            tome condutas terapêuticas em um ambiente hospitalar virtual em
            Português Brasileiro.
          </p>

          <ul className="mt-10 space-y-5">
            <li className="flex items-start gap-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-400/25 bg-blue-500/10 text-sky-300">
                <Activity className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Corpo 3D Interativo
                </h2>
                <p className="mt-0.5 text-xs text-slate-300">
                  Inspeção anatômica por regiões, hotspots clínicos e sala com
                  equipamentos interativos.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
                <FileText className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Prontuário Eletrônico Completo
                </h2>
                <p className="mt-0.5 text-xs text-slate-300">
                  Queixas, antecedentes, alergias com bloqueio de segurança,
                  exames e prancheta MAR.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
                <Cpu className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Motor Clínico Determinístico
                </h2>
                <p className="mt-0.5 text-xs text-slate-300">
                  Evolução fisiológica transparente dos sinais vitais e
                  avaliação objetiva por competências.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <div className="relative mt-10 rounded-xl border border-slate-800 bg-slate-900/75 p-4 text-xs text-slate-300">
          <div className="flex items-center gap-2 font-semibold text-sky-300">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Plataforma Educacional</span>
          </div>
          <p className="mt-1 leading-relaxed text-slate-400">
            Todos os pacientes, prontuários, exames e cenários são 100%
            fictícios, destinados exclusivamente ao ensino em saúde.
          </p>
        </div>
      </aside>

      {/* Coluna Direita Formulário */}
      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div
            role="tablist"
            aria-label="Acesso à conta"
            className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'login'}
              onClick={() => {
                setActiveTab('login');
                setFormError(null);
                setFieldErrors({});
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                activeTab === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'register'}
              onClick={() => {
                setActiveTab('register');
                setFormError(null);
                setFieldErrors({});
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                activeTab === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Criar Conta
            </button>
          </div>

          {formError ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {formError}
            </div>
          ) : null}

          {activeTab === 'login' ? (
            <form
              onSubmit={handleLoginSubmit}
              className="mt-5 space-y-4"
              noValidate
            >
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  E-mail institucional ou pessoal
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLoginEmail(val);
                    if (fieldErrors.email) {
                      validateLoginField(val, loginPassword);
                    }
                  }}
                  placeholder="estudante@medisimbr.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
                {fieldErrors.email ? (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {fieldErrors.email}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Senha
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLoginPassword(val);
                      if (fieldErrors.password) {
                        validateLoginField(loginEmail, val);
                      }
                    }}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'Ocultar senha' : 'Mostrar senha'
                    }
                    className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.password ? (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {fieldErrors.password}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Entrando...
                  </>
                ) : (
                  'Entrar no Plantão'
                )}
              </button>

              <div className="border-t border-slate-200 pt-4">
                <p className="mb-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Acesso Rápido de Demonstração
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleDemoLogin('estudante@medisimbr.com')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900 disabled:opacity-60"
                  >
                    <GraduationCap className="h-3.5 w-3.5 text-blue-600" />
                    Entrar como Estudante
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleDemoLogin('instrutor@medisimbr.com')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-100 disabled:opacity-60"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Entrar como Instrutor
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleRegisterSubmit}
              className="mt-5 space-y-3.5"
              noValidate
            >
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nome completo
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Dra. Camila Fernandes"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
                {fieldErrors.name ? (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {fieldErrors.name}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  E-mail
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="camila@faculdade.edu.br"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
                {fieldErrors.email ? (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {fieldErrors.email}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="reg-role"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Perfil
                  </label>
                  <select
                    id="reg-role"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as UserRole)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
                  >
                    <option value="STUDENT">Estudante</option>
                    <option value="INSTRUCTOR">Instrutor</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="reg-course"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Curso / Área
                  </label>
                  <input
                    id="reg-course"
                    type="text"
                    value={regCourse}
                    onChange={(e) => setRegCourse(e.target.value)}
                    placeholder="Medicina / Enfermagem"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>
              </div>
              {fieldErrors.courseOrSpecialty ? (
                <p className="text-[11px] text-rose-600">
                  {fieldErrors.courseOrSpecialty}
                </p>
              ) : null}

              <div>
                <label
                  htmlFor="reg-institution"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Instituição (opcional)
                </label>
                <input
                  id="reg-institution"
                  type="text"
                  value={regInstitution}
                  onChange={(e) => setRegInstitution(e.target.value)}
                  placeholder="Faculdade de Medicina"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Senha (mín. 6 caracteres, letras e números)
                </label>
                <div className="relative mt-1">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-10 pl-3.5 text-sm text-slate-900 outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'Ocultar senha' : 'Mostrar senha'
                    }
                    className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.password ? (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {fieldErrors.password}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Criando conta...
                  </>
                ) : (
                  'Criar Conta e Entrar'
                )}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

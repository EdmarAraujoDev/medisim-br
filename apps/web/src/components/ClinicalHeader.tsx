import { Activity, ShieldCheck } from 'lucide-react';
import type { SessionDetail } from '@medisim/shared-types';

interface ClinicalHeaderProps {
  session: SessionDetail | undefined;
}

export function ClinicalHeader({ session }: ClinicalHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-clinical-900 px-5 text-white">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-sky-200">
          <Activity className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-wide text-white">
            MEDISIM BR
          </h1>
          <p className="text-xs text-sky-200/90">
            Simulador Clínico 3D Interativo
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {session ? (
          <span className="hidden rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-sky-100 md:inline-flex">
            Sessão: {session.id.slice(0, 8)} • {session.scenario.specialty}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/30 bg-white/10 px-3 py-1 text-xs font-medium text-sky-100">
          <ShieldCheck className="h-3.5 w-3.5 text-sky-200" aria-hidden="true" />
          Paciente Fictício • Uso Educacional
        </span>
      </div>
    </header>
  );
}

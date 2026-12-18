import { useState } from 'react';
import {
  Activity,
  Armchair,
  BedDouble,
  Camera,
  Check,
  FileText,
  FlaskConical,
  MessageSquare,
  Pill,
  Stethoscope,
  Syringe,
} from 'lucide-react';
import type { SessionStatus } from '@medisim/shared-types';
import { CAMERA_PRESETS } from '../../scenes/ClinicalCameraControls';
import { useSessionEquipments } from '../../services/use-session-equipments';
import {
  type CameraPresetId,
  useClinicalUiStore,
} from '../../stores/clinical-ui.store';

interface ClinicalActionBarProps {
  sessionId: string;
  sessionStatus: SessionStatus;
}

type DockPopoverId = 'poses' | 'vistas' | 'exame_fisico' | 'monitoramento' | 'exames' | null;

const PRESET_ORDER: CameraPresetId[] = ['overview', 'head', 'chest', 'lesion'];

export function ClinicalActionBar({
  sessionId,
  sessionStatus,
}: ClinicalActionBarProps) {
  const [openPopover, setOpenPopover] = useState<DockPopoverId>(null);

  const isExamMode = useClinicalUiStore((state) => state.isExamMode);
  const toggleExamMode = useClinicalUiStore((state) => state.toggleExamMode);
  const patientPose = useClinicalUiStore((state) => state.patientPose);
  const setPatientPose = useClinicalUiStore((state) => state.setPatientPose);
  const cameraPreset = useClinicalUiStore((state) => state.cameraPreset);
  const selectCameraPreset = useClinicalUiStore(
    (state) => state.selectCameraPreset,
  );
  const accessories = useClinicalUiStore((state) => state.accessories);
  const toggleAccessory = useClinicalUiStore((state) => state.toggleAccessory);
  const isChatOpen = useClinicalUiStore((state) => state.isChatOpen);
  const toggleChat = useClinicalUiStore((state) => state.toggleChat);
  const isProntuarioOpen = useClinicalUiStore(
    (state) => state.isProntuarioOpen,
  );
  const setProntuarioOpen = useClinicalUiStore(
    (state) => state.setProntuarioOpen,
  );
  const isExamsFloatingOpen = useClinicalUiStore(
    (state) => state.isExamsFloatingOpen,
  );
  const setExamsFloatingOpen = useClinicalUiStore(
    (state) => state.setExamsFloatingOpen,
  );
  const setExamCatalogOpen = useClinicalUiStore(
    (state) => state.setExamCatalogOpen,
  );
  const setInterventionModalOpen = useClinicalUiStore(
    (state) => state.setInterventionModalOpen,
  );
  const setMedicationModalOpen = useClinicalUiStore(
    (state) => state.setMedicationModalOpen,
  );

  const { equipments, toggleEquipment } = useSessionEquipments(sessionId);
  const isCompleted =
    sessionStatus === 'COMPLETED' || sessionStatus === 'ENDED_DECEASED';

  const toggleMenu = (id: Exclude<DockPopoverId, null>) => {
    setOpenPopover((prev) => (prev === id ? null : id));
  };

  return (
    <nav
      aria-label="Barra de ações clínicas"
      className="pointer-events-none fixed right-0 bottom-3 left-0 z-30 flex justify-center px-3"
    >
      <div className="pointer-events-auto relative flex max-w-full items-end gap-2 rounded-3xl border border-slate-200/90 bg-white/85 px-3.5 py-2 shadow-2xl backdrop-blur-md sm:gap-3 sm:px-5">
        {/* Popovers contextuais acima da barra circular */}
        {openPopover === 'poses' ? (
          <div
            role="dialog"
            aria-label="Selecionar pose do paciente"
            className="absolute bottom-22 left-2 z-40 w-60 rounded-2xl border border-slate-200 bg-white p-2 text-xs shadow-2xl"
          >
            <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Posição na Maca
            </p>
            <button
              type="button"
              onClick={() => {
                setPatientPose('supine');
                setOpenPopover(null);
              }}
              className={`mt-1 flex w-full items-center justify-between rounded-xl px-3 py-2 font-medium transition-colors ${
                patientPose === 'supine'
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>Decúbito Dorsal (0°)</span>
              {patientPose === 'supine' ? <Check className="h-3.5 w-3.5" /> : null}
            </button>
            <button
              type="button"
              onClick={() => {
                setPatientPose('elevated');
                setOpenPopover(null);
              }}
              className={`mt-0.5 flex w-full items-center justify-between rounded-xl px-3 py-2 font-medium transition-colors ${
                patientPose === 'elevated'
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>Cabeceira Elevada (35°)</span>
              {patientPose === 'elevated' ? <Check className="h-3.5 w-3.5" /> : null}
            </button>
          </div>
        ) : null}

        {openPopover === 'vistas' ? (
          <div
            role="dialog"
            aria-label="Presets de câmera"
            className="absolute bottom-22 left-12 z-40 w-56 rounded-2xl border border-slate-200 bg-white p-2 text-xs shadow-2xl"
          >
            <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Vistas de Câmera
            </p>
            {PRESET_ORDER.map((presetId) => {
              const preset = CAMERA_PRESETS[presetId];
              const isSelected = cameraPreset === presetId;
              return (
                <button
                  key={presetId}
                  type="button"
                  onClick={() => {
                    selectCameraPreset(presetId);
                    setOpenPopover(null);
                  }}
                  className={`mt-0.5 flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-medium transition-colors ${
                    isSelected
                      ? 'bg-blue-50 text-blue-800'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{preset.label}</span>
                  {isSelected ? <Check className="h-3.5 w-3.5" /> : null}
                </button>
              );
            })}
          </div>
        ) : null}

        {openPopover === 'exame_fisico' ? (
          <div
            role="dialog"
            aria-label="Ferramentas de exame físico"
            className="absolute bottom-22 left-1/2 z-40 w-68 -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-2.5 text-xs shadow-2xl"
          >
            <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Exame Físico e Propedêutica
            </p>
            <button
              type="button"
              onClick={() => {
                toggleExamMode();
                setOpenPopover(null);
              }}
              className="mt-1 flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-2 font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900"
            >
              <span>Inspeção 3D de Regiões</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  isExamMode
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {isExamMode ? 'Ativo' : 'Pausado'}
              </span>
            </button>
            <div className="my-1.5 border-t border-slate-100" />
            {equipments
              .filter((eq) => eq.category === 'Exame Físico')
              .map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  disabled={!eq.isAvailable || eq.status === 'unavailable'}
                  onClick={() => toggleEquipment(eq.code)}
                  className="mt-1 flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  <span>{eq.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      eq.status === 'in_use'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {eq.status === 'in_use' ? 'Em uso' : 'Usar'}
                  </span>
                </button>
              ))}
          </div>
        ) : null}

        {openPopover === 'monitoramento' ? (
          <div
            role="dialog"
            aria-label="Monitoramento e acessórios 3D"
            className="absolute bottom-22 left-1/2 z-40 w-72 -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-2.5 text-xs shadow-2xl"
          >
            <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Aparelhos de Monitorização
            </p>
            <div className="mt-1 space-y-1">
              {equipments
                .filter(
                  (eq) =>
                    eq.category === 'Monitorização' ||
                    eq.code === 'ECG_APARELHO',
                )
                .map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    disabled={!eq.isAvailable || eq.status === 'unavailable'}
                    onClick={() => toggleEquipment(eq.code)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <span className="truncate pr-2">{eq.name}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        eq.status === 'in_use'
                          ? 'bg-emerald-100 text-emerald-800'
                          : eq.status === 'unavailable'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {eq.status === 'in_use'
                        ? 'Ativo'
                        : eq.status === 'unavailable'
                          ? 'Indisponível'
                          : 'Em espera'}
                    </span>
                  </button>
                ))}
            </div>

            <div className="my-2 border-t border-slate-100" />
            <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Acessórios Clínicos 3D
            </p>
            <button
              type="button"
              onClick={() => toggleAccessory('oxygenMask')}
              className="mt-1 flex w-full items-center justify-between rounded-xl px-3 py-2 font-medium text-slate-700 hover:bg-slate-100"
            >
              <span>Máscara de Oxigênio (O₂)</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  accessories.oxygenMask
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {accessories.oxygenMask ? 'Aplicada' : 'Inativa'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => toggleAccessory('ivAccess')}
              className="mt-0.5 flex w-full items-center justify-between rounded-xl px-3 py-2 font-medium text-slate-700 hover:bg-slate-100"
            >
              <span>Acesso Venoso + Soro</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  accessories.ivAccess
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {accessories.ivAccess ? 'Instalado' : 'Inativo'}
              </span>
            </button>
          </div>
        ) : null}

        {openPopover === 'exames' ? (
          <div
            role="dialog"
            aria-label="Opções de exames"
            className="absolute bottom-22 left-1/2 z-40 w-60 -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-2 text-xs shadow-2xl"
          >
            <button
              type="button"
              onClick={() => {
                setExamCatalogOpen(true);
                setExamsFloatingOpen(true);
                setOpenPopover(null);
              }}
              className="flex w-full items-center justify-between rounded-xl bg-blue-50 px-3 py-2 font-semibold text-blue-800 hover:bg-blue-100"
            >
              <span>Solicitar exames</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setExamsFloatingOpen(!isExamsFloatingOpen);
                setOpenPopover(null);
              }}
              className="mt-1 flex w-full items-center justify-between rounded-xl px-3 py-2 font-medium text-slate-700 hover:bg-slate-100"
            >
              <span>
                {isExamsFloatingOpen
                  ? 'Ocultar painel de exames'
                  : 'Abrir painel de exames'}
              </span>
            </button>
          </div>
        ) : null}

        {/* BLOCO ESQUERDA: Poses & Vistas */}
        <div className="flex items-end gap-2">
          <DockCircleButton
            icon={<Armchair className="h-4.5 w-4.5" aria-hidden="true" />}
            label="Poses"
            active={openPopover === 'poses' || patientPose === 'elevated'}
            onClick={() => toggleMenu('poses')}
          />
          <DockCircleButton
            icon={<Camera className="h-4.5 w-4.5" aria-hidden="true" />}
            label="Vistas"
            active={openPopover === 'vistas' || cameraPreset !== 'overview'}
            onClick={() => toggleMenu('vistas')}
          />
        </div>

        <div className="mb-3 h-8 w-px shrink-0 bg-slate-200" aria-hidden="true" />

        {/* BLOCO CENTRO: Conversar, Exame Físico, Monitoramento, Exames, Intervenções, Medicação */}
        <div className="flex items-end gap-2 overflow-x-auto sm:gap-2.5">
          <DockCircleButton
            icon={<MessageSquare className="h-4.5 w-4.5" aria-hidden="true" />}
            label="Conversar"
            ariaLabel="Conversar"
            active={isChatOpen}
            onClick={() => {
              setOpenPopover(null);
              toggleChat();
            }}
          />
          <DockCircleButton
            icon={<Stethoscope className="h-4.5 w-4.5" aria-hidden="true" />}
            label="Exame Físico"
            ariaLabel="Exame Físico"
            active={isExamMode || openPopover === 'exame_fisico'}
            onClick={() => toggleMenu('exame_fisico')}
          />
          <DockCircleButton
            icon={<Activity className="h-4.5 w-4.5" aria-hidden="true" />}
            label="Monitoramento"
            ariaLabel="Monitoramento"
            active={
              openPopover === 'monitoramento' ||
              accessories.oxygenMask ||
              accessories.ivAccess
            }
            onClick={() => toggleMenu('monitoramento')}
          />
          <DockCircleButton
            icon={<FlaskConical className="h-4.5 w-4.5" aria-hidden="true" />}
            label="Exames"
            ariaLabel="Solicitar exames"
            active={openPopover === 'exames' || isExamsFloatingOpen}
            onClick={() => toggleMenu('exames')}
          />
          <DockCircleButton
            icon={<Syringe className="h-4.5 w-4.5" aria-hidden="true" />}
            label="Intervenções"
            ariaLabel="Intervenção"
            disabled={isCompleted}
            onClick={() => {
              setOpenPopover(null);
              setInterventionModalOpen(true);
            }}
          />
          <DockCircleButton
            icon={<Pill className="h-4.5 w-4.5" aria-hidden="true" />}
            label="Medicação"
            ariaLabel="Medicação"
            disabled={isCompleted}
            onClick={() => {
              setOpenPopover(null);
              setMedicationModalOpen(true);
            }}
          />
        </div>

        <div className="mb-3 h-8 w-px shrink-0 bg-slate-200" aria-hidden="true" />

        {/* BLOCO DIREITA: Prontuário */}
        <div className="flex items-end gap-2">
          <DockCircleButton
            icon={
              patientPose === 'elevated' ? (
                <BedDouble className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <FileText className="h-4.5 w-4.5" aria-hidden="true" />
              )
            }
            label="Prontuário"
            ariaLabel="Prontuário"
            active={isProntuarioOpen}
            accent="navy"
            onClick={() => {
              setOpenPopover(null);
              setProntuarioOpen(!isProntuarioOpen);
            }}
          />
        </div>
      </div>
    </nav>
  );
}

function DockCircleButton({
  icon,
  label,
  ariaLabel,
  active = false,
  disabled = false,
  accent = 'blue',
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  ariaLabel?: string;
  active?: boolean;
  disabled?: boolean;
  accent?: 'blue' | 'navy';
  onClick: () => void;
}) {
  const activeStyle =
    accent === 'navy'
      ? 'border-slate-900 bg-slate-900 text-white shadow-md'
      : 'border-blue-600 bg-blue-600 text-white shadow-md';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel ?? label}
      aria-pressed={active}
      title={disabled ? 'Atendimento já encerrado' : label}
      className="group flex shrink-0 flex-col items-center gap-1 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45"
    >
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-150 ${
          active
            ? activeStyle
            : 'border-slate-200 bg-white text-slate-700 shadow-sm group-hover:-translate-y-0.5 group-hover:border-blue-300 group-hover:text-blue-700 group-hover:shadow-md'
        }`}
      >
        {icon}
      </span>
      <span
        className={`text-[10px] font-semibold tracking-tight ${
          active ? 'text-blue-900' : 'text-slate-600 group-hover:text-slate-900'
        }`}
      >
        {label}
      </span>
    </button>
  );
}

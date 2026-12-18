import {
  Component,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { ChevronDown, Eye, Loader2, X } from 'lucide-react';
import {
  BODY_REGION_LABELS,
  type BodyRegion,
  type SessionDetail,
} from '@medisim/shared-types';
import * as THREE from 'three';
import {
  fetchExaminationCatalog,
  fetchInterventionCatalog,
  fetchMedicationCatalog,
  fetchRequestedExaminations,
} from '../services/api-client';
import { useSessionEquipments } from '../services/use-session-equipments';
import { useClinicalUiStore } from '../stores/clinical-ui.store';
import {
  ClinicalCameraControls,
  DEFAULT_CAMERA_POSITION,
} from './ClinicalCameraControls';
import { ClinicalRoomAndStretcher } from './ClinicalRoomAndStretcher';
import { DevPerformanceHud } from './DevPerformanceMonitor';
import { MultiparametricMonitor3D } from './MultiparametricMonitor3D';
import { PatientModel } from './PatientModel';
import { PatientSpeechBubble } from './PatientSpeechBubble';
import { WebGL2Fallback } from './WebGL2Fallback';
import {
  type QualityProfileSettings,
  getQualityProfile,
} from './quality-profiles';
import {
  CLICKABLE_HUMANOID_REGIONS,
  disposeSharedSceneResources,
} from './scene-resources';
import { detectWebGL2Support } from './webgl-support';

interface ClinicalSceneCanvasProps {
  session: SessionDetail;
}

class EnvironmentErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  override state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function InvalidateOnMount() {
  const { invalidate } = useThree();
  useEffect(() => {
    invalidate();
  }, [invalidate]);
  return null;
}

function StudioEnvironmentLighting() {
  const fallbackLightformers = (
    <Environment resolution={256} frames={1} environmentIntensity={0.65}>
      <Lightformer
        form="rect"
        intensity={2.2}
        color="#ffffff"
        scale={[8, 4, 1]}
        position={[0, 4.2, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={1.2}
        color="#e0f2fe"
        scale={[6, 3, 1]}
        position={[-4, 2.2, 2]}
        target={[0, 1, 0]}
      />
      <Lightformer
        form="rect"
        intensity={1.0}
        color="#f8fafc"
        scale={[6, 3, 1]}
        position={[4, 2.2, -1]}
        target={[0, 1, 0]}
      />
    </Environment>
  );

  return (
    <EnvironmentErrorBoundary fallback={fallbackLightformers}>
      <Suspense fallback={fallbackLightformers}>
        <Environment preset="studio" environmentIntensity={0.65} />
        <InvalidateOnMount />
      </Suspense>
    </EnvironmentErrorBoundary>
  );
}

function QualitySyncController({
  profile,
}: {
  profile: QualityProfileSettings;
}) {
  const { gl, setDpr, invalidate } = useThree();

  useEffect(() => {
    setDpr(profile.dpr);
    gl.shadowMap.enabled = profile.shadows;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = profile.toneMappingExposure;
    invalidate();
  }, [gl, invalidate, profile, setDpr]);

  return null;
}

export function ClinicalSceneCanvas({ session }: ClinicalSceneCanvasProps) {
  const isWebGL2Available = useMemo(() => detectWebGL2Support(), []);
  const [isSceneReady, setIsSceneReady] = useState(false);
  const [isRegionMenuOpen, setIsRegionMenuOpen] = useState(false);
  const devHudRef = useRef<HTMLDivElement | null>(null);
  const hoverLabelRef = useRef<HTMLSpanElement | null>(null);
  const speechBubbleRef = useRef<HTMLDivElement | null>(null);

  const isExamMode = useClinicalUiStore((state) => state.isExamMode);
  const patientPose = useClinicalUiStore((state) => state.patientPose);
  const accessories = useClinicalUiStore((state) => state.accessories);
  const toggleAccessory = useClinicalUiStore((state) => state.toggleAccessory);
  const quality3D = useClinicalUiStore((state) => state.quality3D);
  const selectedRegion = useClinicalUiStore((state) => state.selectedRegion);
  const setSelectedRegion = useClinicalUiStore(
    (state) => state.setSelectedRegion,
  );
  const openExamWithPreselect = useClinicalUiStore(
    (state) => state.openExamWithPreselect,
  );
  const openMedicationWithPreselect = useClinicalUiStore(
    (state) => state.openMedicationWithPreselect,
  );
  const openInterventionWithPreselect = useClinicalUiStore(
    (state) => state.openInterventionWithPreselect,
  );
  const expandedExamImage = useClinicalUiStore(
    (state) => state.expandedExamImage,
  );
  const setExpandedExamImage = useClinicalUiStore(
    (state) => state.setExpandedExamImage,
  );
  const showToast = useClinicalUiStore((state) => state.showToast);

  const { isMonitorActive, isOximeterActive, toggleEquipment } =
    useSessionEquipments(session.id);

  // Consultas leves com cache compartilhado para popular as mesas 3D e telas ativas
  const examCatalogQuery = useQuery({
    queryKey: ['examination-catalog', session.id],
    queryFn: () => fetchExaminationCatalog(session.id),
  });
  const requestedExamsQuery = useQuery({
    queryKey: ['examinations', session.id],
    queryFn: () => fetchRequestedExaminations(session.id),
    refetchInterval: (query) =>
      query.state.data?.some((exam) => exam.status === 'PROCESSING')
        ? 500
        : false,
  });
  const medicationCatalogQuery = useQuery({
    queryKey: ['medication-catalog', session.id],
    queryFn: () => fetchMedicationCatalog(session.id),
  });
  const interventionCatalogQuery = useQuery({
    queryKey: ['intervention-catalog', session.id],
    queryFn: () => fetchInterventionCatalog(session.id),
  });

  const latestImageExam = useMemo(() => {
    const completed = (requestedExamsQuery.data ?? []).filter(
      (exam) => exam.status === 'COMPLETED' && Boolean(exam.imageUrl),
    );
    return completed.length > 0 ? completed[completed.length - 1] : undefined;
  }, [requestedExamsQuery.data]);

  const recordedRegions = useMemo<ReadonlySet<BodyRegion>>(
    () => new Set(session.findings.map((finding) => finding.bodyRegion)),
    [session.findings],
  );

  const qualitySettings = getQualityProfile(quality3D);
  const isEconomyMode = quality3D === 'economica';
  const isDeceased =
    session.status === 'ENDED_DECEASED' ||
    session.currentState.statusStage === 'deceased' ||
    session.currentState.vitalSigns.heartRate === 0;

  useEffect(() => {
    return () => {
      disposeSharedSceneResources();
    };
  }, []);

  if (!isWebGL2Available) {
    return (
      <main
        aria-label="Área da cena clínica 3D"
        className="relative flex h-full w-full flex-col bg-gradient-to-br from-slate-100 via-sky-50/70 to-slate-200"
      >
        <WebGL2Fallback onSelectRegion={setSelectedRegion} />
      </main>
    );
  }

  return (
    <main
      aria-label="Cena clínica 3D interativa"
      className="relative h-full w-full overflow-hidden bg-gradient-to-br from-slate-100 via-sky-50/70 to-slate-200"
    >
      {/* Faixa superior central discreta: status do exame, hover de região/aparelho e menu rápido de regiões */}
      <div className="pointer-events-none absolute top-16 right-4 left-4 z-10 flex flex-wrap items-center justify-center gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-700 shadow-xs backdrop-blur-sm">
          <Eye className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
          {isExamMode ? (
            <span>Exame físico ativo • Clique no paciente, mesas ou aparelhos</span>
          ) : (
            <span className="text-slate-500">
              Inspeção pausada • Ative em Exame Físico
            </span>
          )}
        </div>

        {selectedRegion ? (
          <span className="rounded-full bg-blue-900/95 px-3 py-1 text-[11px] font-semibold text-white shadow-xs">
            Selecionado: {BODY_REGION_LABELS[selectedRegion]}
          </span>
        ) : null}

        <span
          ref={hoverLabelRef}
          data-active="false"
          className="hidden rounded-full border border-blue-200 bg-white/95 px-3 py-1 text-[11px] font-semibold text-blue-900 shadow-xs data-[active=true]:inline-flex"
        />

        {isExamMode ? (
          <div className="pointer-events-auto relative">
            <button
              type="button"
              onClick={() => setIsRegionMenuOpen((prev) => !prev)}
              aria-expanded={isRegionMenuOpen}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-3 py-1 text-[11px] font-semibold text-slate-800 shadow-xs backdrop-blur-sm transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900"
            >
              Regiões
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            </button>

            {isRegionMenuOpen ? (
              <div
                role="menu"
                aria-label="Selecionar região anatômica"
                className="absolute top-8 left-1/2 z-30 grid w-64 -translate-x-1/2 grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-xl"
              >
                {CLICKABLE_HUMANOID_REGIONS.map((item) => (
                  <button
                    key={item.meshName}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSelectedRegion(item.bodyRegion);
                      setIsRegionMenuOpen(false);
                    }}
                    className="rounded-md px-2 py-1.5 text-left text-[11px] font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-900"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Indicador de carregamento inicial da cena 3D */}
      {!isSceneReady ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-50/90 backdrop-blur-xs">
          <Loader2
            className="h-7 w-7 animate-spin text-blue-600"
            aria-hidden="true"
          />
          <p className="mt-2.5 text-xs font-semibold text-slate-900">
            Carregando sala clínica 3D...
          </p>
        </div>
      ) : null}

      <div className="relative h-full w-full">
        <Canvas
          frameloop="demand"
          dpr={qualitySettings.dpr}
          shadows={qualitySettings.shadows}
          camera={{
            position: DEFAULT_CAMERA_POSITION,
            fov: 42,
            near: 0.1,
            far: 40,
          }}
          gl={{
            alpha: true,
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
            powerPreference: qualitySettings.powerPreference,
          }}
          onCreated={() => setIsSceneReady(true)}
        >
          <hemisphereLight
            args={['#f8fafc', '#cbd5e1', isDeceased ? 0.32 : 0.65]}
          />
          <directionalLight
            position={[-2.4, 4.5, 2.2]}
            intensity={isDeceased ? 0.55 : 1.15}
            color={isDeceased ? '#e2e8f0' : '#fffcf7'}
            castShadow={qualitySettings.shadows}
            shadow-mapSize-width={qualitySettings.shadowMapSize}
            shadow-mapSize-height={qualitySettings.shadowMapSize}
            shadow-camera-near={0.5}
            shadow-camera-far={12}
            shadow-camera-left={-2.5}
            shadow-camera-right={2.5}
            shadow-camera-top={2.5}
            shadow-camera-bottom={-2.5}
            shadow-bias={-0.0004}
            shadow-normalBias={0.02}
          />
          <StudioEnvironmentLighting />

          <QualitySyncController profile={qualitySettings} />
          {import.meta.env.DEV ? (
            <DevPerformanceHud outputRef={devHudRef} />
          ) : null}

          <Suspense fallback={null}>
            <ContactShadows
              position={[0, 0.01, 0]}
              opacity={0.45}
              scale={12}
              blur={2}
              frames={1}
            />
            <ClinicalRoomAndStretcher
              patientName={session.patient.name}
              patientPose={patientPose}
              isEconomyMode={isEconomyMode}
              isOxygenActive={accessories.oxygenMask}
              examCatalog={examCatalogQuery.data}
              medications={medicationCatalogQuery.data}
              interventions={interventionCatalogQuery.data}
              latestImageExam={latestImageExam}
              onOpenExamPreselect={(code) => openExamWithPreselect(code)}
              onOpenMedicationPreselect={(code) =>
                openMedicationWithPreselect(code)
              }
              onOpenInterventionPreselect={(code) =>
                openInterventionWithPreselect(code)
              }
              onToggleOxygen={() => {
                toggleAccessory('oxygenMask');
                showToast(
                  'info',
                  accessories.oxygenMask
                    ? 'Máscara de oxigênio removida do paciente.'
                    : 'Oxigenoterapia iniciada: máscara anatômica aplicada no paciente.',
                );
              }}
              onUseEquipment={(code) => toggleEquipment(code)}
              onReadThermometer={() => {
                const temp = session.currentState.vitalSigns.temperatureCelsius
                  .toFixed(1)
                  .replace('.', ',');
                showToast('info', `Termômetro clínico: ${temp} °C.`);
              }}
              onExpandExamImage={(url, alt, title) => {
                if (url) {
                  setExpandedExamImage({ url, alt, title });
                } else {
                  openExamWithPreselect(null);
                }
              }}
              hoverLabelRef={hoverLabelRef}
            />
            <MultiparametricMonitor3D
              vitalSigns={session.currentState.vitalSigns}
              clinicalStatus={session.currentState.clinicalStatus}
              isActive={isMonitorActive}
              onActivateMonitor={() => toggleEquipment('MONITOR')}
              hoverLabelRef={hoverLabelRef}
            />
            <PatientModel
              patientSex={session.patient.sex}
              isEconomyMode={isEconomyMode}
              isExamMode={isExamMode}
              selectedRegion={selectedRegion}
              recordedRegions={recordedRegions}
              activeLesions={session.currentState.activeLesions}
              hotspots={
                isDeceased ? [] : session.scenario.sceneConfig?.hotspots
              }
              patientPose={patientPose}
              accessories={accessories}
              isOximeterActive={isOximeterActive}
              onSelectRegion={setSelectedRegion}
              hoverLabelRef={hoverLabelRef}
              speechBubbleRef={speechBubbleRef}
            />
            <ClinicalCameraControls />
          </Suspense>
        </Canvas>

        {/* Balão de fala interativo ancorado acima da cabeça do paciente 3D */}
        <PatientSpeechBubble
          session={session}
          containerRef={speechBubbleRef}
        />
      </div>

      {/* Visualizador HD ao clicar em tela 3D ativa com imagem */}
      {expandedExamImage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Visualizador ampliado: ${expandedExamImage.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <h2 className="text-xs font-semibold">
                {expandedExamImage.title}
              </h2>
              <button
                type="button"
                onClick={() => setExpandedExamImage(null)}
                aria-label="Fechar imagem ampliada"
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="bg-slate-950 p-4">
              <img
                src={expandedExamImage.url}
                alt={expandedExamImage.alt}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Legenda discreta + monitor DEV acima do dock inferior */}
      <div className="pointer-events-none absolute right-4 bottom-24 left-4 z-10 hidden items-center justify-between text-[11px] text-slate-600 lg:flex">
        <div className="inline-flex items-center gap-3 rounded-full border border-slate-200/90 bg-white/85 px-3 py-1 shadow-xs backdrop-blur-sm">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
            Lesão / Hotspot
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
            Selecionada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Avaliada
          </span>
        </div>

        <div className="flex items-center gap-2">
          {import.meta.env.DEV ? (
            <div
              ref={devHudRef}
              aria-label="Monitor de desempenho 3D em desenvolvimento"
              className="rounded-full border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 font-mono text-[10px] text-emerald-400 shadow-xs"
            >
              DEV 3D • aguardando frames...
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}

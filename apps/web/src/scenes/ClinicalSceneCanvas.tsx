import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ChevronDown, Eye, Loader2 } from 'lucide-react';
import {
  BODY_REGION_LABELS,
  type BodyRegion,
  type SessionDetail,
} from '@medisim/shared-types';
import { useClinicalUiStore } from '../stores/clinical-ui.store';
import {
  ClinicalCameraControls,
  DEFAULT_CAMERA_POSITION,
} from './ClinicalCameraControls';
import { ClinicalRoomAndStretcher } from './ClinicalRoomAndStretcher';
import { DevPerformanceHud } from './DevPerformanceMonitor';
import { HumanoidPatient } from './HumanoidPatient';
import { MultiparametricMonitor3D } from './MultiparametricMonitor3D';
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

function QualitySyncController({
  profile,
}: {
  profile: QualityProfileSettings;
}) {
  const { gl, setDpr, invalidate } = useThree();

  useEffect(() => {
    setDpr(profile.dpr);
    gl.shadowMap.enabled = profile.shadows;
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

  const isExamMode = useClinicalUiStore((state) => state.isExamMode);
  const quality3D = useClinicalUiStore((state) => state.quality3D);
  const selectedRegion = useClinicalUiStore((state) => state.selectedRegion);
  const setSelectedRegion = useClinicalUiStore(
    (state) => state.setSelectedRegion,
  );

  const recordedRegions = useMemo<ReadonlySet<BodyRegion>>(
    () => new Set(session.findings.map((finding) => finding.bodyRegion)),
    [session.findings],
  );

  const qualitySettings = getQualityProfile(quality3D);

  useEffect(() => {
    return () => {
      disposeSharedSceneResources();
    };
  }, []);

  if (!isWebGL2Available) {
    return (
      <main
        aria-label="Área da cena clínica 3D"
        className="relative flex h-full min-h-[340px] flex-col"
      >
        <WebGL2Fallback onSelectRegion={setSelectedRegion} />
      </main>
    );
  }

  return (
    <main
      aria-label="Cena clínica 3D interativa"
      className="relative flex h-full min-h-[340px] flex-col overflow-hidden bg-gradient-to-b from-slate-100 to-slate-200"
    >
      {/* Indicador discreto de modo de exame e seleção */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-medium text-clinical-900 shadow-xs">
          <Eye className="h-3.5 w-3.5 text-clinical-700" aria-hidden="true" />
          {isExamMode ? (
            <span>
              Modo Examinar ativo • Clique em uma região anatômica para registrar
              achados
            </span>
          ) : (
            <span className="text-slate-600">
              Modo Examinar pausado • Ative na barra inferior para selecionar
              regiões
            </span>
          )}
        </div>

        <div className="pointer-events-auto relative flex items-center gap-2">
          {selectedRegion ? (
            <span className="rounded-full bg-clinical-900 px-3 py-1 text-xs font-semibold text-white shadow-xs">
              Selecionado: {BODY_REGION_LABELS[selectedRegion]}
            </span>
          ) : null}
          {isExamMode ? (
            <button
              type="button"
              onClick={() => setIsRegionMenuOpen((prev) => !prev)}
              aria-expanded={isRegionMenuOpen}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1 text-[11px] font-semibold text-clinical-900 shadow-xs hover:bg-clinical-50"
            >
              Regiões
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
          <span className="rounded-full border border-slate-200/90 bg-white/95 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-xs">
            Qualidade: {qualitySettings.label}
          </span>

          {isExamMode && isRegionMenuOpen ? (
            <div
              role="menu"
              aria-label="Selecionar região anatômica"
              className="absolute top-9 right-0 z-30 grid w-64 grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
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
                  className="rounded-md px-2 py-1.5 text-left text-[11px] font-medium text-slate-700 hover:bg-clinical-50 hover:text-clinical-900"
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Indicador de carregamento inicial da cena 3D */}
      {!isSceneReady ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-100/90 backdrop-blur-xs">
          <Loader2
            className="h-7 w-7 animate-spin text-clinical-800"
            aria-hidden="true"
          />
          <p className="mt-2.5 text-xs font-semibold text-clinical-900">
            Carregando cena clínica 3D...
          </p>
        </div>
      ) : null}

      <div className="h-full w-full flex-1">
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
            antialias: qualitySettings.antialias,
            powerPreference: qualitySettings.powerPreference,
          }}
          onCreated={() => setIsSceneReady(true)}
        >
          <color attach="background" args={['#edf2f7']} />
          <ambientLight intensity={0.65} color="#f8fafc" />
          <hemisphereLight args={['#ffffff', '#cbd5e1', 0.45]} />
          <directionalLight
            position={[-2.4, 4.2, 2.2]}
            intensity={1.15}
            castShadow={qualitySettings.shadows}
            shadow-mapSize-width={qualitySettings.shadowMapSize}
            shadow-mapSize-height={qualitySettings.shadowMapSize}
            shadow-camera-near={0.5}
            shadow-camera-far={12}
            shadow-camera-left={-2}
            shadow-camera-right={2}
            shadow-camera-top={2}
            shadow-camera-bottom={-2}
          />
          <directionalLight
            position={[2.5, 2.4, -1.5]}
            intensity={0.35}
            color="#e0f2fe"
          />

          <QualitySyncController profile={qualitySettings} />
          {import.meta.env.DEV ? (
            <DevPerformanceHud outputRef={devHudRef} />
          ) : null}

          <Suspense fallback={null}>
            <ClinicalRoomAndStretcher />
            <MultiparametricMonitor3D
              vitalSigns={session.currentState.vitalSigns}
              clinicalStatus={session.currentState.clinicalStatus}
            />
            <HumanoidPatient
              isExamMode={isExamMode}
              selectedRegion={selectedRegion}
              recordedRegions={recordedRegions}
              activeLesions={session.currentState.activeLesions}
              onSelectRegion={setSelectedRegion}
            />
            <ClinicalCameraControls />
          </Suspense>
        </Canvas>
      </div>

      {/* Legenda discreta inferior + monitor de FPS/memória apenas em DEV */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div className="inline-flex items-center gap-3 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1 shadow-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#b91c1c]" />
            Lesão simulada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#60a5fa]" />
            Região selecionada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#86efac]" />
            Com achado registrado
          </span>
        </div>

        <div className="flex items-center gap-2">
          {import.meta.env.DEV ? (
            <div
              ref={devHudRef}
              aria-label="Monitor de desempenho 3D em desenvolvimento"
              className="rounded-full border border-slate-300/80 bg-slate-900/85 px-2.5 py-1 font-mono text-[10px] text-emerald-300 shadow-xs"
            >
              DEV 3D • aguardando frames...
            </div>
          ) : null}
          <span className="hidden rounded-full border border-slate-200/90 bg-white/90 px-3 py-1 shadow-xs sm:inline">
            Arraste para girar • Scroll para zoom
          </span>
        </div>
      </div>
    </main>
  );
}

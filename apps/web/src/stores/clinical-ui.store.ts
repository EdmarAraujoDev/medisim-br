import type { BodyRegion } from '@medisim/shared-types';
import { create } from 'zustand';

export type RecordTabId =
  | 'identificacao'
  | 'historico'
  | 'sinais_vitais'
  | 'prescricoes'
  | 'exames'
  | 'achados';

export type RightPanelTabId = 'vitais' | 'exames';

export type Quality3DLevel = 'economica' | 'equilibrada' | 'alta';

export type PatientPoseId = 'supine' | 'elevated';

export type CameraPresetId = 'overview' | 'head' | 'chest' | 'lesion';

export interface ClinicalAccessoriesState {
  oxygenMask: boolean;
  ivAccess: boolean;
}

export interface ClinicalToast {
  id: number;
  kind: 'success' | 'info' | 'error';
  text: string;
}

interface ClinicalUiState {
  activeSessionId: string | null;
  activeRecordTab: RecordTabId;
  activeRightTab: RightPanelTabId;
  isExamMode: boolean;
  isFocusMode: boolean;
  isProntuarioOpen: boolean;
  isExamsFloatingOpen: boolean;
  isFindingsFloatingOpen: boolean;
  isSimulationPaused: boolean;
  patientPose: PatientPoseId;
  cameraPreset: CameraPresetId;
  cameraPresetTick: number;
  accessories: ClinicalAccessoriesState;
  isChatOpen: boolean;
  isExamCatalogOpen: boolean;
  isMedicationModalOpen: boolean;
  isInterventionModalOpen: boolean;
  isDiagnosisModalOpen: boolean;
  isEvaluationReportOpen: boolean;
  quality3D: Quality3DLevel;
  cameraResetTick: number;
  selectedRegion: BodyRegion | null;
  preselectedExamCode: string | null;
  preselectedMedicationCode: string | null;
  preselectedInterventionCode: string | null;
  expandedExamImage: { url: string; alt: string; title: string } | null;
  isSpeechBubbleOpen: boolean;
  toast: ClinicalToast | null;
  resetForSession: (
    sessionId: string | null,
    initialScene?: {
      initialPose?: PatientPoseId;
      initialAccessories?: ClinicalAccessoriesState;
    },
  ) => void;
  setActiveRecordTab: (tab: RecordTabId) => void;
  openProntuarioTab: (tab: RecordTabId) => void;
  setProntuarioOpen: (open: boolean) => void;
  setExamsFloatingOpen: (open: boolean) => void;
  setFindingsFloatingOpen: (open: boolean) => void;
  toggleSimulationPaused: () => void;
  setSimulationPaused: (paused: boolean) => void;
  setPatientPose: (pose: PatientPoseId) => void;
  selectCameraPreset: (preset: CameraPresetId) => void;
  toggleAccessory: (key: keyof ClinicalAccessoriesState) => void;
  setAccessories: (accessories: ClinicalAccessoriesState) => void;
  setActiveRightTab: (tab: RightPanelTabId) => void;
  toggleExamMode: () => void;
  setExamMode: (enabled: boolean) => void;
  toggleFocusMode: () => void;
  setFocusMode: (enabled: boolean) => void;
  toggleChat: () => void;
  setChatOpen: (open: boolean) => void;
  toggleExamCatalog: () => void;
  setExamCatalogOpen: (open: boolean) => void;
  setMedicationModalOpen: (open: boolean) => void;
  setInterventionModalOpen: (open: boolean) => void;
  setDiagnosisModalOpen: (open: boolean) => void;
  setEvaluationReportOpen: (open: boolean) => void;
  setQuality3D: (quality: Quality3DLevel) => void;
  requestCameraReset: () => void;
  setSelectedRegion: (region: BodyRegion | null) => void;
  openExamWithPreselect: (code: string | null) => void;
  openMedicationWithPreselect: (code: string | null) => void;
  openInterventionWithPreselect: (code: string | null) => void;
  setExpandedExamImage: (
    image: { url: string; alt: string; title: string } | null,
  ) => void;
  setSpeechBubbleOpen: (open: boolean) => void;
  showToast: (kind: ClinicalToast['kind'], text: string) => void;
  clearToast: () => void;
}

const DEFAULT_ACCESSORIES: ClinicalAccessoriesState = {
  oxygenMask: false,
  ivAccess: false,
};

export const useClinicalUiStore = create<ClinicalUiState>((set, get) => ({
  activeSessionId: null,
  activeRecordTab: 'identificacao',
  activeRightTab: 'vitais',
  isExamMode: true,
  isFocusMode: false,
  isProntuarioOpen: false,
  isExamsFloatingOpen: false,
  isFindingsFloatingOpen: false,
  isSimulationPaused: false,
  patientPose: 'supine',
  cameraPreset: 'overview',
  cameraPresetTick: 0,
  accessories: { ...DEFAULT_ACCESSORIES },
  isChatOpen: false,
  isExamCatalogOpen: false,
  isMedicationModalOpen: false,
  isInterventionModalOpen: false,
  isDiagnosisModalOpen: false,
  isEvaluationReportOpen: false,
  quality3D: 'equilibrada',
  cameraResetTick: 0,
  selectedRegion: null,
  preselectedExamCode: null,
  preselectedMedicationCode: null,
  preselectedInterventionCode: null,
  expandedExamImage: null,
  isSpeechBubbleOpen: false,
  toast: null,
  resetForSession: (sessionId, initialScene) => {
    const currentId = get().activeSessionId;
    if (sessionId !== null && currentId === sessionId) {
      return;
    }
    set((state) => ({
      activeSessionId: sessionId,
      activeRecordTab: 'identificacao',
      activeRightTab: 'vitais',
      isExamMode: true,
      isFocusMode: false,
      isProntuarioOpen: false,
      isExamsFloatingOpen: false,
      isFindingsFloatingOpen: false,
      isSimulationPaused: false,
      patientPose: initialScene?.initialPose ?? 'supine',
      cameraPreset: 'overview',
      cameraPresetTick: state.cameraPresetTick + 1,
      accessories: initialScene?.initialAccessories
        ? { ...initialScene.initialAccessories }
        : { ...DEFAULT_ACCESSORIES },
      isChatOpen: false,
      isExamCatalogOpen: false,
      isMedicationModalOpen: false,
      isInterventionModalOpen: false,
      isDiagnosisModalOpen: false,
      isEvaluationReportOpen: false,
      selectedRegion: null,
      preselectedExamCode: null,
      preselectedMedicationCode: null,
      preselectedInterventionCode: null,
      expandedExamImage: null,
      isSpeechBubbleOpen: false,
      toast: null,
    }));
  },
  setActiveRecordTab: (activeRecordTab) => set({ activeRecordTab }),
  openProntuarioTab: (activeRecordTab) =>
    set({ activeRecordTab, isProntuarioOpen: true }),
  setProntuarioOpen: (isProntuarioOpen) => set({ isProntuarioOpen }),
  setExamsFloatingOpen: (isExamsFloatingOpen) => set({ isExamsFloatingOpen }),
  setFindingsFloatingOpen: (isFindingsFloatingOpen) =>
    set({ isFindingsFloatingOpen }),
  toggleSimulationPaused: () =>
    set((state) => ({ isSimulationPaused: !state.isSimulationPaused })),
  setSimulationPaused: (isSimulationPaused) => set({ isSimulationPaused }),
  setPatientPose: (patientPose) => set({ patientPose }),
  selectCameraPreset: (cameraPreset) =>
    set((state) => ({
      cameraPreset,
      cameraPresetTick: state.cameraPresetTick + 1,
    })),
  toggleAccessory: (key) =>
    set((state) => ({
      accessories: {
        ...state.accessories,
        [key]: !state.accessories[key],
      },
    })),
  setAccessories: (accessories) => set({ accessories }),
  setActiveRightTab: (activeRightTab) => set({ activeRightTab }),
  toggleExamMode: () => set((state) => ({ isExamMode: !state.isExamMode })),
  setExamMode: (isExamMode) => set({ isExamMode }),
  toggleFocusMode: () => set((state) => ({ isFocusMode: !state.isFocusMode })),
  setFocusMode: (isFocusMode) => set({ isFocusMode }),
  toggleChat: () =>
    set((state) => ({
      isChatOpen: !state.isChatOpen,
      isSpeechBubbleOpen: !state.isChatOpen,
    })),
  setChatOpen: (isChatOpen) =>
    set({ isChatOpen, isSpeechBubbleOpen: isChatOpen }),
  toggleExamCatalog: () =>
    set((state) => ({ isExamCatalogOpen: !state.isExamCatalogOpen })),
  setExamCatalogOpen: (isExamCatalogOpen) => set({ isExamCatalogOpen }),
  setMedicationModalOpen: (isMedicationModalOpen) =>
    set({ isMedicationModalOpen }),
  setInterventionModalOpen: (isInterventionModalOpen) =>
    set({ isInterventionModalOpen }),
  setDiagnosisModalOpen: (isDiagnosisModalOpen) =>
    set({ isDiagnosisModalOpen }),
  setEvaluationReportOpen: (isEvaluationReportOpen) =>
    set({ isEvaluationReportOpen }),
  setQuality3D: (quality3D) => set({ quality3D }),
  requestCameraReset: () =>
    set((state) => ({
      cameraPreset: 'overview',
      cameraPresetTick: state.cameraPresetTick + 1,
      cameraResetTick: state.cameraResetTick + 1,
    })),
  setSelectedRegion: (selectedRegion) => set({ selectedRegion }),
  openExamWithPreselect: (preselectedExamCode) =>
    set({
      preselectedExamCode,
      isExamCatalogOpen: true,
      isExamsFloatingOpen: true,
    }),
  openMedicationWithPreselect: (preselectedMedicationCode) =>
    set({
      preselectedMedicationCode,
      isMedicationModalOpen: true,
    }),
  openInterventionWithPreselect: (preselectedInterventionCode) =>
    set({
      preselectedInterventionCode,
      isInterventionModalOpen: true,
    }),
  setExpandedExamImage: (expandedExamImage) => set({ expandedExamImage }),
  setSpeechBubbleOpen: (isSpeechBubbleOpen) => set({ isSpeechBubbleOpen }),
  showToast: (kind, text) =>
    set({ toast: { id: Date.now(), kind, text } }),
  clearToast: () => set({ toast: null }),
}));

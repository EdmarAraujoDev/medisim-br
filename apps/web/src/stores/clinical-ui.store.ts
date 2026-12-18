import type { BodyRegion } from '@medisim/shared-types';
import { create } from 'zustand';

export type RecordTabId =
  | 'identificacao'
  | 'historico'
  | 'alergias_medicacoes'
  | 'achados';

export type RightPanelTabId = 'vitais' | 'exames';

export type Quality3DLevel = 'economica' | 'equilibrada' | 'alta';

interface ClinicalUiState {
  activeRecordTab: RecordTabId;
  activeRightTab: RightPanelTabId;
  isExamMode: boolean;
  isChatOpen: boolean;
  isExamCatalogOpen: boolean;
  isMedicationModalOpen: boolean;
  isInterventionModalOpen: boolean;
  isDiagnosisModalOpen: boolean;
  isEvaluationReportOpen: boolean;
  quality3D: Quality3DLevel;
  cameraResetTick: number;
  selectedRegion: BodyRegion | null;
  setActiveRecordTab: (tab: RecordTabId) => void;
  setActiveRightTab: (tab: RightPanelTabId) => void;
  toggleExamMode: () => void;
  setExamMode: (enabled: boolean) => void;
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
}

export const useClinicalUiStore = create<ClinicalUiState>((set) => ({
  activeRecordTab: 'identificacao',
  activeRightTab: 'vitais',
  isExamMode: true,
  isChatOpen: false,
  isExamCatalogOpen: false,
  isMedicationModalOpen: false,
  isInterventionModalOpen: false,
  isDiagnosisModalOpen: false,
  isEvaluationReportOpen: false,
  quality3D: 'equilibrada',
  cameraResetTick: 0,
  selectedRegion: null,
  setActiveRecordTab: (activeRecordTab) => set({ activeRecordTab }),
  setActiveRightTab: (activeRightTab) => set({ activeRightTab }),
  toggleExamMode: () => set((state) => ({ isExamMode: !state.isExamMode })),
  setExamMode: (isExamMode) => set({ isExamMode }),
  toggleChat: () => set((state) => ({ isChatOpen: !state.isChatOpen })),
  setChatOpen: (isChatOpen) => set({ isChatOpen }),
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
    set((state) => ({ cameraResetTick: state.cameraResetTick + 1 })),
  setSelectedRegion: (selectedRegion) => set({ selectedRegion }),
}));

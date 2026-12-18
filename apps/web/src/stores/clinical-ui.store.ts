import type { BodyRegion } from '@medisim/shared-types';
import { create } from 'zustand';

export type RecordTabId =
  | 'identificacao'
  | 'historico'
  | 'alergias_medicacoes'
  | 'achados';

export type Quality3DLevel = 'economica' | 'equilibrada' | 'alta';

interface ClinicalUiState {
  activeRecordTab: RecordTabId;
  isExamMode: boolean;
  isChatOpen: boolean;
  quality3D: Quality3DLevel;
  cameraResetTick: number;
  selectedRegion: BodyRegion | null;
  setActiveRecordTab: (tab: RecordTabId) => void;
  toggleExamMode: () => void;
  setExamMode: (enabled: boolean) => void;
  toggleChat: () => void;
  setChatOpen: (open: boolean) => void;
  setQuality3D: (quality: Quality3DLevel) => void;
  requestCameraReset: () => void;
  setSelectedRegion: (region: BodyRegion | null) => void;
}

export const useClinicalUiStore = create<ClinicalUiState>((set) => ({
  activeRecordTab: 'identificacao',
  isExamMode: true,
  isChatOpen: false,
  quality3D: 'equilibrada',
  cameraResetTick: 0,
  selectedRegion: null,
  setActiveRecordTab: (activeRecordTab) => set({ activeRecordTab }),
  toggleExamMode: () => set((state) => ({ isExamMode: !state.isExamMode })),
  setExamMode: (isExamMode) => set({ isExamMode }),
  toggleChat: () => set((state) => ({ isChatOpen: !state.isChatOpen })),
  setChatOpen: (isChatOpen) => set({ isChatOpen }),
  setQuality3D: (quality3D) => set({ quality3D }),
  requestCameraReset: () =>
    set((state) => ({ cameraResetTick: state.cameraResetTick + 1 })),
  setSelectedRegion: (selectedRegion) => set({ selectedRegion }),
}));

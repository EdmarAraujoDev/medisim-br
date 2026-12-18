import { beforeEach, describe, expect, it } from 'vitest';
import { useClinicalUiStore } from './clinical-ui.store';

describe('useClinicalUiStore', () => {
  beforeEach(() => {
    useClinicalUiStore.setState({
      activeRecordTab: 'identificacao',
      isExamMode: true,
      isChatOpen: false,
      quality3D: 'equilibrada',
      cameraResetTick: 0,
      selectedRegion: null,
    });
  });

  it('alterna abas do prontuário corretamente', () => {
    useClinicalUiStore.getState().setActiveRecordTab('alergias_medicacoes');
    expect(useClinicalUiStore.getState().activeRecordTab).toBe(
      'alergias_medicacoes',
    );
  });

  it('alterna modo examinar, painel de chat, qualidade 3D e reset de câmera', () => {
    const store = useClinicalUiStore.getState();
    store.toggleExamMode();
    store.toggleChat();
    store.setQuality3D('alta');
    store.requestCameraReset();

    const next = useClinicalUiStore.getState();
    expect(next.isExamMode).toBe(false);
    expect(next.isChatOpen).toBe(true);
    expect(next.quality3D).toBe('alta');
    expect(next.cameraResetTick).toBe(1);
  });
});

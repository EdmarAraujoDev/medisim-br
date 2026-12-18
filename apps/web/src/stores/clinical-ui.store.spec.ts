import { describe, expect, it } from 'vitest';
import { useClinicalUiStore } from './clinical-ui.store';

describe('useClinicalUiStore', () => {
  it('gerencia aba do prontuário, modo exame, pose, presets de câmera e acessórios', () => {
    useClinicalUiStore.setState({
      activeRecordTab: 'identificacao',
      isExamMode: true,
      isProntuarioOpen: false,
      patientPose: 'supine',
      cameraPreset: 'overview',
      cameraResetTick: 0,
      cameraPresetTick: 0,
      accessories: { oxygenMask: false, ivAccess: false },
      selectedRegion: null,
    });

    const store = useClinicalUiStore.getState();
    store.openProntuarioTab('achados');
    store.toggleExamMode();
    store.setPatientPose('elevated');
    store.selectCameraPreset('lesion');
    store.toggleAccessory('oxygenMask');
    store.requestCameraReset();
    store.setSelectedRegion('RIGHT_ARM');

    const next = useClinicalUiStore.getState();
    expect(next.activeRecordTab).toBe('achados');
    expect(next.isProntuarioOpen).toBe(true);
    expect(next.isExamMode).toBe(false);
    expect(next.patientPose).toBe('elevated');
    expect(next.cameraPreset).toBe('overview');
    expect(next.cameraResetTick).toBe(1);
    expect(next.cameraPresetTick).toBe(2);
    expect(next.accessories.oxygenMask).toBe(true);
    expect(next.selectedRegion).toBe('RIGHT_ARM');
  });

  it('alterna Modo Foco, pausa do cronômetro e notificação toast', () => {
    useClinicalUiStore.setState({
      isFocusMode: false,
      isSimulationPaused: false,
      toast: null,
    });

    const store = useClinicalUiStore.getState();
    store.toggleFocusMode();
    store.toggleSimulationPaused();
    store.showToast('success', 'Achado salvo com sucesso.');

    const next = useClinicalUiStore.getState();
    expect(next.isFocusMode).toBe(true);
    expect(next.isSimulationPaused).toBe(true);
    expect(next.toast?.kind).toBe('success');
    expect(next.toast?.text).toBe('Achado salvo com sucesso.');

    store.clearToast();
    expect(useClinicalUiStore.getState().toast).toBeNull();
  });
});

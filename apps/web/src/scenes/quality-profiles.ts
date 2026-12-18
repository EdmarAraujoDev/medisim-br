import type { Quality3DLevel } from '../stores/clinical-ui.store';

export type DynamicDpr = number | [number, number];

export interface QualityProfileSettings {
  id: Quality3DLevel;
  label: string;
  dpr: DynamicDpr;
  shadows: boolean;
  shadowMapSize: number;
  antialias: boolean;
  powerPreference: WebGLPowerPreference;
  toneMappingExposure: number;
}

export const QUALITY_PROFILES: Record<Quality3DLevel, QualityProfileSettings> = {
  economica: {
    id: 'economica',
    label: 'Econômica',
    dpr: 1,
    shadows: false,
    shadowMapSize: 512,
    antialias: true,
    powerPreference: 'low-power',
    toneMappingExposure: 1.0,
  },
  equilibrada: {
    id: 'equilibrada',
    label: 'Equilibrada',
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1024,
    antialias: true,
    powerPreference: 'default',
    toneMappingExposure: 1.0,
  },
  alta: {
    id: 'alta',
    label: 'Alta',
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    antialias: true,
    powerPreference: 'high-performance',
    toneMappingExposure: 1.0,
  },
};

export function getQualityProfile(level: Quality3DLevel): QualityProfileSettings {
  return QUALITY_PROFILES[level];
}

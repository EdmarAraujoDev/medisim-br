import { BODY_REGION_LABELS, type BodyRegion } from '@medisim/shared-types';
import * as THREE from 'three';

export type HumanoidMeshRegionName =
  | 'head'
  | 'neck'
  | 'chest'
  | 'abdomen'
  | 'back'
  | 'left_arm'
  | 'right_arm'
  | 'left_leg'
  | 'right_leg'
  | 'left_hand'
  | 'right_hand'
  | 'left_foot'
  | 'right_foot';

export const HUMANOID_MESH_TO_BODY_REGION: Record<
  HumanoidMeshRegionName,
  BodyRegion
> = {
  head: 'HEAD',
  neck: 'NECK',
  chest: 'CHEST',
  abdomen: 'ABDOMEN',
  back: 'BACK',
  left_arm: 'LEFT_ARM',
  right_arm: 'RIGHT_ARM',
  left_leg: 'LEFT_LEG',
  right_leg: 'RIGHT_LEG',
  left_hand: 'LEFT_HAND',
  right_hand: 'RIGHT_HAND',
  left_foot: 'LEFT_FOOT',
  right_foot: 'RIGHT_FOOT',
};

export const CLICKABLE_HUMANOID_REGIONS: Array<{
  meshName: HumanoidMeshRegionName;
  bodyRegion: BodyRegion;
  label: string;
}> = (
  Object.entries(HUMANOID_MESH_TO_BODY_REGION) as Array<
    [HumanoidMeshRegionName, BodyRegion]
  >
).map(([meshName, bodyRegion]) => ({
  meshName,
  bodyRegion,
  label: BODY_REGION_LABELS[bodyRegion],
}));

export const DEFAULT_LOCATION_HINTS: Partial<Record<BodyRegion, string>> = {
  HEAD: 'Região craniofacial',
  NECK: 'Região cervical anterior',
  CHEST: 'Região torácica anterior',
  ABDOMEN: 'Região abdominal anterior',
  BACK: 'Região dorsal',
  LEFT_ARM: 'Membro superior esquerdo',
  RIGHT_ARM: 'Antebraço direito, face anterior',
  RIGHT_FOREARM: 'Antebraço direito, face anterior',
  LEFT_HAND: 'Dorso/palma da mão esquerda',
  RIGHT_HAND: 'Dorso/palma da mão direita',
  LEFT_LEG: 'Membro inferior esquerdo',
  RIGHT_LEG: 'Membro inferior direito',
  LEFT_FOOT: 'Pé esquerdo',
  RIGHT_FOOT: 'Pé direito',
};

export interface SharedSceneMaterials {
  floor: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  stretcherFrame: THREE.MeshStandardMaterial;
  stretcherWheel: THREE.MeshStandardMaterial;
  stretcherMattress: THREE.MeshStandardMaterial;
  stretcherPillow: THREE.MeshStandardMaterial;
  stretcherRail: THREE.MeshStandardMaterial;
  skinBase: THREE.MeshStandardMaterial;
  skinHover: THREE.MeshStandardMaterial;
  skinSelected: THREE.MeshStandardMaterial;
  skinRecorded: THREE.MeshStandardMaterial;
  lesionCore: THREE.MeshStandardMaterial;
  lesionHalo: THREE.MeshStandardMaterial;
}

export interface SharedSceneGeometries {
  floor: THREE.PlaneGeometry;
  wall: THREE.PlaneGeometry;
  stretcherDeck: THREE.BoxGeometry;
  stretcherMattress: THREE.BoxGeometry;
  stretcherPillow: THREE.BoxGeometry;
  stretcherLeg: THREE.CylinderGeometry;
  stretcherWheel: THREE.CylinderGeometry;
  stretcherRailBar: THREE.CylinderGeometry;
  stretcherRailPost: THREE.CylinderGeometry;
  head: THREE.SphereGeometry;
  neck: THREE.CylinderGeometry;
  chest: THREE.BoxGeometry;
  abdomen: THREE.BoxGeometry;
  back: THREE.BoxGeometry;
  armUpper: THREE.CapsuleGeometry;
  armForearm: THREE.CapsuleGeometry;
  hand: THREE.BoxGeometry;
  thigh: THREE.CapsuleGeometry;
  shin: THREE.CapsuleGeometry;
  foot: THREE.BoxGeometry;
  lesionCore: THREE.CylinderGeometry;
  lesionHalo: THREE.RingGeometry;
}

let cachedMaterials: SharedSceneMaterials | null = null;
let cachedGeometries: SharedSceneGeometries | null = null;

export function getSharedSceneMaterials(): SharedSceneMaterials {
  if (!cachedMaterials) {
    cachedMaterials = {
      floor: new THREE.MeshStandardMaterial({
        color: '#e6ecf2',
        roughness: 0.92,
        metalness: 0.02,
      }),
      wall: new THREE.MeshStandardMaterial({
        color: '#f4f7fa',
        roughness: 0.95,
        metalness: 0.0,
      }),
      stretcherFrame: new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.42,
        metalness: 0.65,
      }),
      stretcherWheel: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.7,
        metalness: 0.2,
      }),
      stretcherMattress: new THREE.MeshStandardMaterial({
        color: '#dbeafe',
        roughness: 0.8,
        metalness: 0.04,
      }),
      stretcherPillow: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.85,
        metalness: 0.02,
      }),
      stretcherRail: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.35,
        metalness: 0.7,
      }),
      skinBase: new THREE.MeshStandardMaterial({
        color: '#d9b196',
        roughness: 0.74,
        metalness: 0.04,
      }),
      skinHover: new THREE.MeshStandardMaterial({
        color: '#93c5fd',
        emissive: '#1d4ed8',
        emissiveIntensity: 0.22,
        roughness: 0.6,
        metalness: 0.08,
      }),
      skinSelected: new THREE.MeshStandardMaterial({
        color: '#60a5fa',
        emissive: '#0f3057',
        emissiveIntensity: 0.38,
        roughness: 0.55,
        metalness: 0.1,
      }),
      skinRecorded: new THREE.MeshStandardMaterial({
        color: '#86efac',
        emissive: '#047857',
        emissiveIntensity: 0.2,
        roughness: 0.62,
        metalness: 0.06,
      }),
      lesionCore: new THREE.MeshStandardMaterial({
        color: '#b91c1c',
        emissive: '#7f1d1d',
        emissiveIntensity: 0.28,
        roughness: 0.7,
        metalness: 0.05,
      }),
      lesionHalo: new THREE.MeshStandardMaterial({
        color: '#fca5a5',
        emissive: '#dc2626',
        emissiveIntensity: 0.18,
        roughness: 0.8,
        side: THREE.DoubleSide,
      }),
    };
  }

  return cachedMaterials;
}

export function getSharedSceneGeometries(): SharedSceneGeometries {
  if (!cachedGeometries) {
    cachedGeometries = {
      floor: new THREE.PlaneGeometry(14, 14),
      wall: new THREE.PlaneGeometry(14, 6),
      stretcherDeck: new THREE.BoxGeometry(0.92, 0.06, 2.08),
      stretcherMattress: new THREE.BoxGeometry(0.84, 0.11, 1.98),
      stretcherPillow: new THREE.BoxGeometry(0.46, 0.07, 0.28),
      stretcherLeg: new THREE.CylinderGeometry(0.025, 0.025, 0.68, 12),
      stretcherWheel: new THREE.CylinderGeometry(0.045, 0.045, 0.035, 16),
      stretcherRailBar: new THREE.CylinderGeometry(0.014, 0.014, 0.96, 10),
      stretcherRailPost: new THREE.CylinderGeometry(0.012, 0.012, 0.12, 10),
      head: new THREE.SphereGeometry(0.115, 24, 20),
      neck: new THREE.CylinderGeometry(0.048, 0.055, 0.09, 16),
      chest: new THREE.BoxGeometry(0.36, 0.16, 0.3),
      abdomen: new THREE.BoxGeometry(0.33, 0.15, 0.26),
      back: new THREE.BoxGeometry(0.34, 0.045, 0.54),
      armUpper: new THREE.CapsuleGeometry(0.046, 0.2, 8, 16),
      armForearm: new THREE.CapsuleGeometry(0.039, 0.22, 8, 16),
      hand: new THREE.BoxGeometry(0.07, 0.035, 0.11),
      thigh: new THREE.CapsuleGeometry(0.068, 0.28, 8, 16),
      shin: new THREE.CapsuleGeometry(0.052, 0.3, 8, 16),
      foot: new THREE.BoxGeometry(0.085, 0.15, 0.075),
      lesionCore: new THREE.CylinderGeometry(0.024, 0.028, 0.01, 20),
      lesionHalo: new THREE.RingGeometry(0.026, 0.038, 24),
    };
  }

  return cachedGeometries;
}

/**
 * Descarta todas as geometrias e materiais compartilhados ao desmontar a cena 3D.
 */
export function disposeSharedSceneResources(): void {
  if (cachedGeometries) {
    for (const geometry of Object.values(cachedGeometries) as THREE.BufferGeometry[]) {
      geometry.dispose();
    }
    cachedGeometries = null;
  }

  if (cachedMaterials) {
    for (const material of Object.values(cachedMaterials) as THREE.Material[]) {
      material.dispose();
    }
    cachedMaterials = null;
  }
}

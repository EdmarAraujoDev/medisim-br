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

function createScaledLatheGeometry(
  profile: Array<[number, number]>,
  segments: number,
  scaleX: number,
  scaleY: number,
  scaleZ: number,
): THREE.LatheGeometry {
  const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geometry = new THREE.LatheGeometry(points, segments);
  geometry.scale(scaleX, scaleY, scaleZ);
  geometry.computeVertexNormals();
  return geometry;
}

export interface SharedSceneMaterials {
  floor: THREE.MeshStandardMaterial;
  floorGridAccent: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  wallHeadboard: THREE.MeshStandardMaterial;
  stretcherFrame: THREE.MeshStandardMaterial;
  stretcherWheel: THREE.MeshStandardMaterial;
  stretcherMattress: THREE.MeshStandardMaterial;
  stretcherPillow: THREE.MeshStandardMaterial;
  stretcherRail: THREE.MeshStandardMaterial;
  hospitalSheet: THREE.MeshStandardMaterial;
  patientShorts: THREE.MeshStandardMaterial;
  skinBase: THREE.MeshStandardMaterial;
  skinHover: THREE.MeshStandardMaterial;
  skinSelected: THREE.MeshStandardMaterial;
  skinRecorded: THREE.MeshStandardMaterial;
  hairDark: THREE.MeshStandardMaterial;
  lesionCore: THREE.MeshStandardMaterial;
  lesionHalo: THREE.MeshStandardMaterial;
  cartRed: THREE.MeshStandardMaterial;
  cartRedDrawer: THREE.MeshStandardMaterial;
  cartWhite: THREE.MeshStandardMaterial;
  chromeMetal: THREE.MeshStandardMaterial;
  oxygenBlue: THREE.MeshStandardMaterial;
  oxygenMaskTint: THREE.MeshStandardMaterial;
  screenDark: THREE.MeshStandardMaterial;
  screenTeal: THREE.MeshStandardMaterial;
  bpCuffNavy: THREE.MeshStandardMaterial;
  ivBagFluid: THREE.MeshStandardMaterial;
}

export interface SharedSceneGeometries {
  floor: THREE.PlaneGeometry;
  floorAccent: THREE.RingGeometry;
  wall: THREE.PlaneGeometry;
  wallHeadboard: THREE.BoxGeometry;
  stretcherDeckLower: THREE.BoxGeometry;
  stretcherDeckBackrest: THREE.BoxGeometry;
  stretcherMattressLower: THREE.BoxGeometry;
  stretcherMattressBackrest: THREE.BoxGeometry;
  stretcherPillow: THREE.CapsuleGeometry;
  stretcherLeg: THREE.CylinderGeometry;
  stretcherWheel: THREE.CylinderGeometry;
  stretcherRailBar: THREE.CylinderGeometry;
  stretcherRailPost: THREE.CylinderGeometry;
  head: THREE.SphereGeometry;
  headNose: THREE.CapsuleGeometry;
  headHairCap: THREE.SphereGeometry;
  neck: THREE.CylinderGeometry;
  chest: THREE.LatheGeometry;
  shoulder: THREE.SphereGeometry;
  abdomen: THREE.LatheGeometry;
  pelvis: THREE.LatheGeometry;
  back: THREE.CapsuleGeometry;
  armUpper: THREE.CapsuleGeometry;
  armForearm: THREE.CapsuleGeometry;
  handPalm: THREE.SphereGeometry;
  thigh: THREE.CapsuleGeometry;
  shin: THREE.CapsuleGeometry;
  foot: THREE.CapsuleGeometry;
  lesionCore: THREE.CylinderGeometry;
  lesionHalo: THREE.RingGeometry;
  // Sala e equipamentos
  cartBody: THREE.BoxGeometry;
  cartDrawer: THREE.BoxGeometry;
  cartTopTray: THREE.BoxGeometry;
  cartHandle: THREE.CylinderGeometry;
  imagingColumn: THREE.CylinderGeometry;
  imagingConsole: THREE.BoxGeometry;
  imagingScreen: THREE.BoxGeometry;
  ecgBody: THREE.BoxGeometry;
  ecgScreen: THREE.PlaneGeometry;
  gasColumn: THREE.BoxGeometry;
  gasGauge: THREE.CylinderGeometry;
  auxTableTop: THREE.BoxGeometry;
  auxTableTray: THREE.BoxGeometry;
  auxTablePole: THREE.CylinderGeometry;
  auxTableBase: THREE.CylinderGeometry;
  stethoscopeTube: THREE.TorusGeometry;
  stethoscopeHead: THREE.CylinderGeometry;
  bpCuff: THREE.CylinderGeometry;
  oximeterBox: THREE.BoxGeometry;
  oximeterClip: THREE.BoxGeometry;
  oxygenMaskCone: THREE.ConeGeometry;
  oxygenTube: THREE.CylinderGeometry;
  ivPole: THREE.CylinderGeometry;
  ivBag: THREE.CapsuleGeometry;
  ivPatch: THREE.BoxGeometry;
}

let cachedMaterials: SharedSceneMaterials | null = null;
let cachedGeometries: SharedSceneGeometries | null = null;

export function getSharedSceneMaterials(): SharedSceneMaterials {
  if (!cachedMaterials) {
    cachedMaterials = {
      floor: new THREE.MeshStandardMaterial({
        color: '#dde5ee',
        roughness: 0.78,
        metalness: 0.02,
      }),
      floorGridAccent: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.85,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
      wall: new THREE.MeshStandardMaterial({
        color: '#eff4f9',
        roughness: 0.9,
        metalness: 0.0,
      }),
      wallHeadboard: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.35,
        metalness: 0.05,
      }),
      stretcherFrame: new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.25,
        metalness: 0.85,
      }),
      stretcherWheel: new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.35,
        metalness: 0.05,
      }),
      stretcherMattress: new THREE.MeshStandardMaterial({
        color: '#dbeafe',
        roughness: 0.9,
        metalness: 0,
      }),
      stretcherPillow: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.9,
        metalness: 0,
      }),
      stretcherRail: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.25,
        metalness: 0.85,
      }),
      hospitalSheet: new THREE.MeshStandardMaterial({
        color: '#e0f2fe',
        roughness: 0.9,
        metalness: 0,
      }),
      patientShorts: new THREE.MeshStandardMaterial({
        color: '#2563eb',
        roughness: 0.9,
        metalness: 0,
      }),
      skinBase: new THREE.MeshStandardMaterial({
        color: '#d8ab8e',
        roughness: 0.68,
        metalness: 0.02,
      }),
      skinHover: new THREE.MeshStandardMaterial({
        color: '#93c5fd',
        emissive: '#1d4ed8',
        emissiveIntensity: 0.24,
        roughness: 0.58,
        metalness: 0.05,
      }),
      skinSelected: new THREE.MeshStandardMaterial({
        color: '#60a5fa',
        emissive: '#0f3057',
        emissiveIntensity: 0.38,
        roughness: 0.52,
        metalness: 0.05,
      }),
      skinRecorded: new THREE.MeshStandardMaterial({
        color: '#86efac',
        emissive: '#047857',
        emissiveIntensity: 0.22,
        roughness: 0.6,
        metalness: 0.05,
      }),
      hairDark: new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.9,
        metalness: 0,
      }),
      lesionCore: new THREE.MeshStandardMaterial({
        color: '#b91c1c',
        emissive: '#7f1d1d',
        emissiveIntensity: 0.32,
        roughness: 0.65,
        metalness: 0.02,
      }),
      lesionHalo: new THREE.MeshStandardMaterial({
        color: '#fca5a5',
        emissive: '#dc2626',
        emissiveIntensity: 0.2,
        roughness: 0.78,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
      cartRed: new THREE.MeshStandardMaterial({
        color: '#dc2626',
        roughness: 0.35,
        metalness: 0.05,
      }),
      cartRedDrawer: new THREE.MeshStandardMaterial({
        color: '#b91c1c',
        roughness: 0.35,
        metalness: 0.05,
      }),
      cartWhite: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.35,
        metalness: 0.05,
      }),
      chromeMetal: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.25,
        metalness: 0.85,
      }),
      oxygenBlue: new THREE.MeshStandardMaterial({
        color: '#0284c7',
        roughness: 0.35,
        metalness: 0.05,
      }),
      oxygenMaskTint: new THREE.MeshStandardMaterial({
        color: '#7dd3fc',
        roughness: 0.25,
        metalness: 0.05,
        transparent: true,
        opacity: 0.62,
      }),
      screenDark: new THREE.MeshStandardMaterial({
        color: '#0f172a',
        roughness: 0.35,
        metalness: 0.05,
      }),
      screenTeal: new THREE.MeshStandardMaterial({
        color: '#0e7490',
        emissive: '#06b6d4',
        emissiveIntensity: 0.32,
        roughness: 0.35,
        metalness: 0.05,
      }),
      bpCuffNavy: new THREE.MeshStandardMaterial({
        color: '#1e3a8a',
        roughness: 0.9,
        metalness: 0,
      }),
      ivBagFluid: new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        roughness: 0.35,
        metalness: 0.05,
        transparent: true,
        opacity: 0.78,
      }),
    };
  }

  return cachedMaterials;
}

export function getSharedSceneGeometries(): SharedSceneGeometries {
  if (!cachedGeometries) {
    // Perfis anatômicos suaves usando LatheGeometry (sem aspecto de blocos brutos)
    const chestLathe = createScaledLatheGeometry(
      [
        [0.01, -0.155],
        [0.145, -0.145],
        [0.165, -0.05],
        [0.18, 0.07],
        [0.162, 0.14],
        [0.08, 0.165],
        [0.01, 0.17],
      ],
      24,
      1.12,
      1,
      0.56,
    );
    chestLathe.rotateX(Math.PI / 2);

    const abdomenLathe = createScaledLatheGeometry(
      [
        [0.01, -0.135],
        [0.148, -0.125],
        [0.152, 0.0],
        [0.148, 0.11],
        [0.01, 0.13],
      ],
      24,
      1.04,
      1,
      0.54,
    );
    abdomenLathe.rotateX(Math.PI / 2);

    const pelvisLathe = createScaledLatheGeometry(
      [
        [0.01, -0.095],
        [0.152, -0.08],
        [0.164, 0.01],
        [0.145, 0.085],
        [0.01, 0.095],
      ],
      22,
      1.06,
      1,
      0.58,
    );
    pelvisLathe.rotateX(Math.PI / 2);

    const headGeo = new THREE.SphereGeometry(0.108, 28, 22);
    headGeo.scale(0.92, 1.0, 1.14);

    const hairGeo = new THREE.SphereGeometry(
      0.111,
      24,
      16,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.56,
    );
    hairGeo.scale(0.93, 0.96, 1.12);

    const handGeo = new THREE.SphereGeometry(0.038, 16, 14);
    handGeo.scale(0.9, 0.52, 1.45);

    const footGeo = new THREE.CapsuleGeometry(0.038, 0.11, 8, 16);

    cachedGeometries = {
      floor: new THREE.PlaneGeometry(16, 16),
      floorAccent: new THREE.RingGeometry(1.55, 1.62, 48),
      wall: new THREE.PlaneGeometry(16, 6.5),
      wallHeadboard: new THREE.BoxGeometry(3.8, 0.24, 0.08),
      stretcherDeckLower: new THREE.BoxGeometry(0.9, 0.055, 1.24),
      stretcherDeckBackrest: new THREE.BoxGeometry(0.9, 0.055, 0.84),
      stretcherMattressLower: new THREE.BoxGeometry(0.84, 0.11, 1.18),
      stretcherMattressBackrest: new THREE.BoxGeometry(0.84, 0.11, 0.8),
      stretcherPillow: new THREE.CapsuleGeometry(0.055, 0.34, 8, 16),
      stretcherLeg: new THREE.CylinderGeometry(0.025, 0.025, 0.68, 12),
      stretcherWheel: new THREE.CylinderGeometry(0.045, 0.045, 0.035, 16),
      stretcherRailBar: new THREE.CylinderGeometry(0.014, 0.014, 0.96, 10),
      stretcherRailPost: new THREE.CylinderGeometry(0.012, 0.012, 0.12, 10),
      head: headGeo,
      headNose: new THREE.CapsuleGeometry(0.013, 0.028, 6, 10),
      headHairCap: hairGeo,
      neck: new THREE.CylinderGeometry(0.046, 0.054, 0.1, 20),
      chest: chestLathe,
      shoulder: new THREE.SphereGeometry(0.056, 16, 14),
      abdomen: abdomenLathe,
      pelvis: pelvisLathe,
      back: new THREE.CapsuleGeometry(0.085, 0.32, 10, 18),
      armUpper: new THREE.CapsuleGeometry(0.045, 0.2, 10, 18),
      armForearm: new THREE.CapsuleGeometry(0.037, 0.22, 10, 18),
      handPalm: handGeo,
      thigh: new THREE.CapsuleGeometry(0.068, 0.29, 10, 18),
      shin: new THREE.CapsuleGeometry(0.05, 0.31, 10, 18),
      foot: footGeo,
      lesionCore: new THREE.CylinderGeometry(0.023, 0.027, 0.009, 22),
      lesionHalo: new THREE.RingGeometry(0.026, 0.039, 24),
      // Sala & equipamentos
      cartBody: new THREE.BoxGeometry(0.56, 0.84, 0.44),
      cartDrawer: new THREE.BoxGeometry(0.48, 0.12, 0.02),
      cartTopTray: new THREE.BoxGeometry(0.58, 0.035, 0.46),
      cartHandle: new THREE.CylinderGeometry(0.012, 0.012, 0.4, 10),
      imagingColumn: new THREE.CylinderGeometry(0.045, 0.055, 1.05, 14),
      imagingConsole: new THREE.BoxGeometry(0.44, 0.1, 0.36),
      imagingScreen: new THREE.BoxGeometry(0.42, 0.3, 0.035),
      ecgBody: new THREE.BoxGeometry(0.3, 0.08, 0.22),
      ecgScreen: new THREE.PlaneGeometry(0.18, 0.08),
      gasColumn: new THREE.BoxGeometry(0.18, 1.6, 0.12),
      gasGauge: new THREE.CylinderGeometry(0.028, 0.028, 0.03, 16),
      auxTableTop: new THREE.BoxGeometry(0.52, 0.03, 0.36),
      auxTableTray: new THREE.BoxGeometry(0.24, 0.02, 0.16),
      auxTablePole: new THREE.CylinderGeometry(0.02, 0.024, 0.78, 12),
      auxTableBase: new THREE.CylinderGeometry(0.16, 0.18, 0.03, 18),
      stethoscopeTube: new THREE.TorusGeometry(0.075, 0.007, 8, 24, Math.PI * 1.45),
      stethoscopeHead: new THREE.CylinderGeometry(0.022, 0.022, 0.014, 16),
      bpCuff: new THREE.CylinderGeometry(0.048, 0.048, 0.095, 16),
      oximeterBox: new THREE.BoxGeometry(0.13, 0.05, 0.09),
      oximeterClip: new THREE.BoxGeometry(0.03, 0.022, 0.045),
      oxygenMaskCone: new THREE.ConeGeometry(0.044, 0.06, 16, 1, true),
      oxygenTube: new THREE.CylinderGeometry(0.005, 0.005, 0.42, 8),
      ivPole: new THREE.CylinderGeometry(0.012, 0.016, 1.75, 10),
      ivBag: new THREE.CapsuleGeometry(0.042, 0.11, 8, 14),
      ivPatch: new THREE.BoxGeometry(0.032, 0.008, 0.038),
    };
  }

  return cachedGeometries;
}

/**
 * Descarta todas as geometrias e materiais compartilhados ao desmontar a cena 3D.
 */
export function disposeSharedSceneResources(): void {
  if (cachedGeometries) {
    for (const geometry of Object.values(
      cachedGeometries,
    ) as THREE.BufferGeometry[]) {
      geometry.dispose();
    }
    cachedGeometries = null;
  }

  if (cachedMaterials) {
    for (const material of Object.values(
      cachedMaterials,
    ) as THREE.Material[]) {
      material.dispose();
    }
    cachedMaterials = null;
  }
}

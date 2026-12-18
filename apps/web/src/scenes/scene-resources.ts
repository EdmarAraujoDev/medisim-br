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
  gownCloth: THREE.MeshStandardMaterial;
  patientShorts: THREE.MeshStandardMaterial;
  skinBase: THREE.MeshStandardMaterial;
  skinHover: THREE.MeshStandardMaterial;
  skinSelected: THREE.MeshStandardMaterial;
  skinRecorded: THREE.MeshStandardMaterial;
  hairMale: THREE.MeshStandardMaterial;
  hairFemale: THREE.MeshStandardMaterial;
  eyeWhite: THREE.MeshStandardMaterial;
  eyeIris: THREE.MeshStandardMaterial;
  lipTint: THREE.MeshStandardMaterial;
  lesionCore: THREE.MeshStandardMaterial;
  lesionHalo: THREE.MeshStandardMaterial;
  cartRed: THREE.MeshStandardMaterial;
  cartRedDrawer: THREE.MeshStandardMaterial;
  cartWhite: THREE.MeshStandardMaterial;
  chromeMetal: THREE.MeshStandardMaterial;
  oxygenBlue: THREE.MeshStandardMaterial;
  oxygenGreen: THREE.MeshStandardMaterial;
  oxygenMaskPhysical: THREE.MeshPhysicalMaterial;
  screenDark: THREE.MeshStandardMaterial;
  screenTeal: THREE.MeshStandardMaterial;
  bpCuffNavy: THREE.MeshStandardMaterial;
  ivBagFluid: THREE.MeshPhysicalMaterial;
  capPurple: THREE.MeshStandardMaterial;
  capYellow: THREE.MeshStandardMaterial;
  capBlue: THREE.MeshStandardMaterial;
  capRed: THREE.MeshStandardMaterial;
  glassClear: THREE.MeshPhysicalMaterial;
  descarpackYellow: THREE.MeshStandardMaterial;
  gloveBoxTeal: THREE.MeshStandardMaterial;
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
  // Anatomia detalhada M/F
  head: THREE.SphereGeometry;
  jawMale: THREE.SphereGeometry;
  jawFemale: THREE.SphereGeometry;
  headNose: THREE.CapsuleGeometry;
  ear: THREE.SphereGeometry;
  brow: THREE.CapsuleGeometry;
  eyeWhite: THREE.SphereGeometry;
  eyeIris: THREE.SphereGeometry;
  mouth: THREE.CapsuleGeometry;
  hairMaleCrown: THREE.SphereGeometry;
  hairMaleBack: THREE.SphereGeometry;
  hairFemaleCrown: THREE.SphereGeometry;
  hairFemaleBack: THREE.SphereGeometry;
  hairFemaleBun: THREE.SphereGeometry;
  neck: THREE.CylinderGeometry;
  clavicle: THREE.CapsuleGeometry;
  chestMale: THREE.LatheGeometry;
  chestFemale: THREE.LatheGeometry;
  bustPart: THREE.SphereGeometry;
  gownOverlay: THREE.LatheGeometry;
  shoulder: THREE.SphereGeometry;
  jointSphere: THREE.SphereGeometry;
  abdomenMale: THREE.LatheGeometry;
  abdomenFemale: THREE.LatheGeometry;
  pelvisMale: THREE.LatheGeometry;
  pelvisFemale: THREE.LatheGeometry;
  back: THREE.CapsuleGeometry;
  armUpper: THREE.CapsuleGeometry;
  armForearm: THREE.CapsuleGeometry;
  handPalm: THREE.SphereGeometry;
  finger: THREE.CapsuleGeometry;
  thigh: THREE.CapsuleGeometry;
  shin: THREE.CapsuleGeometry;
  foot: THREE.CapsuleGeometry;
  lesionCore: THREE.CylinderGeometry;
  lesionHalo: THREE.RingGeometry;
  // Sala e maquinário
  cartBody: THREE.BoxGeometry;
  cartDrawer: THREE.BoxGeometry;
  cartTopTray: THREE.BoxGeometry;
  cartHandle: THREE.CylinderGeometry;
  imagingColumn: THREE.CylinderGeometry;
  imagingConsole: THREE.BoxGeometry;
  imagingScreen: THREE.BoxGeometry;
  imagingDisplayPlane: THREE.PlaneGeometry;
  wallAuxFrame: THREE.BoxGeometry;
  wallAuxPlane: THREE.PlaneGeometry;
  ecgBody: THREE.BoxGeometry;
  ecgScreen: THREE.PlaneGeometry;
  gasColumn: THREE.BoxGeometry;
  gasGauge: THREE.CylinderGeometry;
  oxygenCylinder: THREE.CapsuleGeometry;
  auxTableTop: THREE.BoxGeometry;
  auxTableTray: THREE.BoxGeometry;
  auxTablePole: THREE.CylinderGeometry;
  auxTableBase: THREE.CylinderGeometry;
  stethoscopeTube: THREE.TorusGeometry;
  stethoscopeHead: THREE.CylinderGeometry;
  bpCuff: THREE.CylinderGeometry;
  oximeterBox: THREE.BoxGeometry;
  oximeterClip: THREE.BoxGeometry;
  thermometerBody: THREE.CapsuleGeometry;
  defibBody: THREE.BoxGeometry;
  defibPaddle: THREE.BoxGeometry;
  infusionPump: THREE.BoxGeometry;
  suctionCanister: THREE.CylinderGeometry;
  // Máscara O2 anatômica + tubo
  oxygenMaskShell: THREE.LatheGeometry;
  oxygenMaskClip: THREE.TorusGeometry;
  oxygenElasticStrap: THREE.TorusGeometry;
  oxygenMaskTube: THREE.TubeGeometry;
  oxygenTube: THREE.CylinderGeometry;
  ivPole: THREE.CylinderGeometry;
  ivBag: THREE.CapsuleGeometry;
  ivPatch: THREE.BoxGeometry;
  // Objetos das mesas (Exames e Medicação/Intervenção)
  glucometerBody: THREE.BoxGeometry;
  glucometerStrip: THREE.BoxGeometry;
  tubeRack: THREE.BoxGeometry;
  bloodTube: THREE.CylinderGeometry;
  bloodTubeCap: THREE.CylinderGeometry;
  syringeBody: THREE.CylinderGeometry;
  syringePlunger: THREE.CylinderGeometry;
  urineCup: THREE.CylinderGeometry;
  urineCap: THREE.CylinderGeometry;
  xrayCassette: THREE.BoxGeometry;
  ultrasoundProbe: THREE.CapsuleGeometry;
  ecgElectrode: THREE.CylinderGeometry;
  vialBottle: THREE.CylinderGeometry;
  vialCap: THREE.CylinderGeometry;
  blisterPack: THREE.BoxGeometry;
  antisepticBottle: THREE.CylinderGeometry;
  cottonBall: THREE.SphereGeometry;
  gloveBox: THREE.BoxGeometry;
  tapeRoll: THREE.TorusGeometry;
  gauzePad: THREE.BoxGeometry;
  descarpackBox: THREE.BoxGeometry;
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
        color: '#bae6fd',
        roughness: 0.9,
        metalness: 0,
      }),
      gownCloth: new THREE.MeshStandardMaterial({
        color: '#93c5fd',
        roughness: 0.9,
        metalness: 0,
      }),
      patientShorts: new THREE.MeshStandardMaterial({
        color: '#1d4ed8',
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
      hairMale: new THREE.MeshStandardMaterial({
        color: '#293241',
        roughness: 0.9,
        metalness: 0,
      }),
      hairFemale: new THREE.MeshStandardMaterial({
        color: '#3b2820',
        roughness: 0.88,
        metalness: 0,
      }),
      eyeWhite: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.3,
        metalness: 0,
      }),
      eyeIris: new THREE.MeshStandardMaterial({
        color: '#33251d',
        roughness: 0.25,
        metalness: 0.05,
      }),
      lipTint: new THREE.MeshStandardMaterial({
        color: '#b8766a',
        roughness: 0.72,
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
      oxygenGreen: new THREE.MeshStandardMaterial({
        color: '#16a34a',
        roughness: 0.35,
        metalness: 0.05,
      }),
      oxygenMaskPhysical: new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        roughness: 0.18,
        metalness: 0,
        transparent: true,
        opacity: 0.56,
        transmission: 0.28,
        thickness: 0.02,
        side: THREE.DoubleSide,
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
      ivBagFluid: new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        roughness: 0.2,
        metalness: 0,
        transparent: true,
        opacity: 0.72,
      }),
      capPurple: new THREE.MeshStandardMaterial({
        color: '#7e22ce',
        roughness: 0.35,
        metalness: 0.05,
      }),
      capYellow: new THREE.MeshStandardMaterial({
        color: '#eab308',
        roughness: 0.35,
        metalness: 0.05,
      }),
      capBlue: new THREE.MeshStandardMaterial({
        color: '#2563eb',
        roughness: 0.35,
        metalness: 0.05,
      }),
      capRed: new THREE.MeshStandardMaterial({
        color: '#dc2626',
        roughness: 0.35,
        metalness: 0.05,
      }),
      glassClear: new THREE.MeshPhysicalMaterial({
        color: '#e2e8f0',
        roughness: 0.15,
        metalness: 0,
        transparent: true,
        opacity: 0.65,
      }),
      descarpackYellow: new THREE.MeshStandardMaterial({
        color: '#facc15',
        roughness: 0.35,
        metalness: 0.05,
      }),
      gloveBoxTeal: new THREE.MeshStandardMaterial({
        color: '#0d9488',
        roughness: 0.45,
        metalness: 0.02,
      }),
    };
  }

  return cachedMaterials;
}

export function getSharedSceneGeometries(): SharedSceneGeometries {
  if (!cachedGeometries) {
    // Troncos anatômicos M e F (LatheGeometry)
    const chestMale = createScaledLatheGeometry(
      [
        [0.01, -0.155],
        [0.15, -0.145],
        [0.172, -0.04],
        [0.19, 0.075],
        [0.17, 0.145],
        [0.085, 0.168],
        [0.01, 0.172],
      ],
      28,
      1.16,
      1,
      0.56,
    );
    chestMale.rotateX(Math.PI / 2);

    const chestFemale = createScaledLatheGeometry(
      [
        [0.01, -0.15],
        [0.132, -0.14],
        [0.148, -0.04],
        [0.162, 0.07],
        [0.146, 0.14],
        [0.075, 0.162],
        [0.01, 0.166],
      ],
      28,
      1.04,
      1,
      0.54,
    );
    chestFemale.rotateX(Math.PI / 2);

    const abdomenMale = createScaledLatheGeometry(
      [
        [0.01, -0.135],
        [0.15, -0.125],
        [0.152, 0.0],
        [0.148, 0.11],
        [0.01, 0.13],
      ],
      26,
      1.04,
      1,
      0.54,
    );
    abdomenMale.rotateX(Math.PI / 2);

    const abdomenFemale = createScaledLatheGeometry(
      [
        [0.01, -0.13],
        [0.136, -0.12],
        [0.126, 0.0],
        [0.132, 0.105],
        [0.01, 0.125],
      ],
      26,
      0.98,
      1,
      0.52,
    );
    abdomenFemale.rotateX(Math.PI / 2);

    const pelvisMale = createScaledLatheGeometry(
      [
        [0.01, -0.095],
        [0.15, -0.08],
        [0.16, 0.01],
        [0.145, 0.085],
        [0.01, 0.095],
      ],
      24,
      1.05,
      1,
      0.57,
    );
    pelvisMale.rotateX(Math.PI / 2);

    const pelvisFemale = createScaledLatheGeometry(
      [
        [0.01, -0.095],
        [0.16, -0.08],
        [0.175, 0.01],
        [0.145, 0.085],
        [0.01, 0.095],
      ],
      24,
      1.12,
      1,
      0.58,
    );
    pelvisFemale.rotateX(Math.PI / 2);

    const gownOverlay = createScaledLatheGeometry(
      [
        [0.01, -0.155],
        [0.156, -0.145],
        [0.168, 0.0],
        [0.174, 0.12],
        [0.09, 0.16],
        [0.01, 0.165],
      ],
      24,
      1.08,
      1,
      0.58,
    );
    gownOverlay.rotateX(Math.PI / 2);

    const headGeo = new THREE.SphereGeometry(0.102, 32, 24);
    headGeo.scale(0.9, 0.96, 1.12);

    const jawMale = new THREE.SphereGeometry(0.068, 22, 16);
    jawMale.scale(0.94, 0.72, 0.95);

    const jawFemale = new THREE.SphereGeometry(0.06, 22, 16);
    jawFemale.scale(0.84, 0.68, 0.92);

    // Calota craniana posterior para cabelo sem invadir o rosto (y <= 0.005 em coord local)
    const hairCrownGeo = new THREE.SphereGeometry(
      0.106,
      28,
      18,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.44,
    );
    hairCrownGeo.scale(0.92, 0.96, 1.1);

    const hairBackGeo = new THREE.SphereGeometry(0.094, 24, 16);
    hairBackGeo.scale(0.92, 0.78, 0.9);

    const handGeo = new THREE.SphereGeometry(0.036, 18, 14);
    handGeo.scale(0.92, 0.46, 1.28);

    const footGeo = new THREE.CapsuleGeometry(0.036, 0.11, 10, 18);

    // Máscara de oxigênio anatômica + tubo curvo até a coluna de gases
    const oxygenMaskShell = createScaledLatheGeometry(
      [
        [0.005, 0.0],
        [0.022, 0.01],
        [0.036, 0.032],
        [0.042, 0.058],
      ],
      24,
      0.88,
      1,
      1.18,
    );

    const tubeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.028, 0.018, 0.015),
      new THREE.Vector3(-0.14, -0.02, 0.04),
      new THREE.Vector3(-0.34, -0.1, -0.12),
      new THREE.Vector3(-0.72, -0.05, -0.58),
    ]);
    const oxygenMaskTube = new THREE.TubeGeometry(tubeCurve, 24, 0.0045, 8, false);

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
      jawMale,
      jawFemale,
      headNose: new THREE.CapsuleGeometry(0.011, 0.025, 6, 12),
      ear: new THREE.SphereGeometry(0.018, 12, 10),
      brow: new THREE.CapsuleGeometry(0.004, 0.022, 4, 8),
      eyeWhite: new THREE.SphereGeometry(0.011, 12, 10),
      eyeIris: new THREE.SphereGeometry(0.006, 10, 8),
      mouth: new THREE.CapsuleGeometry(0.005, 0.024, 4, 8),
      hairMaleCrown: hairCrownGeo,
      hairMaleBack: hairBackGeo,
      hairFemaleCrown: hairCrownGeo,
      hairFemaleBack: hairBackGeo,
      hairFemaleBun: new THREE.SphereGeometry(0.042, 18, 14),
      neck: new THREE.CylinderGeometry(0.045, 0.054, 0.105, 22),
      clavicle: new THREE.CapsuleGeometry(0.014, 0.14, 6, 10),
      chestMale,
      chestFemale,
      bustPart: new THREE.SphereGeometry(0.068, 20, 16),
      gownOverlay,
      shoulder: new THREE.SphereGeometry(0.054, 18, 14),
      jointSphere: new THREE.SphereGeometry(0.038, 14, 12),
      abdomenMale,
      abdomenFemale,
      pelvisMale,
      pelvisFemale,
      back: new THREE.CapsuleGeometry(0.085, 0.32, 10, 18),
      armUpper: new THREE.CapsuleGeometry(0.044, 0.2, 10, 18),
      armForearm: new THREE.CapsuleGeometry(0.036, 0.22, 10, 18),
      handPalm: handGeo,
      finger: new THREE.CapsuleGeometry(0.0065, 0.032, 4, 8),
      thigh: new THREE.CapsuleGeometry(0.068, 0.29, 10, 18),
      shin: new THREE.CapsuleGeometry(0.05, 0.31, 10, 18),
      foot: footGeo,
      lesionCore: new THREE.CylinderGeometry(0.023, 0.027, 0.009, 22),
      lesionHalo: new THREE.RingGeometry(0.026, 0.039, 24),
      // Sala & maquinário
      cartBody: new THREE.BoxGeometry(0.62, 0.84, 0.48),
      cartDrawer: new THREE.BoxGeometry(0.54, 0.12, 0.02),
      cartTopTray: new THREE.BoxGeometry(0.64, 0.035, 0.5),
      cartHandle: new THREE.CylinderGeometry(0.012, 0.012, 0.42, 10),
      imagingColumn: new THREE.CylinderGeometry(0.045, 0.055, 1.05, 14),
      imagingConsole: new THREE.BoxGeometry(0.46, 0.1, 0.38),
      imagingScreen: new THREE.BoxGeometry(0.48, 0.34, 0.035),
      imagingDisplayPlane: new THREE.PlaneGeometry(0.43, 0.29),
      wallAuxFrame: new THREE.BoxGeometry(0.74, 0.52, 0.04),
      wallAuxPlane: new THREE.PlaneGeometry(0.66, 0.44),
      ecgBody: new THREE.BoxGeometry(0.26, 0.075, 0.2),
      ecgScreen: new THREE.PlaneGeometry(0.16, 0.07),
      gasColumn: new THREE.BoxGeometry(0.2, 1.6, 0.12),
      gasGauge: new THREE.CylinderGeometry(0.028, 0.028, 0.03, 16),
      oxygenCylinder: new THREE.CapsuleGeometry(0.075, 0.72, 10, 16),
      auxTableTop: new THREE.BoxGeometry(0.66, 0.03, 0.44),
      auxTableTray: new THREE.BoxGeometry(0.32, 0.022, 0.22),
      auxTablePole: new THREE.CylinderGeometry(0.02, 0.024, 0.78, 12),
      auxTableBase: new THREE.CylinderGeometry(0.18, 0.2, 0.03, 18),
      stethoscopeTube: new THREE.TorusGeometry(0.075, 0.007, 8, 24, Math.PI * 1.45),
      stethoscopeHead: new THREE.CylinderGeometry(0.022, 0.022, 0.014, 16),
      bpCuff: new THREE.CylinderGeometry(0.048, 0.048, 0.095, 16),
      oximeterBox: new THREE.BoxGeometry(0.12, 0.045, 0.085),
      oximeterClip: new THREE.BoxGeometry(0.03, 0.022, 0.045),
      thermometerBody: new THREE.CapsuleGeometry(0.01, 0.09, 6, 10),
      defibBody: new THREE.BoxGeometry(0.28, 0.2, 0.22),
      defibPaddle: new THREE.BoxGeometry(0.075, 0.04, 0.11),
      infusionPump: new THREE.BoxGeometry(0.18, 0.13, 0.12),
      suctionCanister: new THREE.CylinderGeometry(0.06, 0.065, 0.22, 16),
      oxygenMaskShell,
      oxygenMaskClip: new THREE.TorusGeometry(0.016, 0.0025, 6, 14, Math.PI),
      oxygenElasticStrap: new THREE.TorusGeometry(0.104, 0.003, 6, 28),
      oxygenMaskTube,
      oxygenTube: new THREE.CylinderGeometry(0.005, 0.005, 0.42, 8),
      ivPole: new THREE.CylinderGeometry(0.012, 0.016, 1.75, 10),
      ivBag: new THREE.CapsuleGeometry(0.042, 0.11, 8, 14),
      ivPatch: new THREE.BoxGeometry(0.032, 0.008, 0.038),
      // Objetos de exame (mesa vermelha)
      glucometerBody: new THREE.BoxGeometry(0.065, 0.018, 0.095),
      glucometerStrip: new THREE.BoxGeometry(0.012, 0.004, 0.032),
      tubeRack: new THREE.BoxGeometry(0.11, 0.035, 0.055),
      bloodTube: new THREE.CylinderGeometry(0.008, 0.008, 0.065, 12),
      bloodTubeCap: new THREE.CylinderGeometry(0.009, 0.009, 0.014, 12),
      syringeBody: new THREE.CylinderGeometry(0.009, 0.009, 0.075, 12),
      syringePlunger: new THREE.CylinderGeometry(0.004, 0.004, 0.045, 8),
      urineCup: new THREE.CylinderGeometry(0.025, 0.021, 0.058, 16),
      urineCap: new THREE.CylinderGeometry(0.027, 0.027, 0.012, 16),
      xrayCassette: new THREE.BoxGeometry(0.18, 0.016, 0.22),
      ultrasoundProbe: new THREE.CapsuleGeometry(0.018, 0.07, 8, 12),
      ecgElectrode: new THREE.CylinderGeometry(0.013, 0.013, 0.007, 14),
      // Objetos de medicação e intervenção (mesa auxiliar)
      vialBottle: new THREE.CylinderGeometry(0.014, 0.014, 0.046, 14),
      vialCap: new THREE.CylinderGeometry(0.01, 0.01, 0.01, 14),
      blisterPack: new THREE.BoxGeometry(0.065, 0.008, 0.042),
      antisepticBottle: new THREE.CylinderGeometry(0.024, 0.026, 0.095, 14),
      cottonBall: new THREE.SphereGeometry(0.013, 10, 8),
      gloveBox: new THREE.BoxGeometry(0.14, 0.06, 0.085),
      tapeRoll: new THREE.TorusGeometry(0.022, 0.009, 8, 18),
      gauzePad: new THREE.BoxGeometry(0.06, 0.012, 0.06),
      descarpackBox: new THREE.BoxGeometry(0.12, 0.16, 0.1),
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

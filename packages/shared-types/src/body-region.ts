/**
 * Regiões anatômicas externas suportadas pelo modelo humanoide 3D na V1.
 * Cada identificador corresponde diretamente a uma malha selecionável na cena 3D.
 */
export const BODY_REGIONS = [
  'HEAD',
  'NECK',
  'TORSO',
  'CHEST',
  'ABDOMEN',
  'BACK',
  'LEFT_ARM',
  'RIGHT_ARM',
  'LEFT_FOREARM',
  'RIGHT_FOREARM',
  'LEFT_HAND',
  'RIGHT_HAND',
  'LEFT_THIGH',
  'RIGHT_THIGH',
  'LEFT_LEG',
  'RIGHT_LEG',
  'LEFT_FOOT',
  'RIGHT_FOOT',
] as const;

export type BodyRegion = (typeof BODY_REGIONS)[number];

/** Rótulos em Português Brasileiro (pt-BR) para cada região anatômica. */
export const BODY_REGION_LABELS: Record<BodyRegion, string> = {
  HEAD: 'Cabeça',
  NECK: 'Pescoço',
  TORSO: 'Tronco',
  CHEST: 'Tórax',
  ABDOMEN: 'Abdome',
  BACK: 'Dorso',
  LEFT_ARM: 'Braço esquerdo',
  RIGHT_ARM: 'Braço direito',
  LEFT_FOREARM: 'Antebraço esquerdo',
  RIGHT_FOREARM: 'Antebraço direito',
  LEFT_HAND: 'Mão esquerda',
  RIGHT_HAND: 'Mão direita',
  LEFT_THIGH: 'Coxa esquerda',
  RIGHT_THIGH: 'Coxa direita',
  LEFT_LEG: 'Perna esquerda',
  RIGHT_LEG: 'Perna direita',
  LEFT_FOOT: 'Pé esquerdo',
  RIGHT_FOOT: 'Pé direito',
};

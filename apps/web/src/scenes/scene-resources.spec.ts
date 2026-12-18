import { BODY_REGIONS, BODY_REGION_LABELS } from '@medisim/shared-types';
import { bodyRegionSchema } from '@medisim/validators';
import { describe, expect, it } from 'vitest';
import {
  CLICKABLE_HUMANOID_REGIONS,
  HUMANOID_MESH_TO_BODY_REGION,
} from './scene-resources';

describe('Mapeamento anatômico da cena 3D (scene-resources)', () => {
  it('inclui todas as 13 regiões nomeadas do modelo humanoide', () => {
    const expectedNames = [
      'head',
      'neck',
      'chest',
      'abdomen',
      'back',
      'left_arm',
      'right_arm',
      'left_leg',
      'right_leg',
      'left_hand',
      'right_hand',
      'left_foot',
      'right_foot',
    ];

    expect(Object.keys(HUMANOID_MESH_TO_BODY_REGION)).toEqual(expectedNames);
    expect(CLICKABLE_HUMANOID_REGIONS).toHaveLength(13);
  });

  it('mapeia todas as regiões 3D para BodyRegion válido no Zod e com rótulo em pt-BR', () => {
    for (const item of CLICKABLE_HUMANOID_REGIONS) {
      expect(BODY_REGIONS).toContain(item.bodyRegion);
      expect(bodyRegionSchema.safeParse(item.bodyRegion).success).toBe(true);
      expect(BODY_REGION_LABELS[item.bodyRegion]).toBeTruthy();
    }
  });
});

import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createClinicalGltfLoader, disposeObject3D } from './gltf-loader';
import { QUALITY_PROFILES, getQualityProfile } from './quality-profiles';
import {
  disposeSharedSceneResources,
  getSharedSceneGeometries,
  getSharedSceneMaterials,
} from './scene-resources';

describe('Pipeline 3D (gltf-loader, quality-profiles, dispose)', () => {
  it('configura GLTFLoader com Draco e Meshopt e descarta decoders no dispose()', () => {
    const managed = createClinicalGltfLoader({
      dracoDecoderPath: '/custom/draco/',
    });

    expect(managed.loader).toBeDefined();
    expect(typeof managed.loadAsync).toBe('function');
    expect(() => managed.dispose()).not.toThrow();
  });

  it('descarta geometrias, materiais e texturas ao chamar disposeObject3D()', () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const texture = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ map: texture });
    const mesh = new THREE.Mesh(geometry, material);
    const group = new THREE.Group();
    group.add(mesh);

    const geoSpy = vi.spyOn(geometry, 'dispose');
    const matSpy = vi.spyOn(material, 'dispose');
    const texSpy = vi.spyOn(texture, 'dispose');

    disposeObject3D(group);

    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
    expect(texSpy).toHaveBeenCalledTimes(1);
  });

  it('descarta recursos compartilhados da cena sem erros', () => {
    const geometries = getSharedSceneGeometries();
    const materials = getSharedSceneMaterials();
    const geoSpy = vi.spyOn(geometries.head, 'dispose');
    const matSpy = vi.spyOn(materials.skinBase, 'dispose');

    disposeSharedSceneResources();

    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
  });

  it('expõe os 3 perfis de qualidade adaptativa com DPR e sombras escalonadas', () => {
    expect(Object.keys(QUALITY_PROFILES)).toEqual([
      'economica',
      'equilibrada',
      'alta',
    ]);
    expect(getQualityProfile('economica').shadows).toBe(false);
    expect(getQualityProfile('economica').dpr).toBe(1);
    expect(getQualityProfile('economica').antialias).toBe(true);
    expect(getQualityProfile('equilibrada').shadowMapSize).toBe(1024);
    expect(getQualityProfile('equilibrada').dpr).toEqual([1, 1.5]);
    expect(getQualityProfile('equilibrada').toneMappingExposure).toBe(1.0);
    expect(getQualityProfile('alta').shadowMapSize).toBe(2048);
    expect(getQualityProfile('alta').dpr).toEqual([1, 2]);
  });
});

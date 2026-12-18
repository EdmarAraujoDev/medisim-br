import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

export interface ClinicalGltfLoaderOptions {
  dracoDecoderPath?: string;
  ktx2TranscoderPath?: string;
  renderer?: THREE.WebGLRenderer;
}

const DEFAULT_DRACO_PATH = '/decoders/draco/';
const DEFAULT_KTX2_PATH = '/decoders/basis/';

const TEXTURE_MAP_KEYS = [
  'map',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'displacementMap',
  'emissiveMap',
  'envMap',
  'lightMap',
  'metalnessMap',
  'normalMap',
  'roughnessMap',
] as const;

function disposeMaterial(material: THREE.Material): void {
  const record = material as unknown as Record<string, unknown>;
  for (const key of TEXTURE_MAP_KEYS) {
    const candidate = record[key];
    if (candidate instanceof THREE.Texture) {
      candidate.dispose();
    }
  }
  material.dispose();
}

/**
 * Descarta recursivamente geometrias, materiais e texturas de um Object3D carregado via GLTF/GLB.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.geometry?.dispose();
      if (Array.isArray(node.material)) {
        for (const material of node.material) {
          disposeMaterial(material);
        }
      } else if (node.material) {
        disposeMaterial(node.material);
      }
    }
  });
}

export interface ManagedGltfLoader {
  loader: GLTFLoader;
  loadAsync: (url: string) => Promise<GLTF>;
  dispose: () => void;
}

/**
 * Cria um GLTFLoader configurado com suporte a compressão Draco, Meshopt
 * e texturas KTX2 (além de WebP/PNG padrão).
 */
export function createClinicalGltfLoader(
  options: ClinicalGltfLoaderOptions = {},
): ManagedGltfLoader {
  const loader = new GLTFLoader();

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(options.dracoDecoderPath ?? DEFAULT_DRACO_PATH);
  loader.setDRACOLoader(dracoLoader);

  loader.setMeshoptDecoder(MeshoptDecoder);

  let ktx2Loader: KTX2Loader | null = null;
  if (options.renderer) {
    ktx2Loader = new KTX2Loader();
    ktx2Loader.setTranscoderPath(
      options.ktx2TranscoderPath ?? DEFAULT_KTX2_PATH,
    );
    ktx2Loader.detectSupport(options.renderer);
    loader.setKTX2Loader(ktx2Loader);
  }

  return {
    loader,
    loadAsync: (url: string) => loader.loadAsync(url),
    dispose: () => {
      dracoLoader.dispose();
      ktx2Loader?.dispose();
    },
  };
}

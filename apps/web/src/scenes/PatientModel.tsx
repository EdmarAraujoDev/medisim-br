import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type ThreeEvent, useThree } from '@react-three/fiber';
import {
  BODY_REGION_LABELS,
  type BodyRegion,
  type LesionMarker,
} from '@medisim/shared-types';
import * as THREE from 'three';
import type {
  ClinicalAccessoriesState,
  PatientPoseId,
} from '../stores/clinical-ui.store';
import { SceneHotspot } from './SceneHotspot';
import { createClinicalGltfLoader, disposeObject3D } from './gltf-loader';
import {
  HUMANOID_MESH_TO_BODY_REGION,
  type HumanoidMeshRegionName,
  getSharedSceneGeometries,
  getSharedSceneMaterials,
} from './scene-resources';

export interface PatientModelProps {
  isExamMode: boolean;
  selectedRegion: BodyRegion | null;
  recordedRegions: ReadonlySet<BodyRegion>;
  activeLesions: LesionMarker[];
  patientPose?: PatientPoseId;
  accessories?: ClinicalAccessoriesState;
  isOximeterActive?: boolean;
  onSelectRegion: (region: BodyRegion) => void;
  hoverLabelRef?: { current: HTMLSpanElement | null };
}

interface ModelManifest {
  patientModelUrl?: string | null;
}

function setGroupSkinMaterial(
  group: THREE.Object3D,
  material: THREE.Material,
): void {
  group.traverse((child) => {
    if (
      child instanceof THREE.Mesh &&
      child.userData.isLesionMarker !== true &&
      child.userData.preserveMaterial !== true
    ) {
      child.material = material;
    }
  });
}

const ELEVATED_TORSO_ANGLE = 0.54;

export function PatientModel({
  isExamMode,
  selectedRegion,
  recordedRegions,
  activeLesions,
  patientPose = 'supine',
  accessories = { oxygenMask: false, ivAccess: false },
  isOximeterActive = false,
  onSelectRegion,
  hoverLabelRef,
}: PatientModelProps) {
  const { gl, invalidate } = useThree();
  const geometries = getSharedSceneGeometries();
  const materials = getSharedSceneMaterials();
  const hoveredGroupRef = useRef<THREE.Object3D | null>(null);
  const [loadedGltfScene, setLoadedGltfScene] = useState<THREE.Group | null>(
    null,
  );

  // Carrega /models/patient.glb somente quando declarado no manifest (evita 404 ruidoso no console)
  useEffect(() => {
    let cancelled = false;
    let activeRoot: THREE.Object3D | null = null;
    const loaderHandle = createClinicalGltfLoader({ renderer: gl });

    async function tryLoadRealisticModel() {
      try {
        const res = await fetch('/models/manifest.json');
        if (!res.ok) {
          return;
        }
        const manifest = (await res.json()) as ModelManifest;
        if (!manifest.patientModelUrl) {
          return;
        }
        const gltf = await loaderHandle.loadAsync(manifest.patientModelUrl);
        if (cancelled) {
          disposeObject3D(gltf.scene);
          return;
        }
        activeRoot = gltf.scene;
        gltf.scene.traverse((obj) => {
          if (obj.name in HUMANOID_MESH_TO_BODY_REGION) {
            obj.userData.bodyRegion =
              HUMANOID_MESH_TO_BODY_REGION[
                obj.name as HumanoidMeshRegionName
              ];
          }
        });
        setLoadedGltfScene(gltf.scene);
        invalidate();
      } catch {
        // Fallback anatômico procedural permanece ativo sem erro no console
      }
    }

    void tryLoadRealisticModel();

    return () => {
      cancelled = true;
      loaderHandle.dispose();
      if (activeRoot) {
        disposeObject3D(activeRoot);
      }
    };
  }, [gl, invalidate]);

  useEffect(() => {
    invalidate();
  }, [accessories, invalidate, isOximeterActive, patientPose]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, []);

  const rightArmLesions = useMemo(
    () =>
      activeLesions.filter(
        (lesion) =>
          lesion.bodyRegion === 'RIGHT_ARM' ||
          lesion.bodyRegion === 'RIGHT_FOREARM',
      ),
    [activeLesions],
  );

  const resolveRestMaterial = useCallback(
    (meshName: HumanoidMeshRegionName): THREE.MeshStandardMaterial => {
      const region = HUMANOID_MESH_TO_BODY_REGION[meshName];
      if (selectedRegion === region) {
        return materials.skinSelected;
      }
      if (
        recordedRegions.has(region) ||
        (region === 'RIGHT_ARM' && recordedRegions.has('RIGHT_FOREARM'))
      ) {
        return materials.skinRecorded;
      }
      return materials.skinBase;
    },
    [materials, recordedRegions, selectedRegion],
  );

  const handlePointerOver = useCallback(
    (meshName: HumanoidMeshRegionName) =>
      (event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        if (!isExamMode) {
          return;
        }

        const targetGroup = event.currentTarget as unknown as THREE.Group;
        if (
          hoveredGroupRef.current &&
          hoveredGroupRef.current !== targetGroup
        ) {
          const prevName = hoveredGroupRef.current
            .name as HumanoidMeshRegionName;
          setGroupSkinMaterial(
            hoveredGroupRef.current,
            resolveRestMaterial(prevName),
          );
        }

        hoveredGroupRef.current = targetGroup;
        const region = HUMANOID_MESH_TO_BODY_REGION[meshName];
        if (selectedRegion !== region) {
          setGroupSkinMaterial(targetGroup, materials.skinHover);
        }

        if (typeof document !== 'undefined') {
          document.body.style.cursor = 'pointer';
        }
        if (hoverLabelRef?.current) {
          hoverLabelRef.current.textContent = `Região: ${BODY_REGION_LABELS[region]}`;
          hoverLabelRef.current.dataset.active = 'true';
        }
        invalidate();
      },
    [
      hoverLabelRef,
      invalidate,
      isExamMode,
      materials.skinHover,
      resolveRestMaterial,
      selectedRegion,
    ],
  );

  const handlePointerOut = useCallback(
    (meshName: HumanoidMeshRegionName) =>
      (event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        const targetGroup = event.currentTarget as unknown as THREE.Group;
        setGroupSkinMaterial(targetGroup, resolveRestMaterial(meshName));

        if (hoveredGroupRef.current === targetGroup) {
          hoveredGroupRef.current = null;
        }

        if (typeof document !== 'undefined') {
          document.body.style.cursor = 'auto';
        }
        if (hoverLabelRef?.current) {
          hoverLabelRef.current.textContent = '';
          hoverLabelRef.current.dataset.active = 'false';
        }
        invalidate();
      },
    [hoverLabelRef, invalidate, resolveRestMaterial],
  );

  const handleClick = useCallback(
    (meshName: HumanoidMeshRegionName) =>
      (event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        if (!isExamMode) {
          return;
        }
        onSelectRegion(HUMANOID_MESH_TO_BODY_REGION[meshName]);
        invalidate();
      },
    [invalidate, isExamMode, onSelectRegion],
  );

  const bindRegionHandlers = (meshName: HumanoidMeshRegionName) => ({
    name: meshName,
    userData: { bodyRegion: HUMANOID_MESH_TO_BODY_REGION[meshName] },
    onPointerOver: handlePointerOver(meshName),
    onPointerOut: handlePointerOut(meshName),
    onClick: handleClick(meshName),
  });

  if (loadedGltfScene) {
    return (
      <group
        name="humanoid_patient"
        onClick={(event) => {
          event.stopPropagation();
          if (!isExamMode) {
            return;
          }
          const region = event.object.userData?.bodyRegion as
            | BodyRegion
            | undefined;
          if (region) {
            onSelectRegion(region);
          }
        }}
      >
        <primitive object={loadedGltfScene} />
      </group>
    );
  }

  const upperBodyPitch =
    patientPose === 'elevated' ? ELEVATED_TORSO_ANGLE : 0;

  return (
    <group name="humanoid_patient">
      {/* Tronco articulado a partir do quadril (z = -0.10) para suportar cabeceira elevada */}
      <group
        name="patient_upper_body_pivot"
        position={[0, 0.91, -0.1]}
        rotation={[upperBodyPitch, 0, 0]}
      >
        {/* Cabeça anatômica com nariz e cabelo discretos */}
        <group {...bindRegionHandlers('head')} position={[0, 0.145, -0.62]}>
          <mesh
            geometry={geometries.head}
            material={resolveRestMaterial('head')}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.headHairCap}
            material={materials.hairDark}
            userData={{ preserveMaterial: true }}
            position={[0, 0.015, -0.018]}
            rotation={[-0.35, 0, 0]}
            castShadow
          />
          <mesh
            geometry={geometries.headNose}
            material={resolveRestMaterial('head')}
            position={[0, 0.105, -0.005]}
            rotation={[Math.PI / 2.2, 0, 0]}
          />

          {/* Acessório alternável: Máscara de Oxigênio */}
          {accessories.oxygenMask ? (
            <group position={[0, 0.105, 0.035]}>
              <mesh
                geometry={geometries.oxygenMaskCone}
                material={materials.oxygenMaskTint}
                userData={{ preserveMaterial: true }}
                rotation={[0.15, 0, 0]}
              />
              <mesh
                geometry={geometries.oxygenTube}
                material={materials.oxygenBlue}
                userData={{ preserveMaterial: true }}
                position={[-0.18, -0.05, 0.1]}
                rotation={[0.2, 0, Math.PI / 2.2]}
              />
            </group>
          ) : null}

          {isExamMode ? (
            <SceneHotspot
              position={[0, 0.17, 0]}
              label="Examinar Cabeça / Pupilas"
              ariaLabel="Hotspot Cabeça"
              variant="exam"
              onClick={() => onSelectRegion('HEAD')}
            />
          ) : null}
        </group>

        {/* Pescoço */}
        <group {...bindRegionHandlers('neck')} position={[0, 0.095, -0.46]}>
          <mesh
            geometry={geometries.neck}
            material={resolveRestMaterial('neck')}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            receiveShadow
          />
        </group>

        {/* Tórax anatômico esculpido + ombros */}
        <group {...bindRegionHandlers('chest')} position={[0, 0.105, -0.25]}>
          <mesh
            geometry={geometries.chest}
            material={resolveRestMaterial('chest')}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.shoulder}
            material={resolveRestMaterial('chest')}
            position={[0.195, -0.015, -0.085]}
            castShadow
          />
          <mesh
            geometry={geometries.shoulder}
            material={resolveRestMaterial('chest')}
            position={[-0.195, -0.015, -0.085]}
            castShadow
          />

          {isExamMode ? (
            <SceneHotspot
              position={[0.04, 0.13, -0.02]}
              label="Ausculta e inspeção do Tórax"
              ariaLabel="Hotspot Tórax"
              variant="exam"
              onClick={() => onSelectRegion('CHEST')}
            />
          ) : null}
        </group>

        {/* Abdome esculpido */}
        <group {...bindRegionHandlers('abdomen')} position={[0, 0.1, 0.02]}>
          <mesh
            geometry={geometries.abdomen}
            material={resolveRestMaterial('abdomen')}
            castShadow
            receiveShadow
          />
        </group>

        {/* Dorso */}
        <group {...bindRegionHandlers('back')} position={[0, 0.02, -0.14]}>
          <mesh
            geometry={geometries.back}
            material={resolveRestMaterial('back')}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[1.45, 1, 0.45]}
            castShadow
            receiveShadow
          />
        </group>

        {/* Braço esquerdo (+X) */}
        <group
          {...bindRegionHandlers('left_arm')}
          position={[0.245, 0.06, -0.12]}
        >
          <mesh
            geometry={geometries.armUpper}
            material={resolveRestMaterial('left_arm')}
            rotation={[Math.PI / 2, 0, -0.08]}
            position={[-0.01, 0.01, -0.14]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.armForearm}
            material={resolveRestMaterial('left_arm')}
            rotation={[Math.PI / 2, 0, 0.05]}
            position={[0.01, -0.005, 0.135]}
            castShadow
            receiveShadow
          />

          {/* Acessório: Acesso Venoso Periférico em antebraço esquerdo */}
          {accessories.ivAccess ? (
            <group position={[0.01, 0.036, 0.19]}>
              <mesh
                geometry={geometries.ivPatch}
                material={materials.stretcherPillow}
                userData={{ preserveMaterial: true }}
              />
              <mesh
                geometry={geometries.oxygenTube}
                material={materials.ivBagFluid}
                userData={{ preserveMaterial: true }}
                position={[0.14, 0.06, -0.04]}
                rotation={[0, 0, -Math.PI / 2.6]}
              />
            </group>
          ) : null}
        </group>

        {/* Braço direito (-X) com lesão dermatológica + hotspot (+) */}
        <group
          {...bindRegionHandlers('right_arm')}
          position={[-0.245, 0.06, -0.12]}
        >
          <mesh
            geometry={geometries.armUpper}
            material={resolveRestMaterial('right_arm')}
            rotation={[Math.PI / 2, 0, 0.08]}
            position={[0.01, 0.01, -0.14]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.armForearm}
            material={resolveRestMaterial('right_arm')}
            rotation={[Math.PI / 2, 0, -0.05]}
            position={[-0.01, -0.005, 0.135]}
            castShadow
            receiveShadow
          />

          {rightArmLesions.map((lesion) => (
            <group
              key={lesion.id}
              position={[
                lesion.positionOffset[0] - 0.01,
                lesion.positionOffset[1] + 0.018,
                lesion.positionOffset[2] + 0.11,
              ]}
            >
              <mesh
                geometry={geometries.lesionCore}
                material={materials.lesionCore}
                userData={{ isLesionMarker: true, preserveMaterial: true }}
              />
              <mesh
                geometry={geometries.lesionHalo}
                material={materials.lesionHalo}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0.004, 0]}
                userData={{ isLesionMarker: true, preserveMaterial: true }}
              />
              {isExamMode ? (
                <SceneHotspot
                  position={[0, 0.075, 0]}
                  label="Inspecionar lesão em antebraço direito"
                  ariaLabel="Hotspot lesão antebraço direito"
                  variant="lesion"
                  onClick={() => onSelectRegion('RIGHT_ARM')}
                />
              ) : null}
            </group>
          ))}
        </group>

        {/* Mão esquerda */}
        <group
          {...bindRegionHandlers('left_hand')}
          position={[0.265, 0.052, 0.19]}
        >
          <mesh
            geometry={geometries.handPalm}
            material={resolveRestMaterial('left_hand')}
            castShadow
            receiveShadow
          />
          {/* Oxímetro digital acoplado no dedo quando em uso */}
          {isOximeterActive ? (
            <mesh
              geometry={geometries.oximeterClip}
              material={materials.oxygenBlue}
              userData={{ preserveMaterial: true }}
              position={[0.01, 0.01, 0.048]}
            />
          ) : null}
        </group>

        {/* Mão direita */}
        <group
          {...bindRegionHandlers('right_hand')}
          position={[-0.265, 0.052, 0.19]}
        >
          <mesh
            geometry={geometries.handPalm}
            material={resolveRestMaterial('right_hand')}
            castShadow
            receiveShadow
          />
        </group>
      </group>

      {/* Região Pélvica / Bermudinha clínica */}
      <mesh
        geometry={geometries.pelvis}
        material={materials.patientShorts}
        position={[0, 0.995, 0.09]}
        castShadow
        receiveShadow
      />

      {/* Perna esquerda */}
      <group {...bindRegionHandlers('left_leg')} position={[0.105, 0.99, 0.48]}>
        <mesh
          geometry={geometries.thigh}
          material={resolveRestMaterial('left_leg')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0.01, -0.2]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.shin}
          material={resolveRestMaterial('left_leg')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, -0.01, 0.22]}
          castShadow
          receiveShadow
        />
      </group>

      {/* Perna direita */}
      <group
        {...bindRegionHandlers('right_leg')}
        position={[-0.105, 0.99, 0.48]}
      >
        <mesh
          geometry={geometries.thigh}
          material={resolveRestMaterial('right_leg')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0.01, -0.2]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.shin}
          material={resolveRestMaterial('right_leg')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, -0.01, 0.22]}
          castShadow
          receiveShadow
        />
      </group>

      {/* Pé esquerdo */}
      <group
        {...bindRegionHandlers('left_foot')}
        position={[0.105, 0.995, 0.92]}
      >
        <mesh
          geometry={geometries.foot}
          material={resolveRestMaterial('left_foot')}
          rotation={[-0.18, 0, 0]}
          castShadow
          receiveShadow
        />
      </group>

      {/* Pé direito */}
      <group
        {...bindRegionHandlers('right_foot')}
        position={[-0.105, 0.995, 0.92]}
      >
        <mesh
          geometry={geometries.foot}
          material={resolveRestMaterial('right_foot')}
          rotation={[-0.18, 0, 0]}
          castShadow
          receiveShadow
        />
      </group>

      {/* Suporte de soro lateral quando Acesso Venoso estiver ativo */}
      {accessories.ivAccess ? (
        <group position={[0.58, 0, -0.1]}>
          <mesh
            geometry={geometries.auxTableBase}
            material={materials.chromeMetal}
            position={[0, 0.02, 0]}
            castShadow
          />
          <mesh
            geometry={geometries.ivPole}
            material={materials.chromeMetal}
            position={[0, 0.9, 0]}
            castShadow
          />
          <mesh
            geometry={geometries.ivBag}
            material={materials.ivBagFluid}
            position={[-0.08, 1.56, 0]}
          />
        </group>
      ) : null}
    </group>
  );
}

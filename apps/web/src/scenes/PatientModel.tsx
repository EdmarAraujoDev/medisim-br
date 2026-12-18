import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import {
  BODY_REGION_LABELS,
  type BodyRegion,
  type LesionMarker,
  type PatientSex,
  type SceneHotspotConfig,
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
  patientSex?: PatientSex;
  isEconomyMode?: boolean;
  isExamMode: boolean;
  selectedRegion: BodyRegion | null;
  recordedRegions: ReadonlySet<BodyRegion>;
  activeLesions: LesionMarker[];
  hotspots?: SceneHotspotConfig[];
  patientPose?: PatientPoseId;
  accessories?: ClinicalAccessoriesState;
  isOximeterActive?: boolean;
  onSelectRegion: (region: BodyRegion) => void;
  hoverLabelRef?: { current: HTMLSpanElement | null };
  speechBubbleRef?: { current: HTMLDivElement | null };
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
const TEMP_SPEECH_POS = new THREE.Vector3();

export function PatientModel({
  patientSex = 'MASCULINO',
  isEconomyMode = false,
  isExamMode,
  selectedRegion,
  recordedRegions,
  activeLesions,
  hotspots,
  patientPose = 'supine',
  accessories = { oxygenMask: false, ivAccess: false },
  isOximeterActive = false,
  onSelectRegion,
  hoverLabelRef,
  speechBubbleRef,
}: PatientModelProps) {
  const { gl, camera, scene, size, invalidate } = useThree();
  const geometries = getSharedSceneGeometries();
  const materials = getSharedSceneMaterials();
  const hoveredGroupRef = useRef<THREE.Object3D | null>(null);
  const speechAnchorRef = useRef<THREE.Group | null>(null);
  const lastSpeechCoordsRef = useRef<{ x: number; y: number; visible: boolean }>({
    x: -9999,
    y: -9999,
    visible: false,
  });
  const [loadedGltfScene, setLoadedGltfScene] = useState<THREE.Group | null>(
    null,
  );

  const isFemale = patientSex === 'FEMININO';

  // Carrega /models/patient.glb somente quando declarado no manifest (evita 404 ruidoso)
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
  }, [accessories, invalidate, isOximeterActive, patientPose, patientSex]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, []);

  // Projeta a posição 3D acima da cabeça para posicionar o balão de fala sem criar outra raiz React
  useFrame(() => {
    const anchor = speechAnchorRef.current;
    const bubbleEl = speechBubbleRef?.current;
    if (!anchor || !bubbleEl) {
      return;
    }

    scene.updateMatrixWorld();
    TEMP_SPEECH_POS.setFromMatrixPosition(anchor.matrixWorld);
    TEMP_SPEECH_POS.project(camera);

    const visible = TEMP_SPEECH_POS.z >= -1 && TEMP_SPEECH_POS.z <= 1;
    const x = (TEMP_SPEECH_POS.x * 0.5 + 0.5) * size.width;
    const y = (-TEMP_SPEECH_POS.y * 0.5 + 0.5) * size.height;

    const prev = lastSpeechCoordsRef.current;
    if (
      prev.visible === visible &&
      Math.abs(prev.x - x) < 0.5 &&
      Math.abs(prev.y - y) < 0.5
    ) {
      return;
    }

    lastSpeechCoordsRef.current = { x, y, visible };
    bubbleEl.style.opacity = visible ? '1' : '0';
    bubbleEl.style.pointerEvents = visible ? 'auto' : 'none';
    if (visible) {
      bubbleEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  });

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
  const shoulderX = isFemale ? 0.172 : 0.2;
  const armX = isFemale ? 0.22 : 0.25;
  const handX = isFemale ? 0.24 : 0.268;
  const hairMaterial = isFemale ? materials.hairFemale : materials.hairMale;

  return (
    <group
      name="humanoid_patient"
      userData={{ patientSex }}
    >
      {/* Tronco articulado a partir do quadril (z = -0.10) */}
      <group
        name="patient_upper_body_pivot"
        position={[0, 0.91, -0.1]}
        rotation={[upperBodyPitch, 0, 0]}
      >
        {/* Âncora para balão de fala 3D */}
        <group ref={speechAnchorRef} position={[0, 0.34, -0.62]} />

        {/* Cabeça anatômica com traços faciais e cabelo ajustado (sem clipping no rosto) */}
        <group {...bindRegionHandlers('head')} position={[0, 0.145, -0.62]}>
          <mesh
            geometry={geometries.head}
            material={resolveRestMaterial('head')}
            castShadow
            receiveShadow
          />
          {/* Mandíbula / queixo */}
          <mesh
            geometry={isFemale ? geometries.jawFemale : geometries.jawMale}
            material={resolveRestMaterial('head')}
            position={[0, 0.025, 0.052]}
            castShadow
          />
          {/* Nariz */}
          <mesh
            geometry={geometries.headNose}
            material={resolveRestMaterial('head')}
            position={[0, 0.098, 0.012]}
            rotation={[Math.PI / 2.2, 0, 0]}
          />
          {/* Orelhas */}
          {([-0.088, 0.088] as const).map((ex) => (
            <mesh
              key={ex}
              geometry={geometries.ear}
              material={resolveRestMaterial('head')}
              position={[ex, 0.005, -0.005]}
              scale={[0.55, 1, 1.3]}
            />
          ))}

          {/* Traços faciais detalhados (simplificados no modo Econômica) */}
          {!isEconomyMode ? (
            <group name="facial_details">
              {([-0.032, 0.032] as const).map((eyeX) => (
                <group key={eyeX}>
                  <mesh
                    geometry={geometries.eyeWhite}
                    material={materials.eyeWhite}
                    userData={{ preserveMaterial: true }}
                    position={[eyeX, 0.088, -0.026]}
                  />
                  <mesh
                    geometry={geometries.eyeIris}
                    material={materials.eyeIris}
                    userData={{ preserveMaterial: true }}
                    position={[eyeX, 0.095, -0.026]}
                  />
                  <mesh
                    geometry={geometries.brow}
                    material={hairMaterial}
                    userData={{ preserveMaterial: true }}
                    position={[eyeX, 0.094, -0.044]}
                    rotation={[0, 0, Math.PI / 2]}
                  />
                </group>
              ))}
              <mesh
                geometry={geometries.mouth}
                material={materials.lipTint}
                userData={{ preserveMaterial: true }}
                position={[0, 0.086, 0.048]}
                rotation={[0, 0, Math.PI / 2]}
              />
            </group>
          ) : null}

          {/* Cabelo envolvido corretamente no topo (-Z) e nuca (-Y), sem invadir testa ou rosto */}
          <group name={isFemale ? 'hair_female' : 'hair_male'}>
            <mesh
              geometry={
                isFemale ? geometries.hairFemaleCrown : geometries.hairMaleCrown
              }
              material={hairMaterial}
              userData={{ preserveMaterial: true }}
              position={[0, -0.012, -0.018]}
              rotation={[-Math.PI * 0.68, 0, 0]}
              castShadow
            />
            <mesh
              geometry={
                isFemale ? geometries.hairFemaleBack : geometries.hairMaleBack
              }
              material={hairMaterial}
              userData={{ preserveMaterial: true }}
              position={[0, -0.03, -0.016]}
              castShadow
            />
            {isFemale ? (
              <mesh
                geometry={geometries.hairFemaleBun}
                material={hairMaterial}
                userData={{ preserveMaterial: true }}
                position={[0, -0.015, -0.115]}
                castShadow
              />
            ) : null}
          </group>

          {/* Máscara de Oxigênio anatômica (MeshPhysicalMaterial + clipe nasal + elástico + TubeGeometry) */}
          {accessories.oxygenMask ? (
            <group name="oxygen_mask_assembly" position={[0, 0.115, 0.024]}>
              <mesh
                geometry={geometries.oxygenMaskShell}
                material={materials.oxygenMaskPhysical}
                userData={{ preserveMaterial: true }}
                rotation={[Math.PI, 0, 0]}
              />
              <mesh
                geometry={geometries.oxygenMaskClip}
                material={materials.chromeMetal}
                userData={{ preserveMaterial: true }}
                position={[0, 0.008, -0.016]}
                rotation={[0, Math.PI / 2, 0]}
              />
              <mesh
                geometry={geometries.oxygenElasticStrap}
                material={materials.stretcherPillow}
                userData={{ preserveMaterial: true }}
                position={[0, -0.11, -0.02]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <mesh
                geometry={geometries.oxygenMaskTube}
                material={materials.oxygenBlue}
                userData={{ preserveMaterial: true }}
              />
            </group>
          ) : null}

          {isExamMode && !hotspots?.length ? (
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

        {/* Tórax anatômico esculpido (variante M/F) + clavículas + roupa clínica */}
        <group {...bindRegionHandlers('chest')} position={[0, 0.105, -0.25]}>
          <mesh
            geometry={isFemale ? geometries.chestFemale : geometries.chestMale}
            material={resolveRestMaterial('chest')}
            castShadow
            receiveShadow
          />
          {isFemale ? (
            <>
              <mesh
                geometry={geometries.bustPart}
                material={materials.gownCloth}
                userData={{ preserveMaterial: true }}
                position={[-0.068, 0.056, -0.032]}
                scale={[0.92, 0.65, 0.95]}
              />
              <mesh
                geometry={geometries.bustPart}
                material={materials.gownCloth}
                userData={{ preserveMaterial: true }}
                position={[0.068, 0.056, -0.032]}
                scale={[0.92, 0.65, 0.95]}
              />
            </>
          ) : null}
          {/* Roupa clínica hospitalar sobre tronco */}
          <mesh
            geometry={geometries.gownOverlay}
            material={materials.gownCloth}
            userData={{ preserveMaterial: true }}
            position={[0, 0.006, 0.02]}
            scale={isFemale ? [0.94, 0.96, 1.02] : [1.02, 0.98, 1.02]}
            receiveShadow
          />
          {/* Clavículas e ombros */}
          {([-1, 1] as const).map((side) => (
            <group key={side}>
              <mesh
                geometry={geometries.clavicle}
                material={resolveRestMaterial('chest')}
                position={[side * 0.095, 0.048, -0.115]}
                rotation={[0, 0, Math.PI / 2 - side * 0.16]}
              />
              <mesh
                geometry={geometries.shoulder}
                material={resolveRestMaterial('chest')}
                position={[side * shoulderX, -0.015, -0.09]}
                castShadow
              />
            </group>
          ))}

          {isExamMode && !hotspots?.length ? (
            <SceneHotspot
              position={[0.04, 0.13, -0.02]}
              label="Ausculta e inspeção do Tórax"
              ariaLabel="Hotspot Tórax"
              variant="exam"
              onClick={() => onSelectRegion('CHEST')}
            />
          ) : null}
        </group>

        {/* Abdome esculpido (variante M/F) */}
        <group {...bindRegionHandlers('abdomen')} position={[0, 0.1, 0.02]}>
          <mesh
            geometry={
              isFemale ? geometries.abdomenFemale : geometries.abdomenMale
            }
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

        {/* Braço esquerdo (+X) com cotovelo e punho */}
        <group
          {...bindRegionHandlers('left_arm')}
          position={[armX, 0.06, -0.12]}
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
            geometry={geometries.jointSphere}
            material={resolveRestMaterial('left_arm')}
            position={[0.0, 0.002, 0.0]}
          />
          <mesh
            geometry={geometries.armForearm}
            material={resolveRestMaterial('left_arm')}
            rotation={[Math.PI / 2, 0, 0.05]}
            position={[0.01, -0.005, 0.135]}
            castShadow
            receiveShadow
          />

          {/* Acessório: Acesso Venoso Periférico */}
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

        {/* Braço direito (-X) com lesão + cotovelo */}
        <group
          {...bindRegionHandlers('right_arm')}
          position={[-armX, 0.06, -0.12]}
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
            geometry={geometries.jointSphere}
            material={resolveRestMaterial('right_arm')}
            position={[0.0, 0.002, 0.0]}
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
              {isExamMode && !hotspots?.length ? (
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

        {/* Mão esquerda com dedos */}
        <group
          {...bindRegionHandlers('left_hand')}
          position={[handX, 0.052, 0.19]}
        >
          <mesh
            geometry={geometries.handPalm}
            material={resolveRestMaterial('left_hand')}
            castShadow
            receiveShadow
          />
          {!isEconomyMode
            ? [-0.02, -0.007, 0.007, 0.02].map((fx) => (
                <mesh
                  key={fx}
                  geometry={geometries.finger}
                  material={resolveRestMaterial('left_hand')}
                  position={[fx, -0.002, 0.052]}
                  rotation={[Math.PI / 2, 0, 0]}
                />
              ))
            : null}
          {isOximeterActive ? (
            <mesh
              geometry={geometries.oximeterClip}
              material={materials.oxygenBlue}
              userData={{ preserveMaterial: true }}
              position={[0.01, 0.01, 0.058]}
            />
          ) : null}
        </group>

        {/* Mão direita com dedos */}
        <group
          {...bindRegionHandlers('right_hand')}
          position={[-handX, 0.052, 0.19]}
        >
          <mesh
            geometry={geometries.handPalm}
            material={resolveRestMaterial('right_hand')}
            castShadow
            receiveShadow
          />
          {!isEconomyMode
            ? [-0.02, -0.007, 0.007, 0.02].map((fx) => (
                <mesh
                  key={fx}
                  geometry={geometries.finger}
                  material={resolveRestMaterial('right_hand')}
                  position={[fx, -0.002, 0.052]}
                  rotation={[Math.PI / 2, 0, 0]}
                />
              ))
            : null}
        </group>
      </group>

      {/* Região Pélvica / Bermudinha clínica (variante M/F) */}
      <mesh
        geometry={isFemale ? geometries.pelvisFemale : geometries.pelvisMale}
        material={materials.patientShorts}
        position={[0, 0.995, 0.09]}
        castShadow
        receiveShadow
      />

      {/* Perna esquerda com joelho */}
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
          geometry={geometries.jointSphere}
          material={resolveRestMaterial('left_leg')}
          position={[0, 0.005, 0.01]}
          scale={[1.2, 1, 1.2]}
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

      {/* Perna direita com joelho */}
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
          geometry={geometries.jointSphere}
          material={resolveRestMaterial('right_leg')}
          position={[0, 0.005, 0.01]}
          scale={[1.2, 1, 1.2]}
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

      {/* Hotspots dinâmicos do cenário */}
      {isExamMode && hotspots && hotspots.length > 0
        ? hotspots.map((spot) => {
            const isLowerBody =
              spot.region === 'LEFT_LEG' ||
              spot.region === 'RIGHT_LEG' ||
              spot.region === 'LEFT_FOOT' ||
              spot.region === 'RIGHT_FOOT';
            const adjustedPos: [number, number, number] =
              patientPose === 'elevated' && !isLowerBody
                ? [
                    spot.position3D[0],
                    spot.position3D[1] + 0.12,
                    spot.position3D[2] + 0.08,
                  ]
                : spot.position3D;

            return (
              <SceneHotspot
                key={`${spot.region}-${spot.label}`}
                position={adjustedPos}
                label={`${spot.label}: ${spot.description}`}
                ariaLabel={`Hotspot ${spot.label}`}
                variant={
                  spot.region === 'RIGHT_ARM' || spot.region === 'RIGHT_FOREARM'
                    ? 'lesion'
                    : 'exam'
                }
                onClick={() => onSelectRegion(spot.region)}
              />
            );
          })
        : null}

      {/* Suporte de soro + Bomba de Infusão interativa quando Acesso Venoso ativo */}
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

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type ThreeEvent, useThree } from '@react-three/fiber';
import type { BodyRegion, LesionMarker } from '@medisim/shared-types';
import * as THREE from 'three';
import {
  HUMANOID_MESH_TO_BODY_REGION,
  type HumanoidMeshRegionName,
  getSharedSceneGeometries,
  getSharedSceneMaterials,
} from './scene-resources';

interface HumanoidPatientProps {
  isExamMode: boolean;
  selectedRegion: BodyRegion | null;
  recordedRegions: ReadonlySet<BodyRegion>;
  activeLesions: LesionMarker[];
  onSelectRegion: (region: BodyRegion) => void;
}

function setGroupSkinMaterial(
  group: THREE.Group,
  material: THREE.Material,
): void {
  group.traverse((child) => {
    if (
      child instanceof THREE.Mesh &&
      child.userData.isLesionMarker !== true
    ) {
      child.material = material;
    }
  });
}

export function HumanoidPatient({
  isExamMode,
  selectedRegion,
  recordedRegions,
  activeLesions,
  onSelectRegion,
}: HumanoidPatientProps) {
  const { invalidate } = useThree();
  const geometries = getSharedSceneGeometries();
  const materials = getSharedSceneMaterials();
  const hoveredGroupRef = useRef<THREE.Group | null>(null);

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
        if (hoveredGroupRef.current && hoveredGroupRef.current !== targetGroup) {
          const prevName = hoveredGroupRef.current.name as HumanoidMeshRegionName;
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
        invalidate();
      },
    [invalidate, isExamMode, materials.skinHover, resolveRestMaterial, selectedRegion],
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
        invalidate();
      },
    [invalidate, resolveRestMaterial],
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

  return (
    <group name="humanoid_patient">
      {/* Cabeça */}
      <group {...bindRegionHandlers('head')} position={[0, 1.07, -0.71]}>
        <mesh
          geometry={geometries.head}
          material={resolveRestMaterial('head')}
          castShadow
          receiveShadow
        />
      </group>

      {/* Pescoço */}
      <group {...bindRegionHandlers('neck')} position={[0, 1.01, -0.545]}>
        <mesh
          geometry={geometries.neck}
          material={resolveRestMaterial('neck')}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow
          receiveShadow
        />
      </group>

      {/* Tórax */}
      <group {...bindRegionHandlers('chest')} position={[0, 1.035, -0.35]}>
        <mesh
          geometry={geometries.chest}
          material={resolveRestMaterial('chest')}
          castShadow
          receiveShadow
        />
      </group>

      {/* Abdome */}
      <group {...bindRegionHandlers('abdomen')} position={[0, 1.03, -0.06]}>
        <mesh
          geometry={geometries.abdomen}
          material={resolveRestMaterial('abdomen')}
          castShadow
          receiveShadow
        />
      </group>

      {/* Dorso */}
      <group {...bindRegionHandlers('back')} position={[0, 0.932, -0.21]}>
        <mesh
          geometry={geometries.back}
          material={resolveRestMaterial('back')}
          castShadow
          receiveShadow
        />
      </group>

      {/* Braço esquerdo (lado +X do paciente em decúbito dorsal) */}
      <group {...bindRegionHandlers('left_arm')} position={[0.25, 0.96, -0.2]}>
        <mesh
          geometry={geometries.armUpper}
          material={resolveRestMaterial('left_arm')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0, -0.14]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.armForearm}
          material={resolveRestMaterial('left_arm')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0.01, -0.005, 0.14]}
          castShadow
          receiveShadow
        />
      </group>

      {/* Braço direito (lado -X) com marcação visual de lesão dermatológica */}
      <group {...bindRegionHandlers('right_arm')} position={[-0.25, 0.96, -0.2]}>
        <mesh
          geometry={geometries.armUpper}
          material={resolveRestMaterial('right_arm')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0, -0.14]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.armForearm}
          material={resolveRestMaterial('right_arm')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[-0.01, -0.005, 0.14]}
          castShadow
          receiveShadow
        />

        {/* Marcação visual de lesão cutânea na face anterior do braço/antebraço direito */}
        <group
          name="right_arm_lesion_marker"
          position={[-0.01, 0.035, 0.14]}
        >
          <mesh
            geometry={geometries.lesionCore}
            material={materials.lesionCore}
            userData={{ isLesionMarker: true }}
          />
          <mesh
            geometry={geometries.lesionHalo}
            material={materials.lesionHalo}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.006, 0]}
            userData={{ isLesionMarker: true }}
          />
          {rightArmLesions.length > 1
            ? rightArmLesions.slice(1).map((lesion, idx) => (
                <mesh
                  key={lesion.id}
                  geometry={geometries.lesionCore}
                  material={materials.lesionCore}
                  position={[0, 0, 0.06 * (idx + 1)]}
                  userData={{ isLesionMarker: true }}
                />
              ))
            : null}
        </group>
      </group>

      {/* Mão esquerda */}
      <group {...bindRegionHandlers('left_hand')} position={[0.26, 0.935, 0.14]}>
        <mesh
          geometry={geometries.hand}
          material={resolveRestMaterial('left_hand')}
          castShadow
          receiveShadow
        />
      </group>

      {/* Mão direita */}
      <group
        {...bindRegionHandlers('right_hand')}
        position={[-0.26, 0.935, 0.14]}
      >
        <mesh
          geometry={geometries.hand}
          material={resolveRestMaterial('right_hand')}
          castShadow
          receiveShadow
        />
      </group>

      {/* Perna esquerda */}
      <group {...bindRegionHandlers('left_leg')} position={[0.11, 0.978, 0.44]}>
        <mesh
          geometry={geometries.thigh}
          material={resolveRestMaterial('left_leg')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0, -0.19]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.shin}
          material={resolveRestMaterial('left_leg')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, -0.012, 0.21]}
          castShadow
          receiveShadow
        />
      </group>

      {/* Perna direita */}
      <group
        {...bindRegionHandlers('right_leg')}
        position={[-0.11, 0.978, 0.44]}
      >
        <mesh
          geometry={geometries.thigh}
          material={resolveRestMaterial('right_leg')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0, -0.19]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.shin}
          material={resolveRestMaterial('right_leg')}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, -0.012, 0.21]}
          castShadow
          receiveShadow
        />
      </group>

      {/* Pé esquerdo */}
      <group {...bindRegionHandlers('left_foot')} position={[0.11, 0.985, 0.85]}>
        <mesh
          geometry={geometries.foot}
          material={resolveRestMaterial('left_foot')}
          castShadow
          receiveShadow
        />
      </group>

      {/* Pé direito */}
      <group
        {...bindRegionHandlers('right_foot')}
        position={[-0.11, 0.985, 0.85]}
      >
        <mesh
          geometry={geometries.foot}
          material={resolveRestMaterial('right_foot')}
          castShadow
          receiveShadow
        />
      </group>
    </group>
  );
}

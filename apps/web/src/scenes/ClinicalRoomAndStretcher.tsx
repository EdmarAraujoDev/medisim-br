import { memo } from 'react';
import {
  getSharedSceneGeometries,
  getSharedSceneMaterials,
} from './scene-resources';

export const ClinicalRoomAndStretcher = memo(function ClinicalRoomAndStretcher() {
  const geometries = getSharedSceneGeometries();
  const materials = getSharedSceneMaterials();

  return (
    <group name="clinical_room_and_stretcher">
      {/* Piso clínico */}
      <mesh
        geometry={geometries.floor}
        material={materials.floor}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
      />

      {/* Parede de fundo minimalista */}
      <mesh
        geometry={geometries.wall}
        material={materials.wall}
        position={[0, 3, -3.5]}
        receiveShadow
      />

      {/* Maca hospitalar simples */}
      <group name="hospital_stretcher">
        {/* Estrutura/chassi metálico */}
        <mesh
          geometry={geometries.stretcherDeck}
          material={materials.stretcherFrame}
          position={[0, 0.77, 0]}
          castShadow
          receiveShadow
        />

        {/* Colchão clínico */}
        <mesh
          geometry={geometries.stretcherMattress}
          material={materials.stretcherMattress}
          position={[0, 0.855, 0]}
          castShadow
          receiveShadow
        />

        {/* Travesseiro */}
        <mesh
          geometry={geometries.stretcherPillow}
          material={materials.stretcherPillow}
          position={[0, 0.945, -0.76]}
          castShadow
          receiveShadow
        />

        {/* 4 Pés e rodízios */}
        {(
          [
            [-0.38, -0.88],
            [0.38, -0.88],
            [-0.38, 0.88],
            [0.38, 0.88],
          ] as const
        ).map(([x, z], index) => (
          <group key={index} position={[x, 0, z]}>
            <mesh
              geometry={geometries.stretcherLeg}
              material={materials.stretcherFrame}
              position={[0, 0.43, 0]}
              castShadow
            />
            <mesh
              geometry={geometries.stretcherWheel}
              material={materials.stretcherWheel}
              rotation={[0, 0, Math.PI / 2]}
              position={[0, 0.045, 0]}
              castShadow
            />
          </group>
        ))}

        {/* Grades laterais baixas para não obstruir o exame */}
        {([-0.45, 0.45] as const).map((x, index) => (
          <group key={index} position={[x, 0.85, -0.05]}>
            <mesh
              geometry={geometries.stretcherRailBar}
              material={materials.stretcherRail}
              rotation={[Math.PI / 2, 0, 0]}
              position={[0, 0.06, 0]}
              castShadow
            />
            <mesh
              geometry={geometries.stretcherRailPost}
              material={materials.stretcherRail}
              position={[0, 0, -0.36]}
            />
            <mesh
              geometry={geometries.stretcherRailPost}
              material={materials.stretcherRail}
              position={[0, 0, 0.36]}
            />
          </group>
        ))}
      </group>
    </group>
  );
});

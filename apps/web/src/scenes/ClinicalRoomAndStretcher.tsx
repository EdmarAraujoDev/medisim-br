import { memo } from 'react';
import { type ThreeEvent, useThree } from '@react-three/fiber';
import type { PatientPoseId } from '../stores/clinical-ui.store';
import {
  getSharedSceneGeometries,
  getSharedSceneMaterials,
} from './scene-resources';

interface ClinicalRoomAndStretcherProps {
  patientPose?: PatientPoseId;
  onOpenMedication?: () => void;
  onOpenExams?: () => void;
  onUseEquipment?: (equipmentCode: string) => void;
  hoverLabelRef?: { current: HTMLSpanElement | null };
}

const ELEVATED_BACKREST_PITCH = 0.52;

export const ClinicalRoomAndStretcher = memo(function ClinicalRoomAndStretcher({
  patientPose = 'supine',
  onOpenMedication,
  onOpenExams,
  onUseEquipment,
  hoverLabelRef,
}: ClinicalRoomAndStretcherProps) {
  const { invalidate } = useThree();
  const geometries = getSharedSceneGeometries();
  const materials = getSharedSceneMaterials();

  const backrestPitch =
    patientPose === 'elevated' ? ELEVATED_BACKREST_PITCH : 0;

  const bindInteractiveProp = (label: string, onClickAction: () => void) => ({
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'pointer';
      }
      if (hoverLabelRef?.current) {
        hoverLabelRef.current.textContent = label;
        hoverLabelRef.current.dataset.active = 'true';
      }
    },
    onPointerOut: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
      if (hoverLabelRef?.current) {
        hoverLabelRef.current.textContent = '';
        hoverLabelRef.current.dataset.active = 'false';
      }
    },
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      onClickAction();
      invalidate();
    },
  });

  return (
    <group name="clinical_room_and_stretcher">
      {/* Piso clínico + demarcação discreta de área de atendimento */}
      <mesh
        geometry={geometries.floor}
        material={materials.floor}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
      />
      <mesh
        geometry={geometries.floorAccent}
        material={materials.floorGridAccent}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.002, 0]}
      />

      {/* Parede de fundo e régua clínica de cabeceira */}
      <mesh
        geometry={geometries.wall}
        material={materials.wall}
        position={[0, 3.1, -3.2]}
        receiveShadow
      />
      <mesh
        geometry={geometries.wallHeadboard}
        material={materials.wallHeadboard}
        position={[0, 1.38, -2.05]}
        castShadow
        receiveShadow
      />

      {/* Maca hospitalar articulada central */}
      <group name="hospital_stretcher">
        {/* Chassi inferior fixo (quadril aos pés) */}
        <mesh
          geometry={geometries.stretcherDeckLower}
          material={materials.stretcherFrame}
          position={[0, 0.77, 0.42]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.stretcherMattressLower}
          material={materials.stretcherMattress}
          position={[0, 0.855, 0.41]}
          castShadow
          receiveShadow
        />

        {/* Encosto articulado da cabeceira (pivô em z = -0.18) */}
        <group position={[0, 0.81, -0.18]} rotation={[backrestPitch, 0, 0]}>
          <mesh
            geometry={geometries.stretcherDeckBackrest}
            material={materials.stretcherFrame}
            position={[0, -0.04, -0.44]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.stretcherMattressBackrest}
            material={materials.stretcherMattress}
            position={[0, 0.045, -0.42]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.stretcherPillow}
            material={materials.stretcherPillow}
            rotation={[0, 0, Math.PI / 2]}
            position={[0, 0.125, -0.62]}
            castShadow
            receiveShadow
          />
        </group>

        {/* Pés e rodízios */}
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

        {/* Grades laterais baixas */}
        {([-0.45, 0.45] as const).map((x, index) => (
          <group key={index} position={[x, 0.85, 0.08]}>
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

      {/* ESQUERDA (-X): Coluna de gases + Estetoscópio clínico */}
      <group name="gas_column_and_stethoscope" position={[-1.08, 0, -1.35]}>
        <mesh
          geometry={geometries.gasColumn}
          material={materials.cartWhite}
          position={[0, 0.8, 0]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={geometries.gasGauge}
          material={materials.oxygenBlue}
          rotation={[Math.PI / 2, 0, 0]}
          position={[-0.04, 1.28, 0.07]}
        />
        <mesh
          geometry={geometries.gasGauge}
          material={materials.chromeMetal}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0.04, 1.28, 0.07]}
        />

        {/* Estetoscópio clicável para ausculta */}
        <group
          name="estetoscopio_prop"
          position={[0.13, 1.08, 0.04]}
          {...bindInteractiveProp(
            'Estetoscópio Clínico (clique para ausculta)',
            () => onUseEquipment?.('ESTETOSCOPIO'),
          )}
        >
          <mesh
            geometry={geometries.stethoscopeTube}
            material={materials.bpCuffNavy}
            rotation={[0, 0.3, Math.PI * 0.85]}
            castShadow
          />
          <mesh
            geometry={geometries.stethoscopeHead}
            material={materials.chromeMetal}
            position={[0.06, -0.07, 0.02]}
            rotation={[0, 0, Math.PI / 2]}
          />
        </group>
      </group>

      {/* ESQUERDA (-X): Carrinho móvel de imagem / ultrassom */}
      <group
        name="carrinho_imagem"
        position={[-1.22, 0, -0.18]}
        rotation={[0, 0.42, 0]}
        {...bindInteractiveProp(
          'Aparelho de Imagem / Ultrassom (clique para Exames)',
          () => onOpenExams?.(),
        )}
      >
        <mesh
          geometry={geometries.auxTableBase}
          material={materials.stretcherWheel}
          position={[0, 0.06, 0]}
          castShadow
        />
        <mesh
          geometry={geometries.imagingColumn}
          material={materials.cartWhite}
          position={[0, 0.56, 0]}
          castShadow
        />
        <mesh
          geometry={geometries.imagingConsole}
          material={materials.cartWhite}
          position={[0, 1.02, 0.04]}
          castShadow
        />
        <mesh
          geometry={geometries.imagingScreen}
          material={materials.screenDark}
          position={[0, 1.24, -0.06]}
          rotation={[-0.18, 0, 0]}
          castShadow
        />
        <mesh
          geometry={geometries.ecgScreen}
          material={materials.screenTeal}
          position={[0, 1.24, -0.04]}
          rotation={[-0.18, 0, 0]}
          scale={[1.8, 2.4, 1]}
        />
        {(
          [
            [-0.14, -0.14],
            [0.14, -0.14],
            [-0.14, 0.14],
            [0.14, 0.14],
          ] as const
        ).map(([wx, wz], idx) => (
          <mesh
            key={idx}
            geometry={geometries.stretcherWheel}
            material={materials.stretcherWheel}
            rotation={[0, 0, Math.PI / 2]}
            position={[wx, 0.03, wz]}
          />
        ))}
      </group>

      {/* DIREITA (+X): Carrinho Vermelho de Emergência / Medicação + ECG no topo */}
      <group name="estacao_direita_medicacao" position={[1.18, 0, -0.15]}>
        <group
          name="carrinho_medicacao"
          rotation={[0, -0.45, 0]}
          {...bindInteractiveProp(
            'Carrinho de Medicação e Emergência (clique para Medicar)',
            () => onOpenMedication?.(),
          )}
        >
          <mesh
            geometry={geometries.cartBody}
            material={materials.cartRed}
            position={[0, 0.48, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.cartTopTray}
            material={materials.cartWhite}
            position={[0, 0.915, 0]}
            castShadow
          />
          {[0.24, 0.4, 0.56, 0.72].map((dy, idx) => (
            <group key={idx} position={[0, dy, 0.225]}>
              <mesh
                geometry={geometries.cartDrawer}
                material={materials.cartRedDrawer}
              />
              <mesh
                geometry={geometries.cartHandle}
                material={materials.chromeMetal}
                rotation={[0, 0, Math.PI / 2]}
                position={[0, 0, 0.018]}
              />
            </group>
          ))}
          {(
            [
              [-0.22, -0.16],
              [0.22, -0.16],
              [-0.22, 0.16],
              [0.22, 0.16],
            ] as const
          ).map(([wx, wz], idx) => (
            <mesh
              key={idx}
              geometry={geometries.stretcherWheel}
              material={materials.stretcherWheel}
              rotation={[0, 0, Math.PI / 2]}
              position={[wx, 0.045, wz]}
            />
          ))}

          {/* ECG portátil no topo do carrinho */}
          <group
            name="ecg_aparelho_prop"
            position={[-0.08, 0.975, 0]}
            {...bindInteractiveProp(
              'Eletrocardiógrafo ECG (clique para Exames)',
              () => onOpenExams?.(),
            )}
          >
            <mesh
              geometry={geometries.ecgBody}
              material={materials.cartWhite}
              castShadow
            />
            <mesh
              geometry={geometries.ecgScreen}
              material={materials.screenTeal}
              position={[0, 0.042, -0.02]}
              rotation={[-Math.PI / 2, 0, 0]}
            />
          </group>
        </group>

        {/* Mesa auxiliar de preparo com Aparelho de PA e Oxímetro */}
        <group
          name="mesa_auxiliar"
          position={[0.04, 0, 0.68]}
          rotation={[0, -0.35, 0]}
        >
          <mesh
            geometry={geometries.auxTableBase}
            material={materials.chromeMetal}
            position={[0, 0.02, 0]}
            castShadow
          />
          <mesh
            geometry={geometries.auxTablePole}
            material={materials.chromeMetal}
            position={[0, 0.41, 0]}
            castShadow
          />
          <mesh
            geometry={geometries.auxTableTop}
            material={materials.cartWhite}
            position={[0, 0.81, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.auxTableTray}
            material={materials.chromeMetal}
            position={[0.08, 0.835, 0]}
          />

          {/* Aparelho de PA clicável */}
          <group
            name="aparelho_pa_prop"
            position={[-0.14, 0.87, -0.04]}
            {...bindInteractiveProp(
              'Aparelho de PA (clique para aferir)',
              () => onUseEquipment?.('APARELHO_PA'),
            )}
          >
            <mesh
              geometry={geometries.bpCuff}
              material={materials.bpCuffNavy}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            />
          </group>

          {/* Oxímetro clicável */}
          <group
            name="oximetro_prop"
            position={[-0.12, 0.85, 0.1]}
            {...bindInteractiveProp(
              'Oxímetro de Pulso (clique para acoplar)',
              () => onUseEquipment?.('OXIMETRO'),
            )}
          >
            <mesh
              geometry={geometries.oximeterBox}
              material={materials.oxygenBlue}
              castShadow
            />
          </group>
        </group>
      </group>
    </group>
  );
});

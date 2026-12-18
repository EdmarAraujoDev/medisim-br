import { memo } from 'react';
import { type ThreeEvent, useThree } from '@react-three/fiber';
import type {
  ExaminationCatalogItem,
  ExaminationResultDto,
  InterventionCatalogItem,
  MedicationCatalogItem,
} from '@medisim/shared-types';
import type { PatientPoseId } from '../stores/clinical-ui.store';
import { ActiveExamScreen3D } from './ActiveExamScreen3D';
import {
  getSharedSceneGeometries,
  getSharedSceneMaterials,
} from './scene-resources';

interface ClinicalRoomAndStretcherProps {
  patientName: string;
  patientPose?: PatientPoseId;
  isEconomyMode?: boolean;
  isOxygenActive?: boolean;
  examCatalog?: ExaminationCatalogItem[];
  medications?: MedicationCatalogItem[];
  interventions?: InterventionCatalogItem[];
  latestImageExam?: ExaminationResultDto;
  onOpenExamPreselect?: (examCode: string | null) => void;
  onOpenMedicationPreselect?: (medicationCode: string | null) => void;
  onOpenInterventionPreselect?: (interventionCode: string | null) => void;
  onToggleOxygen?: () => void;
  onUseEquipment?: (equipmentCode: string) => void;
  onReadThermometer?: () => void;
  onExpandExamImage?: (url: string, alt: string, title: string) => void;
  hoverLabelRef?: { current: HTMLSpanElement | null };
}

const ELEVATED_BACKREST_PITCH = 0.52;

const BLOOD_EXAM_CODES = new Set([
  'HEMOGRAMA',
  'FUNCAO_RENAL',
  'TROPONINA',
  'PCR',
  'COAGULOGRAMA',
  'BHCG',
  'DIMERO_D',
]);

export const ClinicalRoomAndStretcher = memo(function ClinicalRoomAndStretcher({
  patientName,
  patientPose = 'supine',
  isEconomyMode = false,
  isOxygenActive = false,
  examCatalog = [],
  medications = [],
  interventions = [],
  latestImageExam,
  onOpenExamPreselect,
  onOpenMedicationPreselect,
  onOpenInterventionPreselect,
  onToggleOxygen,
  onUseEquipment,
  onReadThermometer,
  onExpandExamImage,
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

  // Mapeia exames disponíveis no cenário para objetos 3D sobre a mesa vermelha
  const glycemiaExam = examCatalog.find((e) => e.code.includes('GLICEMIA'));
  const bloodExams = examCatalog.filter((e) => BLOOD_EXAM_CODES.has(e.code));
  const gasoExam = examCatalog.find((e) => e.code === 'GASOMETRIA');
  const ecgExam = examCatalog.find((e) => e.code === 'ECG');
  const imagingExams = examCatalog.filter((e) => e.category === 'IMAGING');
  const urineExam = examCatalog.find(
    (e) => e.code.includes('URINA') || e.code === 'EAS',
  );

  const safeMed0 = medications[0];
  const safeMed1 = medications[1] ?? medications[0];
  const safeMed2 = medications[2] ?? medications[0];
  const int0 = interventions[0];
  const int1 = interventions[1] ?? interventions[0];

  const capMaterials = [
    materials.capPurple,
    materials.capYellow,
    materials.capBlue,
    materials.capRed,
  ];

  return (
    <group name="clinical_room_and_stretcher">
      {/* Piso clínico + demarcação */}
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

      {/* Parede de fundo, régua clínica e Tela Auxiliar de Exames na parede */}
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
      <group name="wall_aux_exam_display" position={[-0.22, 1.88, -2.06]}>
        <mesh
          geometry={geometries.wallAuxFrame}
          material={materials.screenDark}
          castShadow
        />
        <ActiveExamScreen3D
          geometry={geometries.wallAuxPlane}
          position={[0, 0, 0.022]}
          latestImageExam={latestImageExam}
          patientName={patientName}
          onExpandImage={onExpandExamImage}
          hoverLabelRef={hoverLabelRef}
        />
      </group>

      {/* Maca hospitalar articulada central */}
      <group name="hospital_stretcher">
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

      {/* ESQUERDA (-X): Sistema de Oxigênio (Cilindro + Fluxômetro) + Estetoscópio */}
      <group name="gas_column_and_stethoscope" position={[-1.08, 0, -1.35]}>
        <mesh
          geometry={geometries.gasColumn}
          material={materials.cartWhite}
          position={[0, 0.8, 0]}
          castShadow
          receiveShadow
        />
        {/* Cilindro e fluxômetro de O2 clicáveis */}
        <group
          name="sistema_oxigenio"
          {...bindInteractiveProp(
            isOxygenActive
              ? 'Sistema de Oxigênio ativo (clique para desativar máscara)'
              : 'Sistema de Oxigênio (clique para ativar oxigenoterapia)',
            () => onToggleOxygen?.(),
          )}
        >
          <mesh
            geometry={geometries.oxygenCylinder}
            material={materials.oxygenGreen}
            position={[-0.16, 0.48, 0]}
            castShadow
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
        </group>

        {/* Estetoscópio clicável */}
        <group
          name="estetoscopio_prop"
          position={[0.14, 1.08, 0.04]}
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

      {/* ESQUERDA (-X): Aparelho de Ultrassom / Raio-X Móvel com Tela Ativa */}
      <group
        name="carrinho_imagem"
        position={[-1.24, 0, -0.18]}
        rotation={[0, 0.45, 0]}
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
          position={[0, 1.26, -0.06]}
          rotation={[-0.16, 0, 0]}
          castShadow
        />
        <ActiveExamScreen3D
          geometry={geometries.imagingDisplayPlane}
          position={[0, 1.26, -0.041]}
          rotation={[-0.16, 0, 0]}
          latestImageExam={latestImageExam}
          patientName={patientName}
          onExpandImage={onExpandExamImage}
          hoverLabelRef={hoverLabelRef}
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

      {/* BOMBA DE INFUSÃO presa ao suporte lateral */}
      <group
        name="bomba_infusao_prop"
        position={[0.58, 1.15, -0.1]}
        {...bindInteractiveProp(
          'Bomba de Infusão IV (clique para controle de medicação IV)',
          () => onOpenMedicationPreselect?.(safeMed2?.code ?? null),
        )}
      >
        <mesh
          geometry={geometries.infusionPump}
          material={materials.cartWhite}
          castShadow
        />
        <mesh
          geometry={geometries.ecgScreen}
          material={materials.screenTeal}
          position={[-0.02, 0.02, 0.062]}
          scale={[0.75, 0.85, 1]}
        />
      </group>

      {/* DIREITA (+X): MESA VERMELHA DE EXAMES + DESFIBRILADOR + ASPIRADOR */}
      <group name="estacao_direita_medicacao" position={[1.18, 0, -0.15]}>
        <group name="carrinho_vermelho_exames" rotation={[0, -0.45, 0]}>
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
            <group key={idx} position={[0, dy, 0.245]}>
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
              [-0.24, -0.18],
              [0.24, -0.18],
              [-0.24, 0.18],
              [0.24, 0.18],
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

          {/* ECG 12 derivações + eletrodos clicáveis */}
          <group
            name="ecg_aparelho_prop"
            position={[-0.17, 0.97, -0.11]}
            {...bindInteractiveProp(
              ecgExam
                ? `Solicitar: ${ecgExam.name}`
                : 'Eletrocardiógrafo ECG (clique para exames)',
              () => onOpenExamPreselect?.(ecgExam?.code ?? null),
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
              position={[0, 0.04, -0.02]}
              rotation={[-Math.PI / 2, 0, 0]}
            />
            {([-0.05, 0, 0.05] as const).map((ex, idx) => (
              <mesh
                key={idx}
                geometry={geometries.ecgElectrode}
                material={capMaterials[idx % capMaterials.length]!}
                position={[ex, -0.03, 0.12]}
              />
            ))}
          </group>

          {/* Desfibrilador / Cardioversor com pás encaixadas */}
          <group
            name="desfibrilador_prop"
            position={[0.16, 1.03, -0.11]}
            {...bindInteractiveProp(
              'Desfibrilador / Cardioversor (clique para controle cardíaco)',
              () => onOpenInterventionPreselect?.(int0?.code ?? null),
            )}
          >
            <mesh
              geometry={geometries.defibBody}
              material={materials.cartWhite}
              castShadow
            />
            <mesh
              geometry={geometries.ecgScreen}
              material={materials.screenDark}
              position={[0, 0.03, 0.112]}
            />
            <mesh
              geometry={geometries.defibPaddle}
              material={materials.cartRed}
              position={[-0.08, 0.11, 0.02]}
            />
            <mesh
              geometry={geometries.defibPaddle}
              material={materials.cartRed}
              position={[0.08, 0.11, 0.02]}
            />
          </group>

          {/* Aspirador de secreções acoplado na lateral do carrinho */}
          <group
            name="aspirador_secrecoes_prop"
            position={[0.37, 0.65, 0]}
            {...bindInteractiveProp(
              'Aspirador de Secreções (clique para vias aéreas/intervenção)',
              () => onOpenInterventionPreselect?.(int1?.code ?? null),
            )}
          >
            <mesh
              geometry={geometries.suctionCanister}
              material={materials.glassClear}
              castShadow
            />
            <mesh
              geometry={geometries.urineCap}
              material={materials.oxygenBlue}
              position={[0, 0.115, 0]}
              scale={[2.2, 1, 2.2]}
            />
          </group>

          {/* OBJETOS DE EXAMES NO TOPO DA MESA VERMELHA (CLIQUE DIRETO) */}
          {/* 1. Glicemia Capilar (glicosímetro + tira) */}
          <group
            name="prop_exam_glicemia"
            position={[-0.22, 0.945, 0.15]}
            {...bindInteractiveProp(
              glycemiaExam
                ? `Solicitar: ${glycemiaExam.name}`
                : 'Solicitar: Glicemia Capilar',
              () => onOpenExamPreselect?.(glycemiaExam?.code ?? null),
            )}
          >
            <mesh
              geometry={geometries.glucometerBody}
              material={materials.screenDark}
              castShadow
            />
            <mesh
              geometry={geometries.glucometerStrip}
              material={materials.cartWhite}
              position={[0, 0.005, 0.055]}
            />
          </group>

          {/* 2. Rack com tubos a vácuo coloridos (Hemograma, Função Renal, Troponina, PCR) */}
          <group name="prop_exam_blood_rack" position={[-0.04, 0.95, 0.14]}>
            <mesh
              geometry={geometries.tubeRack}
              material={materials.chromeMetal}
              castShadow
            />
            {(bloodExams.length > 0 ? bloodExams.slice(0, 4) : [null]).map(
              (exam, idx) => (
                <group
                  key={exam?.code ?? `tube-${idx}`}
                  position={[-0.036 + idx * 0.024, 0.025, 0]}
                  {...bindInteractiveProp(
                    exam
                      ? `Solicitar: ${exam.name}`
                      : 'Solicitar: Exames Laboratoriais',
                    () => onOpenExamPreselect?.(exam?.code ?? null),
                  )}
                >
                  <mesh
                    geometry={geometries.bloodTube}
                    material={materials.glassClear}
                  />
                  <mesh
                    geometry={geometries.bloodTubeCap}
                    material={capMaterials[idx % capMaterials.length]!}
                    position={[0, 0.036, 0]}
                  />
                </group>
              ),
            )}
          </group>

          {/* 3. Seringa heparinizada (Gasometria) */}
          {gasoExam || !isEconomyMode ? (
            <group
              name="prop_exam_gasometria"
              position={[0.11, 0.945, 0.14]}
              rotation={[0, 0.3, Math.PI / 2]}
              {...bindInteractiveProp(
                gasoExam
                  ? `Solicitar: ${gasoExam.name}`
                  : 'Solicitar: Gasometria Arterial',
                () => onOpenExamPreselect?.(gasoExam?.code ?? null),
              )}
            >
              <mesh
                geometry={geometries.syringeBody}
                material={materials.glassClear}
              />
              <mesh
                geometry={geometries.syringePlunger}
                material={materials.capRed}
                position={[0, 0.045, 0]}
              />
            </group>
          ) : null}

          {/* 4. Frasco coletor (Urina EAS / Coleta) */}
          {urineExam || !isEconomyMode ? (
            <group
              name="prop_exam_urina"
              position={[0.22, 0.96, 0.05]}
              {...bindInteractiveProp(
                urineExam
                  ? `Solicitar: ${urineExam.name}`
                  : 'Solicitar: Exames Laboratoriais',
                () => onOpenExamPreselect?.(urineExam?.code ?? bloodExams[0]?.code ?? null),
              )}
            >
              <mesh
                geometry={geometries.urineCup}
                material={materials.glassClear}
              />
              <mesh
                geometry={geometries.urineCap}
                material={materials.capYellow}
                position={[0, 0.032, 0]}
              />
            </group>
          ) : null}

          {/* 5. Cassete Raio-X / Transdutor de Imagem */}
          {imagingExams.length > 0 ? (
            <group
              name="prop_exam_imagem"
              position={[0.17, 0.945, 0.16]}
              {...bindInteractiveProp(
                `Solicitar: ${imagingExams[0]!.name}`,
                () => onOpenExamPreselect?.(imagingExams[0]!.code),
              )}
            >
              <mesh
                geometry={geometries.xrayCassette}
                material={materials.screenDark}
                castShadow
              />
              <mesh
                geometry={geometries.ultrasoundProbe}
                material={materials.cartWhite}
                position={[-0.04, 0.02, 0.02]}
                rotation={[0, 0.5, Math.PI / 2]}
              />
            </group>
          ) : null}
        </group>

        {/* MESA AUXILIAR DE INOX (MEDICAÇÃO E INTERVENÇÃO — CLIQUE DIRETO) */}
        <group
          name="mesa_auxiliar"
          position={[0.04, 0, 0.72]}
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
            material={materials.chromeMetal}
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
            position={[-0.21, 0.87, -0.09]}
            {...bindInteractiveProp(
              'Esfigmomanômetro / PA (clique para aferir PA)',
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
            position={[-0.2, 0.85, 0.05]}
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

          {/* Termômetro clínico clicável */}
          <group
            name="termometro_prop"
            position={[-0.2, 0.838, 0.14]}
            rotation={[0, 0.25, Math.PI / 2]}
            {...bindInteractiveProp(
              'Termômetro Clínico (clique para leitura de temperatura)',
              () => onReadThermometer?.(),
            )}
          >
            <mesh
              geometry={geometries.thermometerBody}
              material={materials.cartWhite}
            />
          </group>

          {/* Frascos-ampola coloridos (Medicação 1 e 2) */}
          <group
            name="prop_med_vial_1"
            position={[0.02, 0.865, -0.05]}
            {...bindInteractiveProp(
              safeMed0
                ? `Medicação: ${safeMed0.name}`
                : 'Abrir Estação de Medicação',
              () => onOpenMedicationPreselect?.(safeMed0?.code ?? null),
            )}
          >
            <mesh
              geometry={geometries.vialBottle}
              material={materials.glassClear}
            />
            <mesh
              geometry={geometries.vialCap}
              material={materials.capBlue}
              position={[0, 0.027, 0]}
            />
          </group>

          <group
            name="prop_med_vial_2"
            position={[0.065, 0.865, -0.05]}
            {...bindInteractiveProp(
              safeMed1
                ? `Medicação: ${safeMed1.name}`
                : 'Abrir Estação de Medicação',
              () => onOpenMedicationPreselect?.(safeMed1?.code ?? null),
            )}
          >
            <mesh
              geometry={geometries.vialBottle}
              material={materials.glassClear}
            />
            <mesh
              geometry={geometries.vialCap}
              material={materials.capPurple}
              position={[0, 0.027, 0]}
            />
          </group>

          {/* Cartela de comprimidos */}
          <group
            name="prop_med_blister"
            position={[0.14, 0.85, -0.03]}
            {...bindInteractiveProp(
              safeMed2
                ? `Medicação: ${safeMed2.name}`
                : 'Abrir Estação de Medicação',
              () => onOpenMedicationPreselect?.(safeMed2?.code ?? null),
            )}
          >
            <mesh
              geometry={geometries.blisterPack}
              material={materials.cartWhite}
            />
          </group>

          {/* Seringa pronta na bandeja */}
          <group
            name="prop_med_syringe"
            position={[0.08, 0.852, 0.04]}
            rotation={[0, 0.15, Math.PI / 2]}
            {...bindInteractiveProp(
              'Seringa preparada (clique para Medicação IV/IM)',
              () => onOpenMedicationPreselect?.(safeMed0?.code ?? null),
            )}
          >
            <mesh
              geometry={geometries.syringeBody}
              material={materials.glassClear}
            />
            <mesh
              geometry={geometries.syringePlunger}
              material={materials.capBlue}
              position={[0, 0.04, 0]}
            />
          </group>

          {/* Frasco de álcool / antisséptico + gaze + esparadrapo + algodão (Intervenção) */}
          <group
            name="prop_int_antiseptic"
            position={[-0.06, 0.875, -0.14]}
            {...bindInteractiveProp(
              int0
                ? `Intervenção: ${int0.name}`
                : 'Abrir Intervenções / Procedimentos',
              () => onOpenInterventionPreselect?.(int0?.code ?? null),
            )}
          >
            <mesh
              geometry={geometries.antisepticBottle}
              material={materials.oxygenBlue}
              castShadow
            />
          </group>

          <group
            name="prop_int_gloves"
            position={[0.18, 0.855, 0.13]}
            {...bindInteractiveProp(
              int1
                ? `Intervenção: ${int1.name}`
                : 'Caixa de Luvas (clique para Intervenções)',
              () => onOpenInterventionPreselect?.(int1?.code ?? null),
            )}
          >
            <mesh
              geometry={geometries.gloveBox}
              material={materials.gloveBoxTeal}
              castShadow
            />
          </group>

          {!isEconomyMode ? (
            <>
              <mesh
                geometry={geometries.gauzePad}
                material={materials.stretcherPillow}
                position={[0.15, 0.85, 0.04]}
              />
              <mesh
                geometry={geometries.tapeRoll}
                material={materials.stretcherPillow}
                position={[0.02, 0.84, 0.13]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <mesh
                geometry={geometries.cottonBall}
                material={materials.stretcherPillow}
                position={[-0.08, 0.838, 0.14]}
              />
              <mesh
                geometry={geometries.cottonBall}
                material={materials.stretcherPillow}
                position={[-0.055, 0.838, 0.15]}
              />
            </>
          ) : null}

          {/* Caixa Descarpack amarela */}
          <group
            name="prop_descarpack"
            position={[0.24, 0.905, -0.14]}
            {...bindInteractiveProp(
              'Caixa Descarpack — Descarte de Perfurocortantes',
              () => onOpenInterventionPreselect?.(int0?.code ?? null),
            )}
          >
            <mesh
              geometry={geometries.descarpackBox}
              material={materials.descarpackYellow}
              castShadow
            />
          </group>
        </group>
      </group>
    </group>
  );
});

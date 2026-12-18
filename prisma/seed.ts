import { PrismaClient, type Prisma } from '@prisma/client';
import type { PatientState } from '@medisim/shared-types';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const initialState: PatientState = {
    vitalSigns: {
      bloodPressureSystolic: 128,
      bloodPressureDiastolic: 82,
      heartRate: 76,
      respiratoryRate: 16,
      temperatureCelsius: 36.6,
      oxygenSaturation: 98,
      painScale: 1,
      recordedAt: '2026-12-18T10:00:00.000Z',
    },
    consciousnessLevel: 'Lúcido e orientado em tempo e espaço (Glasgow 15)',
    generalAppearance:
      'Bom estado geral, corado, hidratado, acianótico, anictérico e afebril.',
    evolutionNotes: [
      'Admissão em consultório simulado para avaliação dermatológica.',
      'Lesão visível em face anterior do antebraço direito aguardando inspeção e registro.',
    ],
    activeLesions: [
      {
        id: 'lesao-antebraco-direito-01',
        bodyRegion: 'RIGHT_FOREARM',
        label: 'Lesão eritematosa em antebraço direito',
        positionOffset: [0.0, 0.02, 0.038],
        radius: 0.028,
        colorHex: '#c94a4a',
        description:
          'Placa eritematosa descamativa ovalada (~2,5 cm) na face anterior do antebraço direito.',
      },
    ],
  };

  const patient = await prisma.patient.upsert({
    where: { medicalRecordCode: 'MED-2026-0001' },
    update: {
      name: 'Roberto Almeida',
      age: 52,
      sex: 'MASCULINO',
      isFictional: true,
    },
    create: {
      name: 'Roberto Almeida',
      age: 52,
      sex: 'MASCULINO',
      medicalRecordCode: 'MED-2026-0001',
      isFictional: true,
    },
  });

  await prisma.patientRecord.upsert({
    where: { patientId: patient.id },
    update: {
      chiefComplaint:
        'Lesão cutânea avermelhada e descamativa no antebraço direito há cerca de 3 semanas.',
      clinicalHistory:
        'Caso clínico 100% fictício para fins educacionais. Paciente refere surgimento gradual de placa avermelhada no antebraço direito após exposição solar frequente em atividade de jardinagem. Relata prurido leve ocasional, sem dor intensa, secreção ou febre. Hipertensão arterial sistêmica controlada.',
      allergies: [
        'Dipirona (relato prévio de urticária)',
        'Látex (irritação cutânea leve)',
      ],
      medications: [
        'Losartana potássica 50 mg (1x ao dia, uso contínuo)',
        'Protetor solar FPS 50 (uso irregular)',
      ],
      notes:
        'Dados simulados para treinamento de exame físico externo e registro de achados dermatológicos.',
    },
    create: {
      patientId: patient.id,
      chiefComplaint:
        'Lesão cutânea avermelhada e descamativa no antebraço direito há cerca de 3 semanas.',
      clinicalHistory:
        'Caso clínico 100% fictício para fins educacionais. Paciente refere surgimento gradual de placa avermelhada no antebraço direito após exposição solar frequente em atividade de jardinagem. Relata prurido leve ocasional, sem dor intensa, secreção ou febre. Hipertensão arterial sistêmica controlada.',
      allergies: [
        'Dipirona (relato prévio de urticária)',
        'Látex (irritação cutânea leve)',
      ],
      medications: [
        'Losartana potássica 50 mg (1x ao dia, uso contínuo)',
        'Protetor solar FPS 50 (uso irregular)',
      ],
      notes:
        'Dados simulados para treinamento de exame físico externo e registro de achados dermatológicos.',
    },
  });

  const scenario = await prisma.scenario.upsert({
    where: { slug: 'roberto-almeida-dermatologia-antebraco' },
    update: {
      patientId: patient.id,
      title: 'Avaliação Dermatológica — Lesão em Antebraço Direito',
      description:
        'Cenário educacional de inspeção cutânea em paciente adulto com placa eritematosa descamativa em antebraço direito.',
      specialty: 'Dermatologia / Clínica Médica',
      initialState: initialState as unknown as Prisma.InputJsonValue,
    },
    create: {
      patientId: patient.id,
      slug: 'roberto-almeida-dermatologia-antebraco',
      title: 'Avaliação Dermatológica — Lesão em Antebraço Direito',
      description:
        'Cenário educacional de inspeção cutânea em paciente adulto com placa eritematosa descamativa em antebraço direito.',
      specialty: 'Dermatologia / Clínica Médica',
      initialState: initialState as unknown as Prisma.InputJsonValue,
    },
  });

  console.info('Seed concluído com sucesso:', {
    patientId: patient.id,
    patientName: patient.name,
    scenarioId: scenario.id,
    scenarioSlug: scenario.slug,
  });
}

main()
  .catch((error: unknown) => {
    console.error('Erro ao executar seed do banco de dados:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

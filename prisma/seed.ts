import { PrismaClient, type Prisma } from '@prisma/client';
import {
  DEMO_USERS,
  SCENARIO_CASES,
  getInitials,
} from '@medisim/clinical-rules';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  for (const demoUser of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(demoUser.password, 10);
    await prisma.user.upsert({
      where: { email: demoUser.email.toLowerCase() },
      update: {
        name: demoUser.name,
        passwordHash,
        role: demoUser.role,
        institution: demoUser.institution,
        courseOrSpecialty: demoUser.courseOrSpecialty,
        avatarInitials: getInitials(demoUser.name),
      },
      create: {
        name: demoUser.name,
        email: demoUser.email.toLowerCase(),
        passwordHash,
        role: demoUser.role,
        institution: demoUser.institution,
        courseOrSpecialty: demoUser.courseOrSpecialty,
        avatarInitials: getInitials(demoUser.name),
      },
    });
  }

  const seededScenarios: Array<{ slug: string; patientName: string }> = [];

  for (const scenarioCase of SCENARIO_CASES) {
    const patient = await prisma.patient.upsert({
      where: { medicalRecordCode: scenarioCase.patient.medicalRecordCode },
      update: {
        name: scenarioCase.patient.name,
        age: scenarioCase.patient.age,
        sex: scenarioCase.patient.sex,
        weightKg: scenarioCase.patient.weightKg,
        isFictional: true,
      },
      create: {
        name: scenarioCase.patient.name,
        age: scenarioCase.patient.age,
        sex: scenarioCase.patient.sex,
        weightKg: scenarioCase.patient.weightKg,
        medicalRecordCode: scenarioCase.patient.medicalRecordCode,
        isFictional: true,
      },
    });

    await prisma.patientRecord.upsert({
      where: { patientId: patient.id },
      update: {
        chiefComplaint: scenarioCase.record.chiefComplaint,
        clinicalHistory: scenarioCase.record.clinicalHistory,
        allergies: scenarioCase.record.allergies,
        medications: scenarioCase.record.medications,
        notes: scenarioCase.record.notes,
      },
      create: {
        patientId: patient.id,
        chiefComplaint: scenarioCase.record.chiefComplaint,
        clinicalHistory: scenarioCase.record.clinicalHistory,
        allergies: scenarioCase.record.allergies,
        medications: scenarioCase.record.medications,
        notes: scenarioCase.record.notes,
      },
    });

    const scenario = await prisma.scenario.upsert({
      where: { slug: scenarioCase.slug },
      update: {
        patientId: patient.id,
        title: scenarioCase.title,
        description: scenarioCase.description,
        specialty: scenarioCase.specialty,
        difficulty: scenarioCase.difficulty,
        triageLevel: scenarioCase.triageLevel,
        estimatedMinutes: scenarioCase.estimatedMinutes,
        sceneConfig: scenarioCase.sceneConfig as unknown as Prisma.InputJsonValue,
        initialState: scenarioCase.initialState as unknown as Prisma.InputJsonValue,
        scenarioRules:
          scenarioCase.scenarioRules as unknown as Prisma.InputJsonValue,
        evaluationCriteria:
          scenarioCase.evaluationCriteria as unknown as Prisma.InputJsonValue,
      },
      create: {
        patientId: patient.id,
        slug: scenarioCase.slug,
        title: scenarioCase.title,
        description: scenarioCase.description,
        specialty: scenarioCase.specialty,
        difficulty: scenarioCase.difficulty,
        triageLevel: scenarioCase.triageLevel,
        estimatedMinutes: scenarioCase.estimatedMinutes,
        sceneConfig: scenarioCase.sceneConfig as unknown as Prisma.InputJsonValue,
        initialState: scenarioCase.initialState as unknown as Prisma.InputJsonValue,
        scenarioRules:
          scenarioCase.scenarioRules as unknown as Prisma.InputJsonValue,
        evaluationCriteria:
          scenarioCase.evaluationCriteria as unknown as Prisma.InputJsonValue,
      },
    });

    for (const exam of scenarioCase.examinations) {
      await prisma.examination.upsert({
        where: {
          scenarioId_code: {
            scenarioId: scenario.id,
            code: exam.code,
          },
        },
        update: {
          name: exam.name,
          category: exam.category,
          description: exam.description,
          processingDelayMs: exam.processingDelayMs,
          allergenKeywords: exam.allergenKeywords ?? [],
          resultTemplate: exam.resultTemplate as unknown as Prisma.InputJsonValue,
        },
        create: {
          scenarioId: scenario.id,
          code: exam.code,
          name: exam.name,
          category: exam.category,
          description: exam.description,
          processingDelayMs: exam.processingDelayMs,
          allergenKeywords: exam.allergenKeywords ?? [],
          resultTemplate: exam.resultTemplate as unknown as Prisma.InputJsonValue,
        },
      });
    }

    await prisma.medication.deleteMany({
      where: {
        scenarioId: scenario.id,
        code: { notIn: scenarioCase.medications.map((m) => m.code) },
      },
    });

    for (const med of scenarioCase.medications) {
      const payload = {
        name: med.name,
        presentation: med.presentation,
        dosage: med.dosage,
        route: med.route,
        description: med.description,
        allergenKeywords: med.allergenKeywords,
        isSafeInScenario: med.isSafeInScenario,
        isAvailable: true,
        simulatedEffects: {
          summary: med.effectSummary,
          ...(med.effect ?? {}),
        } as Prisma.InputJsonValue,
      };
      await prisma.medication.upsert({
        where: {
          scenarioId_code: {
            scenarioId: scenario.id,
            code: med.code,
          },
        },
        update: payload,
        create: {
          scenarioId: scenario.id,
          code: med.code,
          ...payload,
        },
      });
    }

    await prisma.intervention.deleteMany({
      where: {
        scenarioId: scenario.id,
        code: { notIn: scenarioCase.interventions.map((i) => i.code) },
      },
    });

    for (const item of scenarioCase.interventions) {
      const payload = {
        name: item.name,
        category: item.category,
        description: item.description,
        allergenKeywords: item.allergenKeywords,
        isAllowedInScenario: item.isAllowedInScenario,
      };
      await prisma.intervention.upsert({
        where: {
          scenarioId_code: {
            scenarioId: scenario.id,
            code: item.code,
          },
        },
        update: payload,
        create: {
          scenarioId: scenario.id,
          code: item.code,
          ...payload,
        },
      });
    }

    for (const equipment of scenarioCase.equipments) {
      const payload = {
        name: equipment.name,
        category: equipment.category,
        description: equipment.description,
        isAvailable: equipment.isAvailable,
        status: equipment.status,
      };
      await prisma.equipment.upsert({
        where: {
          scenarioId_code: {
            scenarioId: scenario.id,
            code: equipment.code,
          },
        },
        update: payload,
        create: {
          scenarioId: scenario.id,
          code: equipment.code,
          ...payload,
        },
      });
    }

    seededScenarios.push({
      slug: scenarioCase.slug,
      patientName: scenarioCase.patient.name,
    });
  }

  console.info('Seed concluído com sucesso:', {
    usersCount: DEMO_USERS.length,
    scenariosCount: seededScenarios.length,
    scenarios: seededScenarios,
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

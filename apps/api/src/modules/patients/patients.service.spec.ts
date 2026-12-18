import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { PatientsService } from './patients.service';

const baseDate = new Date('2026-12-18T10:00:00.000Z');

describe('PatientsService', () => {
  it('lista pacientes fictícios com prontuário', async () => {
    const prismaMock = {
      patient: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: '11111111-1111-4111-8111-111111111111',
            name: 'Roberto Almeida',
            age: 52,
            sex: 'MASCULINO',
            medicalRecordCode: 'MED-2026-0001',
            isFictional: true,
            createdAt: baseDate,
            updatedAt: baseDate,
            record: {
              id: '22222222-2222-4222-8222-222222222222',
              patientId: '11111111-1111-4111-8111-111111111111',
              chiefComplaint: 'Lesão cutânea no antebraço direito',
              clinicalHistory: 'Histórico fictício',
              allergies: ['Dipirona'],
              medications: ['Losartana 50 mg'],
              notes: null,
              createdAt: baseDate,
              updatedAt: baseDate,
            },
          },
        ]),
      },
    } as unknown as PrismaService;

    const service = new PatientsService(prismaMock);
    const patients = await service.findAll();

    expect(patients).toHaveLength(1);
    expect(patients[0]?.name).toBe('Roberto Almeida');
    expect(patients[0]?.record?.chiefComplaint).toContain('antebraço direito');
  });

  it('lança NotFoundException quando paciente não existe', async () => {
    const prismaMock = {
      patient: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new PatientsService(prismaMock);

    await expect(
      service.findOne('99999999-9999-4999-8999-999999999999'),
    ).rejects.toThrow(NotFoundException);
  });
});

import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { PatientWithRecord } from '@medisim/shared-types';
import { mapPatientWithRecord } from '../../common/mappers/clinical.mapper';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PatientsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async findAll(): Promise<PatientWithRecord[]> {
    const patients = await this.prisma.patient.findMany({
      include: { record: true },
      orderBy: { createdAt: 'asc' },
    });

    return patients.map(mapPatientWithRecord);
  }

  async findOne(id: string): Promise<PatientWithRecord> {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      include: { record: true },
    });

    if (!patient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    return mapPatientWithRecord(patient);
  }
}

import { Controller, Get, Inject, Param } from '@nestjs/common';
import type { PatientWithRecord } from '@medisim/shared-types';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PatientsService } from './patients.service';

const patientIdSchema = z.string().uuid('Identificador do paciente inválido.');

@Controller('patients')
export class PatientsController {
  constructor(
    @Inject(PatientsService) private readonly patientsService: PatientsService,
  ) {}

  @Get()
  findAll(): Promise<PatientWithRecord[]> {
    return this.patientsService.findAll();
  }

  @Get(':id')
  findOne(
    @Param('id', new ZodValidationPipe(patientIdSchema)) id: string,
  ): Promise<PatientWithRecord> {
    return this.patientsService.findOne(id);
  }
}

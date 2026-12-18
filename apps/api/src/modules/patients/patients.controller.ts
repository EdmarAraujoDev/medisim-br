import { Controller, Get, Inject, Param, UseGuards } from '@nestjs/common';
import type { PatientWithRecord } from '@medisim/shared-types';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PatientsService } from './patients.service';

const patientIdSchema = z.string().uuid('Identificador do paciente inválido.');

@Controller('patients')
@UseGuards(JwtAuthGuard)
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

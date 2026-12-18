import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import type {
  AdministerMedicationResponse,
  EvaluationReportDto,
  InterventionCatalogItem,
  MedicationCatalogItem,
  PerformInterventionResponse,
} from '@medisim/shared-types';
import {
  administerMedicationSchema,
  diagnosisSchema,
  dischargeSchema,
  performInterventionSchema,
  type AdministerMedicationInput,
  type DiagnosisInput,
  type DischargeInput,
  type PerformInterventionInput,
} from '@medisim/validators';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SessionOwnerGuard } from '../auth/session-owner.guard';
import { CareClosureService } from './care-closure.service';

const sessionIdSchema = z.string().uuid('Identificador da sessão inválido.');

@Controller('sessions')
@UseGuards(JwtAuthGuard, SessionOwnerGuard)
export class CareClosureController {
  constructor(
    @Inject(CareClosureService)
    private readonly careClosureService: CareClosureService,
  ) {}

  @Get(':id/medications/catalog')
  getMedicationCatalog(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
  ): Promise<MedicationCatalogItem[]> {
    return this.careClosureService.getMedicationCatalog(id);
  }

  @Post(':id/medications')
  administerMedication(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
    @Body(new ZodValidationPipe(administerMedicationSchema))
    body: AdministerMedicationInput,
  ): Promise<AdministerMedicationResponse> {
    return this.careClosureService.administerMedication(id, body);
  }

  @Get(':id/interventions/catalog')
  getInterventionCatalog(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
  ): Promise<InterventionCatalogItem[]> {
    return this.careClosureService.getInterventionCatalog(id);
  }

  @Post(':id/interventions')
  performIntervention(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
    @Body(new ZodValidationPipe(performInterventionSchema))
    body: PerformInterventionInput,
  ): Promise<PerformInterventionResponse> {
    return this.careClosureService.performIntervention(id, body);
  }

  @Post(':id/diagnosis')
  saveDiagnosis(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
    @Body(new ZodValidationPipe(diagnosisSchema)) body: DiagnosisInput,
  ) {
    return this.careClosureService.saveDiagnosis(id, body);
  }

  @Post(':id/discharge')
  dischargeSession(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
    @Body(new ZodValidationPipe(dischargeSchema)) body: DischargeInput,
  ) {
    return this.careClosureService.dischargeSession(id, body);
  }

  @Get(':id/evaluation')
  getEvaluation(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
  ): Promise<EvaluationReportDto> {
    return this.careClosureService.getEvaluation(id);
  }
}

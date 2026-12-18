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
  ExaminationCatalogItem,
  ExaminationResultDto,
} from '@medisim/shared-types';
import {
  requestExaminationSchema,
  type RequestExaminationInput,
} from '@medisim/validators';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SessionOwnerGuard } from '../auth/session-owner.guard';
import { ExaminationsService } from './examinations.service';

const sessionIdSchema = z.string().uuid('Identificador da sessão inválido.');

@Controller('sessions')
@UseGuards(JwtAuthGuard, SessionOwnerGuard)
export class ExaminationsController {
  constructor(
    @Inject(ExaminationsService)
    private readonly examinationsService: ExaminationsService,
  ) {}

  @Get(':id/examinations/catalog')
  getCatalog(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
  ): Promise<ExaminationCatalogItem[]> {
    return this.examinationsService.getCatalog(id);
  }

  @Post(':id/examinations')
  requestExamination(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
    @Body(new ZodValidationPipe(requestExaminationSchema))
    body: RequestExaminationInput,
  ): Promise<ExaminationResultDto> {
    return this.examinationsService.requestExamination(id, body);
  }

  @Get(':id/examinations')
  listRequested(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
  ): Promise<ExaminationResultDto[]> {
    return this.examinationsService.listRequested(id);
  }
}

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
  EquipmentItemDto,
  UseEquipmentResponse,
} from '@medisim/shared-types';
import {
  equipmentIdParamSchema,
  type UseEquipmentInput,
  useEquipmentSchema,
} from '@medisim/validators';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SessionOwnerGuard } from '../auth/session-owner.guard';
import { EquipmentsService } from './equipments.service';

const sessionIdSchema = z.string().uuid('Identificador da sessão inválido.');

@Controller('sessions')
@UseGuards(JwtAuthGuard, SessionOwnerGuard)
export class EquipmentsController {
  constructor(
    @Inject(EquipmentsService)
    private readonly equipmentsService: EquipmentsService,
  ) {}

  @Get(':id/equipments')
  listSessionEquipments(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
  ): Promise<EquipmentItemDto[]> {
    return this.equipmentsService.listSessionEquipments(id);
  }

  @Post(':id/equipments/:equipmentId/use')
  useEquipment(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
    @Param('equipmentId', new ZodValidationPipe(equipmentIdParamSchema))
    equipmentId: string,
    @Body(new ZodValidationPipe(useEquipmentSchema)) body: UseEquipmentInput,
  ): Promise<UseEquipmentResponse> {
    return this.equipmentsService.useEquipment(id, equipmentId, body);
  }
}

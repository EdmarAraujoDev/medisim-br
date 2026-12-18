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
  ScenarioRules,
  SimulationStepResponse,
} from '@medisim/shared-types';
import {
  simulationStepSchema,
  type SimulationStepInput,
} from '@medisim/validators';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SessionOwnerGuard } from '../auth/session-owner.guard';
import { SimulationService } from './simulation.service';

const sessionIdSchema = z.string().uuid('Identificador da sessão inválido.');

@Controller('sessions')
@UseGuards(JwtAuthGuard, SessionOwnerGuard)
export class SimulationController {
  constructor(
    @Inject(SimulationService)
    private readonly simulationService: SimulationService,
  ) {}

  @Get(':id/simulation/rules')
  getRules(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
  ): Promise<ScenarioRules> {
    return this.simulationService.getScenarioRulesForSession(id);
  }

  @Post(':id/simulation/events')
  stepSession(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
    @Body(new ZodValidationPipe(simulationStepSchema))
    body: SimulationStepInput,
  ): Promise<SimulationStepResponse> {
    return this.simulationService.stepSession(id, body.event);
  }
}

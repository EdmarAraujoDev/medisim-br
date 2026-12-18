import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import type { Finding, SessionDetail } from '@medisim/shared-types';
import {
  createFindingSchema,
  createSessionSchema,
  type CreateFindingInput,
  type CreateSessionInput,
} from '@medisim/validators';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SessionsService } from './sessions.service';

const sessionIdSchema = z.string().uuid('Identificador da sessão inválido.');

@Controller('sessions')
export class SessionsController {
  constructor(
    @Inject(SessionsService) private readonly sessionsService: SessionsService,
  ) {}

  @Post()
  create(
    @Body(new ZodValidationPipe(createSessionSchema)) body: CreateSessionInput,
  ): Promise<SessionDetail> {
    return this.sessionsService.create(body);
  }

  @Get(':id')
  findOne(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
  ): Promise<SessionDetail> {
    return this.sessionsService.findOne(id);
  }

  @Post(':id/findings')
  addFinding(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
    @Body(new ZodValidationPipe(createFindingSchema)) body: CreateFindingInput,
  ): Promise<Finding> {
    return this.sessionsService.addFinding(id, body);
  }
}

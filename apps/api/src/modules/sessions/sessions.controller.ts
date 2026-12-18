import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Req,
  UseGuards,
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
import type { AuthenticatedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SessionOwnerGuard } from '../auth/session-owner.guard';
import { SessionsService } from './sessions.service';

const sessionIdSchema = z.string().uuid('Identificador da sessão inválido.');

@Controller('sessions')
@UseGuards(JwtAuthGuard, SessionOwnerGuard)
export class SessionsController {
  constructor(
    @Inject(SessionsService) private readonly sessionsService: SessionsService,
  ) {}

  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createSessionSchema)) body: CreateSessionInput,
  ): Promise<SessionDetail> {
    return this.sessionsService.create(body, req.user?.id);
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

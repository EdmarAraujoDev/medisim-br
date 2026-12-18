import { Body, Controller, Inject, Param, Post, UseGuards } from '@nestjs/common';
import type { AskQuestionResponse } from '@medisim/shared-types';
import {
  askQuestionSchema,
  type AskQuestionInput,
} from '@medisim/validators';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SessionOwnerGuard } from '../auth/session-owner.guard';
import { AiService } from './ai.service';

const sessionIdSchema = z.string().uuid('Identificador da sessão inválido.');

@Controller('sessions')
@UseGuards(JwtAuthGuard, SessionOwnerGuard)
export class AiController {
  constructor(@Inject(AiService) private readonly aiService: AiService) {}

  @Post(':id/questions')
  askQuestion(
    @Param('id', new ZodValidationPipe(sessionIdSchema)) id: string,
    @Body(new ZodValidationPipe(askQuestionSchema)) body: AskQuestionInput,
  ): Promise<AskQuestionResponse> {
    return this.aiService.askQuestion(id, body);
  }
}

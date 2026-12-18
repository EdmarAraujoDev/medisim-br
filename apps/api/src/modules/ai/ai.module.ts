import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiProviderClient } from './ai-provider.client';
import { AiService } from './ai.service';

@Module({
  controllers: [AiController],
  providers: [AiProviderClient, AiService],
  exports: [AiService],
})
export class AiModule {}

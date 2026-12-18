import { Module } from '@nestjs/common';
import { CareClosureController } from './care-closure.controller';
import { CareClosureService } from './care-closure.service';

@Module({
  controllers: [CareClosureController],
  providers: [CareClosureService],
  exports: [CareClosureService],
})
export class CareClosureModule {}

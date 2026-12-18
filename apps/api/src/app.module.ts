import { Module } from '@nestjs/common';
import { AiModule } from './modules/ai/ai.module';
import { DatabaseModule } from './modules/database/database.module';
import { PatientsModule } from './modules/patients/patients.module';
import { ScenariosModule } from './modules/scenarios/scenarios.module';
import { SessionsModule } from './modules/sessions/sessions.module';

@Module({
  imports: [
    DatabaseModule,
    PatientsModule,
    ScenariosModule,
    SessionsModule,
    AiModule,
  ],
})
export class AppModule {}

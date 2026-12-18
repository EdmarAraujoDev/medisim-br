import { Module } from '@nestjs/common';
import { AiModule } from './modules/ai/ai.module';
import { DatabaseModule } from './modules/database/database.module';
import { ExaminationsModule } from './modules/examinations/examinations.module';
import { PatientsModule } from './modules/patients/patients.module';
import { ScenariosModule } from './modules/scenarios/scenarios.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { SimulationModule } from './modules/simulation/simulation.module';

@Module({
  imports: [
    DatabaseModule,
    SimulationModule,
    PatientsModule,
    ScenariosModule,
    SessionsModule,
    AiModule,
    ExaminationsModule,
  ],
})
export class AppModule {}

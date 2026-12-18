import { Module } from '@nestjs/common';
import { AiModule } from './modules/ai/ai.module';
import { AuthModule } from './modules/auth/auth.module';
import { CareClosureModule } from './modules/care-closure/care-closure.module';
import { DatabaseModule } from './modules/database/database.module';
import { EquipmentsModule } from './modules/equipments/equipments.module';
import { ExaminationsModule } from './modules/examinations/examinations.module';
import { PatientsModule } from './modules/patients/patients.module';
import { ScenariosModule } from './modules/scenarios/scenarios.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { SimulationModule } from './modules/simulation/simulation.module';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    SimulationModule,
    PatientsModule,
    ScenariosModule,
    SessionsModule,
    AiModule,
    ExaminationsModule,
    CareClosureModule,
    EquipmentsModule,
  ],
})
export class AppModule {}

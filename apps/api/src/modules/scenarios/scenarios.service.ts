import { Inject, Injectable } from '@nestjs/common';
import type { ScenarioWithPatient } from '@medisim/shared-types';
import { mapScenarioWithPatient } from '../../common/mappers/clinical.mapper';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ScenariosService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async findAll(): Promise<ScenarioWithPatient[]> {
    const scenarios = await this.prisma.scenario.findMany({
      include: {
        patient: {
          include: { record: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return scenarios.map(mapScenarioWithPatient);
  }
}

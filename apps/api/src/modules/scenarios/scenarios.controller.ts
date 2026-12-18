import { Controller, Get, Inject } from '@nestjs/common';
import type { ScenarioWithPatient } from '@medisim/shared-types';
import { ScenariosService } from './scenarios.service';

@Controller('scenarios')
export class ScenariosController {
  constructor(
    @Inject(ScenariosService)
    private readonly scenariosService: ScenariosService,
  ) {}

  @Get()
  findAll(): Promise<ScenarioWithPatient[]> {
    return this.scenariosService.findAll();
  }
}

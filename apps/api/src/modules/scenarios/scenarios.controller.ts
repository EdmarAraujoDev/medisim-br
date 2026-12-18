import { Controller, Get, Inject, Req, UseGuards } from '@nestjs/common';
import type { ScenarioCatalogItem } from '@medisim/shared-types';
import type { AuthenticatedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ScenariosService } from './scenarios.service';

@Controller('scenarios')
@UseGuards(JwtAuthGuard)
export class ScenariosController {
  constructor(
    @Inject(ScenariosService)
    private readonly scenariosService: ScenariosService,
  ) {}

  @Get()
  findAll(@Req() req: AuthenticatedRequest): Promise<ScenarioCatalogItem[]> {
    return this.scenariosService.findAll(req.user?.id);
  }
}

import { Inject, Injectable } from '@nestjs/common';
import type {
  ScenarioCatalogItem,
  ScenarioUserProgress,
} from '@medisim/shared-types';
import { mapScenarioWithPatient } from '../../common/mappers/clinical.mapper';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ScenariosService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async findAll(userId?: string): Promise<ScenarioCatalogItem[]> {
    const [scenarios, userSessions] = await Promise.all([
      this.prisma.scenario.findMany({
        include: {
          patient: {
            include: { record: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      userId
        ? this.prisma.session.findMany({
            where: { userId },
            orderBy: { updatedAt: 'desc' },
            select: {
              id: true,
              scenarioId: true,
              status: true,
              evaluation: {
                select: {
                  totalScore: true,
                  maxScore: true,
                  evaluatedAt: true,
                },
              },
            },
          })
        : Promise.resolve([]),
    ]);

    return scenarios.map((scenario) => {
      const base = mapScenarioWithPatient(scenario);
      const matching = userSessions.filter((s) => s.scenarioId === scenario.id);
      const activeSession = matching.find((s) => s.status === 'ACTIVE');
      const completedSession = matching.find((s) => s.status === 'COMPLETED');

      let userProgress: ScenarioUserProgress = {
        status: 'NEW',
        sessionId: null,
        scorePercentage: null,
      };

      if (activeSession) {
        userProgress = {
          status: 'IN_PROGRESS',
          sessionId: activeSession.id,
          scorePercentage: null,
        };
      } else if (completedSession) {
        const ev = completedSession.evaluation;
        const scorePercentage =
          ev && ev.maxScore > 0 && ev.evaluatedAt
            ? Math.round((ev.totalScore / ev.maxScore) * 100)
            : null;
        userProgress = {
          status: 'COMPLETED',
          sessionId: completedSession.id,
          scorePercentage,
        };
      }

      return {
        ...base,
        userProgress,
      };
    });
  }
}

import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type { AuthenticatedRequest } from './auth.types';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class SessionOwnerGuard implements CanActivate {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const rawId = request.params?.id;
    const sessionId = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!sessionId || !UUID_REGEX.test(sessionId)) {
      return true;
    }

    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true, userId: true },
    });

    if (!session) {
      throw new NotFoundException('Sessão clínica não encontrada.');
    }

    if (!request.user || session.userId !== request.user.id) {
      throw new ForbiddenException(
        'Você não tem permissão para acessar esta sessão clínica.',
      );
    }

    return true;
  }
}

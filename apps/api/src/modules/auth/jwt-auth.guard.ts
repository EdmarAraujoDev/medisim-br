import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../database/prisma.service';
import { sanitizeAuthUser } from './auth.service';
import type { AuthenticatedRequest, JwtTokenPayload } from './auth.types';

function getAccessSecret(): string {
  return process.env.JWT_SECRET?.trim() || 'medisim-br-dev-jwt-secret-2026';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(JwtService) private readonly jwtService: JwtService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Autenticação obrigatória. Faça login para continuar.',
      );
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedException('Token de autenticação ausente.');
    }

    let payload: JwtTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtTokenPayload>(token, {
        secret: getAccessSecret(),
      });
    } catch {
      throw new UnauthorizedException('Token inválido ou expirado.');
    }

    if (payload.tokenType !== 'access' || !payload.sub) {
      throw new UnauthorizedException('Token de acesso inválido.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    request.user = sanitizeAuthUser(user);
    return true;
  }
}

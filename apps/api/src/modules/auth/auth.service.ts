import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User as PrismaUser } from '@prisma/client';
import { getInitials } from '@medisim/clinical-rules';
import type {
  AuthProfileResponse,
  AuthResponse,
  AuthUser,
  UserStats,
} from '@medisim/shared-types';
import type {
  LoginInput,
  RefreshTokenInput,
  RegisterInput,
  UpdateProfileInput,
} from '@medisim/validators';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../database/prisma.service';
import type { JwtTokenPayload } from './auth.types';

const BCRYPT_SALT_ROUNDS = 10;

export function sanitizeAuthUser(user: PrismaUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    institution: user.institution ?? null,
    courseOrSpecialty: user.courseOrSpecialty,
    avatarInitials: user.avatarInitials,
    createdAt: user.createdAt.toISOString(),
  };
}

function getAccessSecret(): string {
  return process.env.JWT_SECRET?.trim() || 'medisim-br-dev-jwt-secret-2026';
}

function getRefreshSecret(): string {
  return process.env.JWT_REFRESH_SECRET?.trim() || `${getAccessSecret()}-refresh`;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(JwtService) private readonly jwtService: JwtService,
  ) {}

  private async issueTokens(user: PrismaUser): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    const basePayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...basePayload, tokenType: 'access' } satisfies JwtTokenPayload,
        { secret: getAccessSecret(), expiresIn: '2h' },
      ),
      this.jwtService.signAsync(
        { ...basePayload, tokenType: 'refresh' } satisfies JwtTokenPayload,
        { secret: getRefreshSecret(), expiresIn: '7d' },
      ),
    ]);

    return { accessToken, refreshToken };
  }

  async register(input: RegisterInput): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Este e-mail já está cadastrado.');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);
    const createdUser = await this.prisma.user.create({
      data: {
        name: input.name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: input.role,
        institution: input.institution?.trim() || null,
        courseOrSpecialty: input.courseOrSpecialty.trim(),
        avatarInitials: getInitials(input.name),
      },
    });

    const tokens = await this.issueTokens(createdUser);
    return {
      ...tokens,
      user: sanitizeAuthUser(createdUser),
    };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    const isPasswordValid = await bcrypt.compare(
      input.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    const tokens = await this.issueTokens(user);
    return {
      ...tokens,
      user: sanitizeAuthUser(user),
    };
  }

  async refresh(input: RefreshTokenInput): Promise<AuthResponse> {
    let payload: JwtTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtTokenPayload>(
        input.refreshToken,
        { secret: getRefreshSecret() },
      );
    } catch {
      throw new UnauthorizedException('Sessão expirada. Faça login novamente.');
    }

    if (payload.tokenType !== 'refresh' || !payload.sub) {
      throw new UnauthorizedException('Refresh token inválido.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    const tokens = await this.issueTokens(user);
    return {
      ...tokens,
      user: sanitizeAuthUser(user),
    };
  }

  async getMe(userId: string): Promise<AuthProfileResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    const sessions = await this.prisma.session.findMany({
      where: { userId },
      select: {
        status: true,
        scenarioId: true,
        evaluation: {
          select: {
            totalScore: true,
            maxScore: true,
            evaluatedAt: true,
          },
        },
      },
    });

    const activeSessions = sessions.filter((s) => s.status === 'ACTIVE').length;
    const completedScenarios = new Set(
      sessions.filter((s) => s.status === 'COMPLETED').map((s) => s.scenarioId),
    );
    const evaluatedScores = sessions
      .map((s) => s.evaluation)
      .filter(
        (ev): ev is { totalScore: number; maxScore: number; evaluatedAt: Date | null } =>
          Boolean(ev && ev.maxScore > 0 && ev.evaluatedAt),
      )
      .map((ev) => Math.round((ev.totalScore / ev.maxScore) * 100));

    const averageScore =
      evaluatedScores.length > 0
        ? Math.round(
            evaluatedScores.reduce((sum, score) => sum + score, 0) /
              evaluatedScores.length,
          )
        : null;

    const stats: UserStats = {
      totalSessions: sessions.length,
      completedCases: completedScenarios.size,
      activeSessions,
      averageScore,
    };

    return {
      user: sanitizeAuthUser(user),
      stats,
    };
  }

  async updateProfile(
    userId: string,
    input: UpdateProfileInput,
  ): Promise<AuthUser> {
    const data: {
      name?: string;
      avatarInitials?: string;
      institution?: string | null;
      courseOrSpecialty?: string;
    } = {};

    if (input.name !== undefined) {
      data.name = input.name.trim();
      data.avatarInitials = getInitials(input.name);
    }
    if (input.institution !== undefined) {
      data.institution = input.institution?.trim() || null;
    }
    if (input.courseOrSpecialty !== undefined) {
      data.courseOrSpecialty = input.courseOrSpecialty.trim();
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data,
    });

    return sanitizeAuthUser(updated);
  }
}

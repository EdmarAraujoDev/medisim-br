import {
  type ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { SessionOwnerGuard } from './session-owner.guard';

describe('AuthModule (AuthService, JwtAuthGuard, SessionOwnerGuard)', () => {
  const jwtService = new JwtService({});

  it('registra novo usuário com senha em hash bcrypt e retorna usuário sanitizado sem passwordHash', async () => {
    const createdAt = new Date('2026-12-18T14:00:00.000Z');
    const prismaMock = {
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockImplementation(async ({ data }) => ({
          id: '11111111-1111-4111-8111-111111111111',
          name: data.name,
          email: data.email,
          passwordHash: data.passwordHash,
          role: data.role,
          institution: data.institution,
          courseOrSpecialty: data.courseOrSpecialty,
          avatarInitials: data.avatarInitials,
          createdAt,
          updatedAt: createdAt,
        })),
      },
    } as unknown as PrismaService;

    const authService = new AuthService(prismaMock, jwtService);
    const result = await authService.register({
      name: 'Camila Fernandes',
      email: 'camila@medisimbr.com',
      password: 'Password123',
      role: 'STUDENT',
      institution: 'UFMG',
      courseOrSpecialty: 'Medicina',
    });

    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
    expect(result.user.email).toBe('camila@medisimbr.com');
    expect(result.user.avatarInitials).toBe('CF');
    expect('passwordHash' in result.user).toBe(false);

    const createCall = (prismaMock.user.create as ReturnType<typeof vi.fn>)
      .mock.calls[0]?.[0];
    expect(createCall.data.passwordHash).not.toBe('Password123');
    expect(await bcrypt.compare('Password123', createCall.data.passwordHash)).toBe(
      true,
    );
  });

  it('realiza login válido e rejeita credenciais inválidas com UnauthorizedException', async () => {
    const passwordHash = await bcrypt.hash('Medisim@2026', 10);
    const createdAt = new Date('2026-12-18T14:00:00.000Z');
    const prismaMock = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: '22222222-2222-4222-8222-222222222222',
          name: 'Estudante Demo',
          email: 'estudante@medisimbr.com',
          passwordHash,
          role: 'STUDENT',
          institution: 'MEDISIM',
          courseOrSpecialty: 'Medicina',
          avatarInitials: 'ED',
          createdAt,
          updatedAt: createdAt,
        }),
      },
    } as unknown as PrismaService;

    const authService = new AuthService(prismaMock, jwtService);

    const valid = await authService.login({
      email: 'estudante@medisimbr.com',
      password: 'Medisim@2026',
    });
    expect(valid.accessToken).toBeTruthy();
    expect(valid.user.email).toBe('estudante@medisimbr.com');

    await expect(
      authService.login({
        email: 'estudante@medisimbr.com',
        password: 'SenhaErrada123',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('bloqueia requisição sem token (401 Unauthorized) no JwtAuthGuard', async () => {
    const prismaMock = { user: { findUnique: vi.fn() } } as unknown as PrismaService;
    const guard = new JwtAuthGuard(jwtService, prismaMock);

    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ headers: {} }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('bloqueia acesso a sessão de outro usuário (403 Forbidden) no SessionOwnerGuard', async () => {
    const prismaMock = {
      session: {
        findUnique: vi.fn().mockResolvedValue({
          id: '33333333-3333-4333-8333-333333333333',
          userId: 'owner-user-id',
        }),
      },
    } as unknown as PrismaService;

    const guard = new SessionOwnerGuard(prismaMock);
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({
          params: { id: '33333333-3333-4333-8333-333333333333' },
          user: { id: 'other-user-id' },
        }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });
});

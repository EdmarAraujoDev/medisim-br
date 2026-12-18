import type { AuthUser, UserRole } from '@medisim/shared-types';
import type { Request } from 'express';

export interface JwtTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  tokenType: 'access' | 'refresh';
}

export interface AuthenticatedRequest extends Request {
  user: AuthUser;
}

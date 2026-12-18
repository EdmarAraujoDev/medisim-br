import type { AuthUser } from '@medisim/shared-types';

const AUTH_STORAGE_KEY = 'medisim_br_auth_session';

export interface StoredAuthSession {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export function getStoredAuth(): StoredAuthSession | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
    if (
      typeof parsed.accessToken === 'string' &&
      typeof parsed.refreshToken === 'string' &&
      parsed.user &&
      typeof parsed.user.id === 'string'
    ) {
      return parsed as StoredAuthSession;
    }
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export function setStoredAuth(session: StoredAuthSession): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignora falha de armazenamento em ambientes restritos.
  }
}

export function clearStoredAuth(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignora falha de armazenamento em ambientes restritos.
  }
}

const SESSION_STORAGE_KEY = 'medisim_br_active_session_id';
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function getStoredSessionId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const value = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (value && UUID_REGEX.test(value)) {
      return value;
    }
    if (value) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
    return null;
  } catch {
    return null;
  }
}

export function setStoredSessionId(sessionId: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, sessionId);
  } catch {
    // Ignora falha de armazenamento em ambientes restritos.
  }
}

export function clearStoredSessionId(): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignora falha de armazenamento em ambientes restritos.
  }
}

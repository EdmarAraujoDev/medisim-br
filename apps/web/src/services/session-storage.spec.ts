import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearStoredSessionId,
  getStoredSessionId,
  setStoredSessionId,
} from './session-storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('session-storage', () => {
  beforeEach(() => {
    const localStorage = createMemoryStorage();
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage },
      configurable: true,
    });
  });

  it('salva e recupera um sessionId UUID válido no localStorage', () => {
    const validUuid = '550e8400-e29b-41d4-a716-446655440000';
    setStoredSessionId(validUuid);
    expect(getStoredSessionId()).toBe(validUuid);
  });

  it('descarta valores inválidos que não são UUID', () => {
    window.localStorage.setItem('medisim_br_active_session_id', 'invalido');
    expect(getStoredSessionId()).toBeNull();
    expect(
      window.localStorage.getItem('medisim_br_active_session_id'),
    ).toBeNull();
  });

  it('remove o sessionId ao chamar clearStoredSessionId', () => {
    const validUuid = '550e8400-e29b-41d4-a716-446655440000';
    setStoredSessionId(validUuid);
    clearStoredSessionId();
    expect(getStoredSessionId()).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { validateBackendEnv } from './env.validation';

describe('validateBackendEnv', () => {
  it('valida ambiente mínimo com PostgreSQL e provedor mock', () => {
    const result = validateBackendEnv({
      DATABASE_URL: 'postgresql://medisim:medisim@localhost:5432/medisim_br',
      AI_PROVIDER: 'mock',
    });

    expect(result.PORT).toBe(3000);
    expect(result.NODE_ENV).toBe('development');
    expect(result.AI_PROVIDER).toBe('mock');
  });

  it('rejeita inicialização quando DATABASE_URL está ausente ou inválida', () => {
    expect(() => validateBackendEnv({})).toThrow(/DATABASE_URL/);
    expect(() =>
      validateBackendEnv({ DATABASE_URL: 'mysql://localhost:3306/db' }),
    ).toThrow(/postgresql:\/\//);
  });

  it('exige AI_API_KEY quando AI_PROVIDER é openai ou gemini', () => {
    expect(() =>
      validateBackendEnv({
        DATABASE_URL: 'postgresql://medisim:medisim@localhost:5432/medisim_br',
        AI_PROVIDER: 'openai',
      }),
    ).toThrow(/AI_API_KEY/);

    expect(() =>
      validateBackendEnv({
        DATABASE_URL: 'postgresql://medisim:medisim@localhost:5432/medisim_br',
        AI_PROVIDER: 'gemini',
        AI_API_KEY: 'chave-teste',
      }),
    ).not.toThrow();
  });
});

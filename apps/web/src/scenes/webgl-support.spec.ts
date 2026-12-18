import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectWebGL2Support } from './webgl-support';

describe('detectWebGL2Support', () => {
  const originalDocument = globalThis.document;

  afterEach(() => {
    Object.defineProperty(globalThis, 'document', {
      value: originalDocument,
      configurable: true,
    });
  });

  it('retorna false quando document não está disponível', () => {
    Object.defineProperty(globalThis, 'document', {
      value: undefined,
      configurable: true,
    });

    expect(detectWebGL2Support()).toBe(false);
  });

  it('retorna false quando getContext("webgl2") retorna null', () => {
    Object.defineProperty(globalThis, 'document', {
      value: {
        createElement: vi.fn().mockReturnValue({
          getContext: vi.fn().mockReturnValue(null),
        }),
      },
      configurable: true,
    });

    expect(detectWebGL2Support()).toBe(false);
  });

  it('retorna true e libera o contexto quando WebGL 2 está disponível', () => {
    const loseContext = vi.fn();
    Object.defineProperty(globalThis, 'document', {
      value: {
        createElement: vi.fn().mockReturnValue({
          getContext: vi.fn().mockReturnValue({
            getExtension: vi.fn().mockReturnValue({ loseContext }),
          }),
        }),
      },
      configurable: true,
    });

    expect(detectWebGL2Support()).toBe(true);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });
});

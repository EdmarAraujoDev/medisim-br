import { BadRequestException } from '@nestjs/common';
import { createFindingSchema, createSessionSchema } from '@medisim/validators';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  it('aceita payload válido para criação de sessão', () => {
    const pipe = new ZodValidationPipe(createSessionSchema);
    const scenarioId = '550e8400-e29b-41d4-a716-446655440000';

    expect(pipe.transform({ scenarioId })).toEqual({ scenarioId });
  });

  it('lança BadRequestException em pt-BR quando scenarioId não é UUID', () => {
    const pipe = new ZodValidationPipe(createSessionSchema);

    expect(() => pipe.transform({ scenarioId: 'invalido' })).toThrow(
      BadRequestException,
    );

    try {
      pipe.transform({ scenarioId: 'invalido' });
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      const response = (error as BadRequestException).getResponse() as {
        message: string;
        errors: Array<{ field: string; message: string }>;
      };
      expect(response.message).toBe('Dados inválidos na requisição.');
      expect(response.errors[0]).toEqual({
        field: 'scenarioId',
        message: 'Identificador do cenário inválido.',
      });
    }
  });

  it('aceita payload válido de achado clínico com trim aplicado', () => {
    const pipe = new ZodValidationPipe(createFindingSchema);

    const parsed = pipe.transform({
      bodyRegion: 'RIGHT_FOREARM',
      location: '  Antebraço direito, face anterior  ',
      size: '2,5 cm',
      color: 'Eritematosa',
      shape: 'Placa ovalada',
      surface: 'Descamativa',
      observation: 'Lesão compatível com o cenário simulado.',
    });

    expect(parsed.location).toBe('Antebraço direito, face anterior');
    expect(parsed.bodyRegion).toBe('RIGHT_FOREARM');
  });

  it('rejeita payload de achado clínico incompleto', () => {
    const pipe = new ZodValidationPipe(createFindingSchema);

    expect(() =>
      pipe.transform({
        bodyRegion: 'RIGHT_FOREARM',
        location: '',
        size: '2 cm',
      }),
    ).toThrow(BadRequestException);
  });

  it('valida parâmetro UUID isolado usando field "param"', () => {
    const pipe = new ZodValidationPipe(
      z.string().uuid('Identificador da sessão inválido.'),
    );

    try {
      pipe.transform('123');
      expect.fail('Deveria ter lançado BadRequestException');
    } catch (error) {
      const response = (error as BadRequestException).getResponse() as {
        errors: Array<{ field: string; message: string }>;
      };
      expect(response.errors[0]).toEqual({
        field: 'param',
        message: 'Identificador da sessão inválido.',
      });
    }
  });
});

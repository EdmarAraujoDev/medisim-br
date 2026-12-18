import {
  BadRequestException,
  Injectable,
  type PipeTransform,
} from '@nestjs/common';
import type { ZodSchema } from 'zod';

@Injectable()
export class ZodValidationPipe<TOutput> implements PipeTransform<unknown, TOutput> {
  constructor(private readonly schema: ZodSchema<TOutput>) {}

  transform(value: unknown): TOutput {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join('.') : 'param',
        message: issue.message,
      }));

      throw new BadRequestException({
        message: 'Dados inválidos na requisição.',
        errors: issues,
      });
    }

    return result.data;
  }
}

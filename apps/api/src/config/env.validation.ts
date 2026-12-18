import { z } from 'zod';

export const backendEnvSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .optional()
      .default('development'),
    PORT: z.coerce
      .number()
      .int('PORT deve ser um número inteiro.')
      .min(1)
      .max(65535)
      .optional()
      .default(3000),
    DATABASE_URL: z
      .string({ required_error: 'DATABASE_URL é obrigatória.' })
      .trim()
      .min(1, 'DATABASE_URL não pode estar vazia.')
      .refine(
        (url) =>
          url.startsWith('postgresql://') || url.startsWith('postgres://'),
        'DATABASE_URL deve iniciar com postgresql:// ou postgres://.',
      ),
    CORS_ORIGIN: z.string().trim().optional(),
    JWT_SECRET: z
      .string()
      .trim()
      .min(8, 'JWT_SECRET deve ter pelo menos 8 caracteres.')
      .optional()
      .default('medisim-br-dev-jwt-secret-2026'),
    JWT_REFRESH_SECRET: z.string().trim().optional(),
    AI_PROVIDER: z
      .enum(['mock', 'openai', 'gemini'])
      .optional(),
    AI_API_KEY: z.string().trim().optional(),
    AI_MODEL: z.string().trim().optional(),
  })
  .superRefine((env, ctx) => {
    if (
      (env.AI_PROVIDER === 'openai' || env.AI_PROVIDER === 'gemini') &&
      (!env.AI_API_KEY || env.AI_API_KEY.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['AI_API_KEY'],
        message: `AI_API_KEY é obrigatória quando AI_PROVIDER="${env.AI_PROVIDER}".`,
      });
    }
  });

export type BackendEnv = z.infer<typeof backendEnvSchema>;

export function validateBackendEnv(
  env: Record<string, string | undefined> = process.env,
): BackendEnv {
  const normalized = {
    ...env,
    AI_PROVIDER:
      env.AI_PROVIDER && env.AI_PROVIDER.trim().length > 0
        ? env.AI_PROVIDER.trim().toLowerCase()
        : undefined,
  };

  const parsed = backendEnvSchema.safeParse(normalized);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `- ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Falha na validação das variáveis de ambiente da API:\n${details}`,
    );
  }

  return parsed.data;
}

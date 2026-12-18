# Dockerfile de produção para apps/api (pronto para Render / Railway)
# Build a partir da raiz do monorepo: docker build -f apps/api/Dockerfile -t medisim-br-api .

FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@12.30.1 --activate
WORKDIR /app

FROM base AS builder
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml tsconfig.base.json ./
COPY prisma ./prisma
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/clinical-rules/package.json ./packages/clinical-rules/
COPY packages/validators/package.json ./packages/validators/
COPY apps/api/package.json ./apps/api/

RUN pnpm install --frozen-lockfile

COPY packages ./packages
COPY apps/api ./apps/api

RUN pnpm --filter "./packages/*" build \
  && pnpm exec prisma generate --schema=prisma/schema.prisma \
  && pnpm --filter api build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copia artefatos compilados, Prisma Client gerado e node_modules necessários
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/node_modules ./apps/api/node_modules

EXPOSE 3000
CMD ["node", "apps/api/dist/main.js"]

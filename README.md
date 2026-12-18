# MEDISIM BR — Simulador Clínico 3D Interativo (V1)

> **Aviso Educacional:** Todos os pacientes, casos clínicos, prontuários, sinais vitais e achados exibidos nesta aplicação são **100% fictícios e destinados exclusivamente a fins educacionais**.

Simulador clínico 3D em Português Brasileiro (`pt-BR`) focado em inspeção física externa, seleção anatômica interativa e registro estruturado de achados dermatológicos em prontuário eletrônico com persistência em PostgreSQL.

---

## Arquitetura e Estrutura do Monorepo

Consulte o plano técnico completo em [`docs/architecture.md`](./docs/architecture.md).

```text
medisim-br/
├── apps/
│   ├── api/                 # Backend NestJS + Prisma ORM (porta 3000)
│   └── web/                 # Frontend React + Vite + Tailwind + Three.js/R3F (porta 5173)
├── packages/
│   ├── clinical-rules/      # Motor clínico determinístico puro (sem IA)
│   ├── shared-types/        # Contratos de domínio e enum BodyRegion
│   └── validators/          # Schemas Zod compartilhados em pt-BR
├── prisma/
│   ├── schema.prisma        # Modelagem PostgreSQL (patients, patient_records, scenarios, sessions, session_events, findings)
│   └── seed.ts              # Seed inicial (Roberto Almeida, 52 anos)
├── tests/                   # Teste E2E com Playwright
├── docker-compose.yml       # PostgreSQL 16 local
├── playwright.config.ts
└── pnpm-workspace.yaml
```

---

## Pré-requisitos

- **Node.js** 22+
- **pnpm** (`12.30.1`)
- **Docker Desktop** ativo para o banco PostgreSQL 16

---

## Como Executar Localmente

Na raiz do repositório (`medisim-br`), execute os comandos abaixo em sequência:

### 1. Instalar dependências e compilar pacotes compartilhados

```powershell
pnpm install
pnpm build:packages
```

### 2. Configurar variáveis de ambiente

Se ainda não existir um arquivo `.env` na raiz, copie o exemplo:

```powershell
Copy-Item .env.example .env
```

Variáveis do agente de paciente virtual (lidas exclusivamente pelo backend `apps/api`, nunca expostas no frontend):
- `AI_PROVIDER`: `mock` (padrão local determinístico para demonstração sem chave externa), `openai` ou `gemini`
- `AI_API_KEY`: chave do provedor escolhido (obrigatória para `openai` e `gemini`)
- `AI_MODEL`: opcional (`gpt-4o-mini` para OpenAI ou `gemini-2.5-flash` para Gemini por padrão)

### 3. Subir o PostgreSQL, sincronizar o schema e rodar o seed

Com o **Docker Desktop** em execução:

```powershell
pnpm db:up
pnpm db:generate
pnpm db:push
pnpm db:seed
```

O seed cria de forma idempotente o paciente fictício **Roberto Almeida** (52 anos, `MED-2026-0001`) e o cenário dermatológico com lesão simulada no antebraço/braço direito.

### 4. Iniciar o Backend (`apps/api`) e o Frontend (`apps/web`)

Em dois terminais separados:

**Terminal 1 — API NestJS (`http://localhost:3000`):**
```powershell
pnpm --filter api start:dev
```

**Terminal 2 — Aplicação Web (`http://localhost:5173`):**
```powershell
pnpm --filter web dev
```

Acesse **`http://localhost:5173`** no navegador.

---

## Endpoints da API (V1)

- `GET /patients` — Lista pacientes fictícios e prontuários.
- `GET /patients/:id` — Detalhes de um paciente específico.
- `GET /scenarios` — Lista os cenários clínicos educacionais disponíveis.
- `POST /sessions` — Inicia uma sessão clínica e registra `SESSION_STARTED` em `session_events`.
- `GET /sessions/:id` — Retorna o estado clínico atual, prontuário, achados e eventos da sessão.
- `POST /sessions/:id/findings` — Valida com Zod, persiste um achado em `findings`, atualiza a evolução e registra `FINDING_RECORDED` em `session_events`.
- `POST /sessions/:id/questions` — Envia pergunta ao agente de paciente virtual usando apenas o contexto permitido, valida a resposta com Zod, marca sintomas extraídos como `reported` e salva em `session_events` (`PATIENT_QUESTION_ASKED`).
- `GET /sessions/:id/examinations/catalog` — Lista exames disponíveis no cenário (sem expor os resultados antecipadamente).
- `POST /sessions/:id/examinations` — Verifica disponibilidade no cenário, solicita o exame para a sessão com tempo de processamento simulado e registra `EXAMINATION_REQUESTED` em `session_events`.
- `GET /sessions/:id/examinations` — Retorna apenas os exames já solicitados na sessão (liberando tabelas laboratoriais, imagens e laudos após o processamento).
- `GET /sessions/:id/simulation/rules` — Retorna as regras e intervenções permitidas pelo cenário da sessão.
- `POST /sessions/:id/simulation/events` — Executa avanço temporal (`time_elapsed`) ou intervenção clínica (`intervention`) pelo motor determinístico e persiste o novo `PatientState` em `session_events`.
- `GET /sessions/:id/medications/catalog` e `POST /sessions/:id/medications` — Lista medicações do cenário, verifica alergias do prontuário e restrições clínicas e registra administração em `session_events`.
- `GET /sessions/:id/interventions/catalog` e `POST /sessions/:id/interventions` — Lista procedimentos disponíveis, valida restrições/alergias e registra execução em `session_events`.
- `POST /sessions/:id/diagnosis` e `POST /sessions/:id/discharge` — Registra hipótese principal, diferenciais, justificativa e decisão final (`OBSERVAR`, `INTERNAR`, `TRANSFERIR`, `ENCAMINHAR` ou `ALTA`).
- `GET /sessions/:id/evaluation` — Calcula a pontuação determinística comparando `session_events` aos critérios do cenário e retorna o relatório estruturado de acertos, omissões, exames desnecessários e aprendizados.

---

## Verificação, Builds e Testes

### Checagem de tipos e builds

```powershell
pnpm typecheck
pnpm --filter api build
pnpm --filter web build
```

### Testes Unitários (Vitest)

```powershell
pnpm test
```

Executa os testes unitários de `packages/validators`, `apps/api` e `apps/web`.

### Teste End-to-End (Playwright)

Com o PostgreSQL ativo e populado (`pnpm db:up`, `pnpm db:push`, `pnpm db:seed`):

```powershell
pnpm exec playwright install chromium
pnpm test:e2e
```

O teste em [`tests/clinical-flow.spec.ts`](./tests/clinical-flow.spec.ts) percorre o fluxo completo: iniciar sessão do Roberto Almeida -> conversar com o paciente virtual -> examinar lesão e validar persistência após `F5` -> solicitar exame laboratorial -> administrar medicação e intervenção seguras -> diagnosticar e encerrar -> validar o relatório final de avaliação sem erros no console.

---

## Otimização 3D e Deploy em Produção

### Pipeline 3D (`apps/web/src/scenes/`)
- **Loader GLB:** [`gltf-loader.ts`](./apps/web/src/scenes/gltf-loader.ts) pronto para modelos `.glb` com compressão **Draco** (`/decoders/draco/`), **Meshopt** e texturas **KTX2** (`/decoders/basis/`) / WebP, além de `disposeObject3D()` e `disposeSharedSceneResources()` na desmontagem da cena.
- **Perfis de Qualidade:** [`quality-profiles.ts`](./apps/web/src/scenes/quality-profiles.ts) ajusta DPR, sombras, resolução de shadow map e antialiasing nos perfis **Econômica**, **Equilibrada** e **Alta**, mantendo `frameloop="demand"`.
- **Monitor em Desenvolvimento:** [`DevPerformanceMonitor.tsx`](./apps/web/src/scenes/DevPerformanceMonitor.tsx) exibe métricas discretas de FPS sob demanda, geometrias, texturas e heap apenas quando `import.meta.env.DEV` está ativo.

### Publicação (Vercel + Render / Railway)
- **Frontend (`apps/web`) na Vercel:** configurado em [`apps/web/vercel.json`](./apps/web/vercel.json). Defina o Root Directory como `apps/web` e configure a variável de ambiente `VITE_API_URL` apontando para a URL pública da API.
- **Backend (`apps/api`) no Render ou Railway:** utilize [`apps/api/Dockerfile`](./apps/api/Dockerfile) (contexto de build na raiz do repositório) e configure `DATABASE_URL`, `CORS_ORIGIN`, `AI_PROVIDER` e `AI_API_KEY` (validados na inicialização por [`env.validation.ts`](./apps/api/src/config/env.validation.ts)).
  - Teste local do build Docker da API:
    ```powershell
    docker build -f apps/api/Dockerfile -t medisim-br-api .
    ```

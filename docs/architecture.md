# MEDISIM BR — Arquitetura Técnica da V1

> **Aviso Educacional:** Todos os pacientes, quadros clínicos, sinais vitais, lesões e evoluções simuladas neste projeto são **100% fictícios e destinados exclusivamente a fins educacionais**.
> **Idioma:** Toda a interface, textos de domínio, validações voltadas ao usuário e dados de seed utilizam exclusivamente Português Brasileiro (`pt-BR`).

---

## 1. Visão Geral e Restrições de Escopo (V1)

O **MEDISIM BR (V1)** é um simulador clínico 3D interativo focado em exame físico externo (inspeção dermatológica inicial) e registro estruturado de achados clínicos em prontuário.

### Fora do Escopo da V1 (Explicitamente Proibido)
- Sem comunicação em tempo real / WebSockets.
- Sem anatomia interna (órgãos, ossos, vasos ou dissecção).
- Sem recursos de Inteligência Artificial (chatbots, diagnóstico automático por IA ou geração dinâmica).
- Sem funcionalidades fora do fluxo de exame de superfície, registro de achados e persistência de sessão.

### Princípios Arquiteturais
1. **Separação estrita de responsabilidades:** UI, Motor 3D, Backend, Regras Clínicas e Dados residem em camadas/pacotes isolados.
2. **TypeScript estrito (`strict: true`):** Tipagem ponta a ponta compartilhada entre frontend e backend, sem `any` implícito, visando zero erros de compilação ou console.
3. **Desempenho 3D determinístico:** Renderização sob demanda (`frameloop="demand"`), reutilização de geometrias/materiais e ausência de `useState` em loops de câmera ou hover.
4. **Persistência real:** Sessões clínicas e achados registrados persistem em PostgreSQL via Prisma e sobrevivem ao recarregamento da página (`F5`).

---

## 2. Estrutura do Monorepo

Gerenciamento via **pnpm workspaces**:

```text
medisim-br/
├── apps/
│   ├── web/                      # Aplicação Frontend (React + Vite + R3F)
│   │   └── src/
│   │       ├── components/       # Componentes de UI puros e reutilizáveis
│   │       ├── features/         # Módulos funcionais (prontuário, vitais, observação, barra de ações)
│   │       ├── scenes/           # Motor 3D isolado (Canvas, Maca, Humanoide, Câmera, Raycasting)
│   │       ├── stores/           # Estado de interface e seleção 3D (Zustand)
│   │       └── services/         # Cliente HTTP e hooks TanStack Query
│   └── api/                      # Aplicação Backend (NestJS)
│       └── src/
│           └── modules/
│               ├── database/     # PrismaService e ciclo de vida de conexão
│               ├── patients/     # Consulta de pacientes fictícios
│               ├── scenarios/    # Consulta de cenários clínicos educacionais
│               ├── sessions/     # Criação e recuperação de sessões clínicas
│               └── findings/     # Registro de achados clínicos na sessão
├── packages/
│   ├── shared-types/             # Tipos e enums de domínio (ex.: BodyRegion, DTOs)
│   ├── clinical-rules/           # Regras clínicas puras e catálogo estruturado de avaliação
│   └── validators/               # Schemas Zod compartilhados (frontend + backend)
├── prisma/
│   ├── schema.prisma             # Modelagem relacional PostgreSQL
│   └── seed.ts                   # Seed inicial (Paciente fictício Roberto Almeida)
├── docs/
│   └── architecture.md           # Este documento
├── docker-compose.yml            # PostgreSQL local para desenvolvimento
└── pnpm-workspace.yaml           # Definição dos workspaces apps/* e packages/*
```

---

## 3. Separação de Camadas

| Camada | Localização | Responsabilidade | O que NÃO deve fazer |
| :--- | :--- | :--- | :--- |
| **Dados & Persistência** | `prisma/`, `apps/api/src/modules/database` | Schema relacional, migrations, seed e acesso ao PostgreSQL via Prisma. | Não contém regras de negócio ou lógica HTTP. |
| **Backend (API)** | `apps/api/src/modules/*` | Rotas REST, validação de entrada via `packages/validators`, orquestração de casos de uso e serialização de DTOs. | Não contém código de UI ou Three.js. |
| **Regras Clínicas** | `packages/clinical-rules` | Funções puras de domínio (mapeamento de regiões anatômicas `pt-BR`, opções válidas de lesão dermatológica, validações/classificações clínicas determinísticas). | Sem dependência de React, Three.js, NestJS ou Prisma. |
| **Contratos e Validação** | `packages/shared-types`, `packages/validators` | Interfaces/DTOs compartilhados e schemas Zod únicos para formulário (web) e payload (API). | Sem efeitos colaterais ou chamadas de rede. |
| **Motor 3D** | `apps/web/src/scenes` | Cena Three.js/R3F, malhas por `BodyRegion`, materiais compartilhados, raycasting, câmera limitada e detecção de WebGL 2. | Não faz fetch HTTP direto e não acopla layout de prontuário. |
| **UI & Estado** | `apps/web/src/components`, `features`, `stores`, `services` | Layout em 4 áreas, ficha de observação, estado efêmero de UI (Zustand) e cache/mutações de servidor (TanStack Query). | Não manipula objetos Three.js diretamente fora da fronteira de `scenes/`. |

---

## 4. Arquitetura do Motor 3D (`apps/web/src/scenes`)

### 4.1. Desempenho e Ciclo de Renderização
- **Renderização sob demanda:** `<Canvas frameloop="demand" ... />`. A cena só re-renderiza quando há interação de câmera (`OrbitControls`), seleção/hover de região anatômica, alteração de estado clínico relevante ou comando explícito via `invalidate()`.
- **Reutilização de recursos Three.js:** Geometrias (`BoxGeometry`, `CapsuleGeometry`, `SphereGeometry`, etc.) e materiais base (`MeshStandardMaterial`) serão instanciados fora do ciclo de renderização dos componentes React (singletons de módulo ou `useMemo` estável sem recriação por render) e descartados apenas na desmontagem global quando aplicável.
- **Zero `useState` em loops de câmera ou hover:**
  - Posição/alvo da câmera são controlados por refs (`OrbitControls` ref) e resetados imperativamente via comando da barra inferior (`Resetar Câmera` + `invalidate()`).
  - Hover sobre regiões anatômicas não dispara `useState` contínuo por frame (`onPointerMove` em loop); utiliza atualização direta de material/cor via ref ou transição discreta apenas em `onPointerOver` / `onPointerOut` com chamada pontual a `invalidate()`.

### 4.2. Fallback de WebGL 2
- Antes de montar o `<Canvas>`, um detector utilitário verifica a disponibilidade de contexto `webgl2` (`canvas.getContext('webgl2')`).
- Caso WebGL 2 não esteja disponível (hardware/browser incompatível ou contexto bloqueado), a área central exibe um componente de fallback informativo em `pt-BR`, mantendo o restante do prontuário funcional e oferecendo seleção alternativa simplificada ou instrução clara ao usuário, sem quebrar a aplicação.

### 4.3. Composição da Cena V1
- **Ambiente hospitalar minimalista:** Iluminação neutra (luz ambiente + direcional com contraste suave), piso/plano de referência e **maca hospitalar** construída com geometrias reutilizadas.
- **Paciente humanoide 3D:** Posicionado sobre a maca, composto por **malhas separadas e identificadas por `BodyRegion`** (ex.: `HEAD`, `TORSO`, `LEFT_ARM`, `RIGHT_ARM`, `LEFT_LEG`, `RIGHT_LEG`, além de marcador visual discreto de lesão simulada na região correspondente ao cenário — ex.: membro superior).
- **Câmera e Controles:** `OrbitControls` com:
  - Rotação habilitada com limites (`minPolarAngle`, `maxPolarAngle`, e limites de azimute quando aplicável para não atravessar o piso/maca).
  - Zoom habilitado com limites (`minDistance`, `maxDistance`).
  - Pan restrito/desabilitado conforme necessidade para manter o paciente centralizado.
  - Função **Resetar Câmera** acionável pelo rodapé, restaurando posição e alvo padrão de exame.
- **Raycasting e Destaque Visual:**
  - Eventos de ponteiro do R3F (`onClick`, `onPointerOver`, `onPointerOut`) com `e.stopPropagation()` para selecionar exatamente a malha atingida.
  - Destaque visual distinto para região em hover, região selecionada e regiões que já possuem achados registrados na sessão.

---

## 5. Arquitetura da Interface Web (`apps/web`)

### 5.1. Layout em 4 Áreas
1. **Esquerda — Prontuário:**
   - Identificação do paciente (nome, idade, sexo, registro fictício).
   - Queixa principal.
   - Histórico clínico relevante.
   - Alergias.
   - Medicações em uso.
   - Lista de **Achados** já registrados na sessão atual (sincronizada com o backend).
   - Pode ser alternada/destacada pelo botão **Prontuário** no rodapé (útil em responsividade ou foco de leitura).
2. **Centro — Cena 3D:**
   - Viewport principal contendo a maca, paciente humanoide e overlay discreto indicando região selecionada / estado do modo de exame.
3. **Direita — Sinais Vitais e Evolução:**
   - Exibição dos sinais vitais do cenário (PA, FC, FR, Temperatura, SpO₂) com leitura clara em `pt-BR`.
   - Linha de evolução clínica da sessão (notas/status do atendimento e histórico de registros).
4. **Rodapé — Barra de Ações:**
   - **Examinar:** Alterna/ativa o modo de inspeção interativa na cena 3D.
   - **Prontuário:** Foca/alterna a visualização do painel de prontuário.
   - **Resetar Câmera:** Restaura o enquadramento padrão da câmera na cena 3D.

### 5.2. Fluxo de Observação e Persistência (`F5`)
1. Usuário clica em uma `BodyRegion` na cena 3D (ex.: braço com lesão simulada) com o modo de exame ativo (ou diretamente conforme estado da barra de ações).
2. A região é destacada na cena 3D e o estado de seleção é atualizado na store Zustand (`selectedRegion`).
3. Abre-se a **Ficha de Observação** (painel/modal contextual) com os campos obrigatórios validados por schema Zod (`packages/validators`):
   - **Localização** (pré-preenchida pela `BodyRegion` clicada, com rótulo em `pt-BR`)
   - **Tamanho** (ex.: em cm/mm ou descrição estruturada)
   - **Cor** (ex.: eritematosa, acastanhada, hipocrômica, etc.)
   - **Formato** (ex.: circular, ovalada, irregular, placa, etc.)
   - **Superfície** (ex.: lisa, descamativa, crostosa, elevada, etc.)
   - **Observação** (descrição clínica livre do estudante/usuário)
4. Ao salvar, o frontend dispara `POST /sessions/:id/findings` via TanStack Query (`useMutation`), invalidando a query `['session', sessionId]` para atualizar imediatamente a lista de achados no Prontuário e a Evolução.
5. O `sessionId` ativo é preservado na URL (ex.: query param `?sessionId=...` ou rota `/sessions/:id`) e/ou armazenamento sincronizado com a API, garantindo que ao pressionar **F5**, o frontend consulte `GET /sessions/:id` e restaure integralmente os dados do paciente, cenário, sinais vitais e todos os achados salvos.

---

## 6. Arquitetura do Backend (`apps/api`) e Banco de Dados (`prisma/`)

### 6.1. Modelagem de Dados (Prisma + PostgreSQL)
Entidades principais da V1 em `prisma/schema.prisma`:
- **`Patient`:** Dados cadastrais fictícios (`id`, `name`, `age`, `sex`, `medicalRecordCode`, `allergies`, `medications`, `medicalHistory`, `createdAt`).
- **`Scenario`:** Caso clínico educacional vinculado a um paciente (`id`, `patientId`, `title`, `chiefComplaint`, `vitalSigns` em JSON tipado, `lesionMetadata` indicando a região/características esperadas da simulação visual, `initialEvolution`, `createdAt`).
- **`Session`:** Sessão de simulação clínica iniciada por um usuário (`id`, `patientId`, `scenarioId`, `status`, `startedAt`, `updatedAt`).
- **`Finding`:** Achado registrado durante uma sessão (`id`, `sessionId`, `bodyRegion`, `locationLabel`, `size`, `color`, `shape`, `surface`, `observation`, `createdAt`).

### 6.2. Seed Inicial (`prisma/seed.ts`)
- Popula de forma idempotente (`upsert`) o paciente fictício **"Roberto Almeida"**, 52 anos, com queixa dermatológica fictícia (ex.: lesão cutânea em membro superior, histórico, alergias, medicações e sinais vitais de referência para o cenário V1).

### 6.3. Endpoints REST da API NestJS (V1)
Validação de payload e parâmetros usando schemas de `packages/validators` via pipe Zod dedicado:
- `GET /patients` — Lista os pacientes fictícios disponíveis.
- `GET /scenarios` — Lista os cenários clínicos educacionais (com dados resumidos do paciente associado).
- `POST /sessions` — Inicia uma nova sessão clínica para um `scenarioId` (retorna a sessão criada com paciente, cenário e achados vazios).
- `GET /sessions/:id` — Retorna o estado completo da sessão (paciente, cenário, sinais vitais, evolução e lista ordenada de achados registrados).
- `POST /sessions/:id/findings` — Valida e persiste um novo achado clínico vinculado à sessão, retornando o registro criado.

---

## 7. Pacotes Compartilhados (`packages/`)

1. **`packages/shared-types`**
   - Enum/Union `BodyRegion` (identificadores canônicos das malhas 3D e do banco).
   - Tipos de domínio: `PatientDTO`, `ScenarioDTO`, `VitalSigns`, `SessionDTO`, `FindingDTO`, `CreateSessionInput`, `CreateFindingInput`.
2. **`packages/clinical-rules`**
   - Dicionários em `pt-BR` para rótulos anatômicos de cada `BodyRegion`.
   - Catálogos padronizados de opções dermatológicas para a ficha de observação (cores, formatos, superfícies).
   - Funções puras de formatação/sumarização clínica (ex.: validação de consistência básica de sinais vitais ou geração de entrada textual de evolução a partir de um achado).
3. **`packages/validators`**
   - Schemas Zod compartilhados (`createSessionSchema`, `createFindingSchema`, parâmetros de rota `sessionIdParamSchema`) com mensagens de erro claras em `pt-BR`.

---

## 8. Qualidade, TypeScript Estrito e Estratégia de Testes

- **TypeScript:** `tsconfig.base.json` com `"strict": true`, `"noUncheckedIndexedAccess": true` (ou compatível com NestJS/Vite), `"skipLibCheck": true` apenas para libs externas quando necessário, sem supressões injustificadas.
- **Testes Unitários (Vitest):**
  - `packages/clinical-rules`: cobertura das regras puras e mapeamentos de `BodyRegion`.
  - `packages/validators`: cobertura dos schemas Zod (casos válidos e inválidos em `pt-BR`).
  - `apps/api`: testes de serviço/controller com mock do Prisma para os endpoints V1.
  - `apps/web`: testes de stores/serviços e componentes críticos (como fallback WebGL 2 e validação do formulário de achados).
- **Testes E2E (Playwright):**
  - Fluxo completo: carregamento da aplicação -> exibição dos dados do paciente fictício "Roberto Almeida" -> seleção de região anatômica -> preenchimento da ficha de observação -> envio (`POST /sessions/:id/findings`) -> exibição no prontuário -> recarregamento (`page.reload()` / F5) confirmando persistência.

---

## 9. Plano Incremental de Execução (Etapas)

Cada etapa será implementada apenas mediante sua autorização explícita:

1. **Etapa 1 — Monorepo, Docker, Prisma e Pacotes Compartilhados:**
   - `pnpm-workspace.yaml`, `package.json` raiz, `tsconfig.base.json`, `docker-compose.yml` (PostgreSQL).
   - `packages/shared-types`, `packages/clinical-rules`, `packages/validators`.
   - `prisma/schema.prisma` e `prisma/seed.ts` (Roberto Almeida, 52 anos).
2. **Etapa 2 — Backend NestJS (`apps/api`):**
   - Setup NestJS estrito + `DatabaseModule` (Prisma) + validação Zod.
   - Módulos `patients`, `scenarios`, `sessions`, `findings` e as 5 rotas oficiais da V1.
   - Testes unitários de API com Vitest.
3. **Etapa 3 — Fundação Web e Layout das 4 Áreas (`apps/web`):**
   - Setup React + Vite + Tailwind + TanStack Query + Zustand.
   - Integração com `GET /scenarios`, `POST /sessions` e `GET /sessions/:id` (com persistência de `sessionId` na URL).
   - Construção das áreas Esquerda (Prontuário), Direita (Sinais Vitais e Evolução) e Rodapé (Barra de Ações).
4. **Etapa 4 — Motor 3D e Ficha de Observação (`apps/web/src/scenes`):**
   - Detector de WebGL 2 + fallback.
   - Cena com `frameloop="demand"`, maca hospitalar, paciente humanoide com malhas por `BodyRegion`, lesão simulada, câmera limitada e raycasting com destaque visual.
   - Ficha de observação integrada ao clique na região e envio para `POST /sessions/:id/findings` com persistência pós-F5.
5. **Etapa 5 — Verificação Final, Testes E2E e Polimento V1:**
   - Testes E2E com Playwright cobrindo fluxo completo e reload (F5).
   - Verificação de build estrito, lint/typecheck e ausência de erros no console.

# Painel de gestão Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** painel `/admin` somente leitura, restrito ao dono.

**Architecture:** a API junta Firebase (Admin SDK) e Postgres atrás de uma guarda por `ADMIN_UIDS`; o site só exibe.

**Tech Stack:** API TypeScript, Prisma, firebase-admin, Jest. Site React, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-23-painel-admin-design.md`

## Global Constraints

- Somente `GET`; nada é alterado.
- Sem token: `401`. Fora de `ADMIN_UIDS`: `404`. Sem Firebase Admin: `503`.
- Respostas levam contagens, nunca conteúdo. Segredo nunca vai para log ou resposta.
- Mês em UTC; limite 150 para `active`/`trialing`, senão `AI_MONTHLY_QUOTA`.

## Review Focus

1. `ADMIN_UIDS` vazio ou com espaços: vazio não libera ninguém.
2. `FIREBASE_SERVICE_ACCOUNT` inválida: `503`, sem ecoar o valor.
3. Conta sem e-mail e sem nome: aparece pelo ID.
4. Conta sem linha no Postgres: grátis, uso 0.
5. `uid` com `/` ou `.`: `400`, não vira caminho no banco.

---

### Task 1: rotas de admin (`recipe-api`)

**Files:** Create `src/core/adminGuard.ts`, `src/modules/admin/{service,firebaseStore,prismaDb,http}.ts`, `tests/modules/admin/admin.test.ts`. Modify `src/config/env.ts`, `src/router.ts`, `src/handler.ts`, `src/local.ts`, `.env.example`, `deploy/dokploy.md`, `package.json`.

**Interfaces (Produces):**
- `GET /admin/me` → `{ admin: true }`
- `GET /admin/overview` → `{ totals: { accounts, active30d, subscribers, aiUsesThisMonth }, accounts: AccountRow[] }`, ordenado por `lastAccessAt` decrescente
- `GET /admin/user?uid=` → `{ account: AccountRow, usageByKind, recipes, publicLinks, stripeCustomerId }`
- `AccountRow`: `uid, email, name, createdAt, lastAccessAt, providers, disabled, subscriptionStatus, premium, aiUsage, aiQuota` (datas ISO ou `null`)

- [ ] Testes: guarda (401, 404, lista vazia, ok), junção e totais, detalhe, 400, 404, 503
- [ ] Rodar e ver falhar: `npx jest tests/modules/admin`
- [ ] Implementar; `npm test` e `npm run build` passam
- [ ] Commit

### Task 2: tela `/admin` (`recipe-hub`)

**Files:** Create `src/lib/adminApi.ts`, `src/pages/Admin.tsx`, `src/pages/admin.test.tsx`, `src/components/layout/AdminMenuItem.tsx`. Modify `src/App.tsx`, `src/components/layout/Header.tsx`.

**Interfaces (Consumes):** as três rotas acima. **Produces:** `isAdmin(uid)`, `fetchOverview()`, `fetchAccount(uid)`, `AdminError { status }`.

- [ ] Testes: totais e lista, busca, sem resultado, detalhe com link do Stripe, 404 mostra "não encontrado", erro com "tentar de novo"
- [ ] Rodar e ver falhar: `npx vitest run src/pages/admin.test.tsx`
- [ ] Implementar; `npm run typecheck`, `npm run test:ci`, `npm run build` passam
- [ ] Conferir no navegador e commit

### Task 3: entrega

- [ ] PR para `dev` em cada repositório, API primeiro.

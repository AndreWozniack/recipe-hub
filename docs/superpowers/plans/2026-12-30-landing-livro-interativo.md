# Landing Page com Livro de Receitas Interativo — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesenhar a landing page (`/`) do Hub Receitas com um livro de receitas aberto interativo no Hero, uma prévia real de refeição inteira com lista de compras somada por corredor, e acabamento harmonizado nas três subpáginas de SEO.

**Architecture:** Reaproveita os tokens visuais (`.reader-sheet`, `bg-desk`, `Playfair Display`, `Source Sans 3`) e as funções puras e SSR-safe do app (`scaleIngredientQuantity`, `aggregateIngredients`, `groupByAisle`). Todo estado interativo vive apenas em eventos do usuário dentro de `InteractiveBookDemo` e `FamilyMealDemo`, mantendo o pré-render estático em Node (`scripts/prerender.mjs` + `src/marketing/render.tsx`) 100% íntegro.

**Tech Stack:** React 18, TypeScript, Vite 6, Tailwind CSS, React Router 6, Lucide React, Vitest + Testing Library. Sem dependências novas.

**Spec:** `docs/superpowers/specs/2026-12-30-landing-livro-interativo-design.md`

## Global Constraints

- Nome: `"Hub Receitas"`. URL canônica: `https://receitas.wozniack.com.br`.
- Quatro caminhos obrigatórios em `PAGES`: `/`, `/importar-receita-da-internet`, `/digitalizar-caderno-de-receitas`, `/lista-de-compras-de-receitas` — todos com `title` e `description` únicos, exatamente um `<h1>`, links para `/auth` e links para todas as outras páginas de `PAGES`.
- Sem dependências novas em `package.json`, sem preços fixos e sem prometer IA ilimitada ou telas que não existem.
- Sem rótulos em CAIXA ALTA espaçada acima de títulos, sem palavra isolada em itálico/cor diferente no `<h1>`, sem seta `→` em botões/links, sem grade de cartões SaaS idênticos. Numeração (`1, 2, 3`) somente em sequências reais.
- Zero acesso a `window`, `document`, `navigator` ou `localStorage` fora de `useEffect` ou handlers de clique (seguro para `renderToStaticMarkup` em Node).

## Review Focus

- Porções fora dos limites: garantir que `InteractiveBookDemo` respeita mínimo `1` e máximo `30`.
- Troca de receita com porções alteradas: resetar as porções para a base da nova receita.
- `navigator.clipboard` indisponível ou bloqueado ao clicar em `"Copiar exemplo"`: confirmação visual local continua funcionando sem erro.
- Desmarcar todas as receitas em `FamilyMealDemo`: impedir desmarcar a última receita ativa para a lista nunca ficar vazia.
- Telas estreitas (360–375px): nenhum estouro horizontal (`scrollWidth <= innerWidth`), controles confortáveis ao toque e HTML estático de `/` contendo a primeira receita e o nome do livro.

---

### Task 1: `demoRecipes.ts` e `InteractiveBookDemo.tsx`

- [x] Criar `src/marketing/interactiveBookDemo.test.tsx` cobrindo: receita inicial e ausência de `<h1>`, atalho `"Testar para 12 pessoas"` / voltar à base, limites `1..30`, troca de aba resetando porções, painel `"Compartilhar"` ilustrativo sem links mortos e `"Copiar exemplo"` sem `navigator.clipboard`.
- [x] Rodar teste e confirmar falha (RED).
- [x] Criar `src/marketing/demoRecipes.ts` e `src/marketing/InteractiveBookDemo.tsx`.
- [x] Rodar `npm --prefix recipe-hub run test:ci -- src/marketing/interactiveBookDemo.test.tsx` e confirmar PASS (GREEN).

### Task 2: `FamilyMealDemo.tsx`

- [x] Criar `src/marketing/familyMealDemo.test.tsx` cobrindo: soma inicial para 12 pessoas nos corredores reais (`Hortifruti`, `Laticínios e ovos`, `Carnes e peixes`), troca para 6 pessoas, desmarcar receita e proteção da última receita ativa, marcar/desmarcar item da lista.
- [x] Rodar teste e confirmar falha (RED).
- [x] Criar `src/marketing/FamilyMealDemo.tsx` reutilizando `scaleIngredientQuantity`, `aggregateIngredients` e `groupByAisle`.
- [x] Rodar `npm --prefix recipe-hub run test:ci -- src/marketing/familyMealDemo.test.tsx` e confirmar PASS (GREEN).

### Task 3: `pages.ts`, `MarketingPage.tsx`, `marketing.test.tsx` e `render.test.tsx`

- [x] Ampliar `src/marketing/marketing.test.tsx` e `src/marketing/render.test.tsx` com os novos requisitos de `/` e SSR estático.
- [x] Rodar testes e confirmar falha (RED).
- [x] Atualizar `src/marketing/pages.ts` e `src/marketing/MarketingPage.tsx` (e `index.html` se necessário).
- [x] Rodar `npm --prefix recipe-hub run test:ci -- src/marketing/` e confirmar PASS (GREEN).

### Task 4: Verificação completa

- [x] `npm --prefix recipe-hub run typecheck`
- [x] `npm --prefix recipe-hub run test:ci`
- [x] `npm --prefix recipe-hub run lint`
- [x] `npm --prefix recipe-hub run build`
- [x] Verificação visual real no navegador (desktop claro/escuro, mobile 375px, interações e subpágina).

# Landing SEO Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** Landing e três páginas de uso, com HTML pronto no build.

**Architecture:** Os componentes em `src/marketing/` servem ao React Router e ao prerender. Um script pós-build carrega `src/marketing/render.tsx` pelo Vite (`ssrLoadModule`) e grava `dist/index.html`, `dist/<slug>/index.html`, `dist/app.html` e `dist/sitemap.xml`.

**Tech Stack:** React 18, Vite 6, Tailwind, Vitest. Sem dependência nova.

**Spec:** `docs/superpowers/specs/2026-12-23-landing-seo-design.md`

## Global Constraints

- Nome: "Hub Receitas". Canônico: `https://receitas.wozniack.com.br`.
- Endereços: `/`, `/importar-receita-da-internet`, `/digitalizar-caderno-de-receitas`, `/lista-de-compras-de-receitas`.
- Sem preço e sem prometer IA ilimitada.
- Um `h1` por página.

## Review Focus

- Rota privada aberta direto recebe `app.html` (`noindex`), nunca a landing.
- `localStorage` bloqueado: a página aparece normalmente.
- Offline: app instalado abre em `/` e em rota privada.
- Texto com aspas ou `&` não quebra o `<head>`.
- Logado em `/` não vê a landing.

---

### Task 1: Páginas

**Files:** Create `src/marketing/pages.ts`, `src/marketing/MarketingPage.tsx`; rewrite `src/pages/Landing.tsx`; modify `src/App.tsx`; test `src/marketing/marketing.test.tsx`.

**Produces:** `PAGES: MarketingPageData[]` (`path`, `title`, `description`, `h1`, ...), `SITE_URL`, `MarketingPage({ page })`.

- [ ] Teste: quatro caminhos; títulos e descrições únicos; cada página renderiza um `h1`, link para `/auth` e links para as outras.
- [ ] Ver falhar, implementar, ver passar, commit.

### Task 2: Prerender

**Files:** Create `src/marketing/render.tsx`, `scripts/prerender.mjs`; modify `index.html`, `package.json` (`build`), `firebase.json`, `vercel.json`, `public/sw.js`, `public/robots.txt`; create `public/og.png`; test `src/marketing/render.test.tsx`.

**Produces:** `buildSite(template: string): Record<string, string>` (arquivo → conteúdo).

- [ ] Teste: arquivos gerados; título, descrição, canônico, `h1` por página; `app.html` com `noindex` e `#root` vazio; sitemap com quatro URLs; aspas escapadas.
- [ ] Ver falhar, implementar, `npm run build`, commit.

### Task 3: Sessão

**Files:** Create `src/lib/sessionHint.ts`; modify `src/auth/AuthContext.tsx`, `src/App.tsx`, `index.html`; test `src/lib/sessionHint.test.ts`.

**Produces:** `SESSION_KEY = "hubReceitas.session"`, `setSessionHint(on: boolean): void`, `hasSessionHint(): boolean`.

- [ ] Teste: grava, remove, e não lança com storage bloqueado.
- [ ] Ver falhar, implementar; script no `<head>` esconde `[data-prerender]` e aplica o tema; commit.

### Task 4: Verificação

- [ ] `npm run typecheck && npm run test:ci && npm run build`.
- [ ] No navegador, sobre `dist`, com as mesmas regras de rewrite: visitante em `/`, rota privada, navegação, celular, escuro.

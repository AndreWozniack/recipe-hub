# Landing page com livro de receitas interativo

Data: 30/12/2026. Situação: aprovado.

## Intenção e por quê

A página inicial atual (`/`, em `src/marketing/MarketingPage.tsx`) cumpre bem o papel técnico de SEO e pré-renderização, mas parece uma página institucional de texto corrido em coluna única. Quem entra pela primeira vez não enxerga de imediato a alma do **Hub Receitas**: um livro de receitas virtual vivo, muito fácil de abrir e consultar na bancada, simples de compartilhar com a família e prático para dobrar receitas ou organizar um almoço inteiro.

O objetivo desta mudança é redesenhar `/` (e harmonizar o acabamento visual das três subpáginas públicas em `src/marketing/`) para que o visitante **experimente o livro aberto logo nos primeiros segundos**, sem precisar criar conta antes.

## Objetivos

- Mostrar funcionando na primeira dobra como é fácil **consultar receitas** (folhear páginas limpas, com ingredientes e preparo organizados) e **compartilhar com a família** (livro colaborativo + link público que abre sem conta).
- Permitir que o visitante teste na hora o **ajuste de porções** (ex.: subir de 4 para 12 pessoas) vendo as quantidades recalcularem ao vivo com a mesma função real do app (`scaleIngredientQuantity`).
- Apresentar de forma visual e honesta os demais momentos do produto:
  - **Salvar rápido** por link da internet, foto do caderno manuscrito ou texto colado (inclusive salvamento direto).
  - **Montar uma refeição inteira** para um almoço de família ou ocasião especial combinando receitas do livro em **uma única lista de compras somada por corredor** (descontando itens da despensa).
  - **Cozinhar sem bagunça** com o modo passo a passo (timers integrados e tela acesa), exportação de livro em PDF e acesso offline às receitas abertas no aparelho.
- Preservar 100% da arquitetura atual de SEO e performance: HTML estático gerado no pós-build (`scripts/prerender.mjs` + `src/marketing/render.tsx`), zero piscada da landing para usuários logados (`has-session` + `[data-prerender]`), temas claro e escuro, acessibilidade por teclado, `prefers-reduced-motion` e funcionamento fluido desde telas de 360px.

## Fora desta versão

- Criar funcionalidades novas na área logada ou no banco/API (como uma entidade nova de "evento" separada dos livros, plano semanal e lista de compras existentes).
- Mostrar valores em dinheiro dos planos (vêm do Stripe e não existem no momento do build).
- Adicionar bibliotecas externas novas ao `package.json`.
- Alterar rotas privadas, regras do Firebase, `sw.js`, `firebase.json` ou `vercel.json`.

## Anti-objetivos (o que faria isto falhar)

- Prometer recursos que ainda não existem no app ou sugerir IA grátis ilimitada.
- Cair em clichês genéricos de página gerada: grade de 6 cartões idênticos com sombra cinza, rótulos em CAIXA ALTA espaçada acima de cada seção, uma palavra isolada em itálico/cor diferente no `h1`, ou setas `→` nos botões.
- Espremer controles demais no celular (abaixo de 390px a folha do livro precisa continuar limpa, legível e confortável ao toque).
- Ter mais de um `<h1>` na página (títulos de receitas dentro das prévias devem ser `<h3>`, nunca `<h1>`).
- Tocar em `window`, `document` ou `localStorage` fora de `useEffect`/handlers durante a renderização, quebrando o `renderToStaticMarkup` em Node.
- Perder links entre as quatro páginas públicas (`PAGES`) ou links para `/auth`.

## Abordagens consideradas

| Abordagem | O que ganha | O que perde |
|---|---|---|
| **1. Livro Aberto Interativo no topo (escolhida)** | Prova na prática, em 5 segundos, que consultar, aumentar porções e dividir com a família é simples; mantém HTML inicial indexável | Exige cuidado extra de layout responsivo e compatibilidade com pré-render estático |
| 2. Vitrine Editorial estática com cenas do produto | Leitura rápida só rolando a tela, construção mais simples | O visitante só observa ilustrações da interface, sem sentir o livro funcionando |
| 3. Tour guiado por abas ("Consultar · Compartilhar · Planejar") | Página mais curta | Esconde diferenciais importantes atrás de cliques em abas |

Escolha: **Abordagem 1**, porque o próprio app já tem uma identidade tátil forte de livro aberto (`.reader-sheet` sobre `--desk` em `src/index.css` e `BookReader.tsx`), e trazê-la viva para a entrada comunica o produto melhor que qualquer parágrafo explicativo.

## Direção visual e sistema de desenho

A landing usa os próprios tokens do produto em `src/index.css` para que a passagem de `/` para `/auth` e para o app seja contínua:

- **Cores base (claro / escuro):**
  - Papel da página (`--background`): `#FCFBF8` / `#1F1814`
  - Mesa de apoio do livro (`--desk`): `#DED7CB` / `#100D0A` — usada como moldura tátil sob a folha da receita e sob o painel da refeição em família
  - Superfície de apoio (`--card`): `#FAF8F3` / `#2A221D`
  - Tinta principal (`--foreground`): `#2E251F` / `#F7F3EC`
  - Destaque quente (`--primary`): `#FA7915` (laranja açafrão) — ações principais e controles ativos
  - Destaque fresco (`--accent`): `#2EB85C` (verde erva) — confirmações vivas (link pronto para enviar, itens somados/marcados na lista)
- **Tipografia:**
  - `Playfair Display` para títulos de seção e nomes das receitas dentro da folha.
  - `Source Sans 3` para corpo de texto (largura máxima ~65–72 caracteres), ingredientes, quantidades e botões.
  - Caixa normal (sentence case) em todos os títulos e selos; numeração (`1, 2, 3`) usada apenas onde há ordem real (passos de preparo ou etapas de importação).
- **Onde concentrar a ousadia:**
  - O elemento memorável da página é a **folha real do livro (`.reader-sheet`) apoiada sobre a mesa (`bg-desk`)** logo na primeira dobra. As seções seguintes mantêm ritmo editorial limpo e silencioso para não disputar atenção com ela.

## Estrutura de `/`

```
+-----------------------------------------------------------------------+
| Cabeçalho: [Logo Hub Receitas]                 [Entrar] [Criar conta]   |
+-----------------------------------------------------------------------+
| HERO (2 colunas no desktop / empilhado no celular):                   |
|                                                                       |
|  Coluna esquerda:                   Coluna direita (moldura bg-desk): |
|  h1: As receitas da sua família     +-------------------------------+ |
|  em um livro fácil de abrir e       | Livro: Receitas da Família    | |
|  dividir.                           | [Vó Lúcia, Marina +4] [Enviar]| |
|  Subtítulo curto e direto           |-------------------------------| |
|  [Começar meu livro grátis]         | [Lasanha] [Assado] [Pudim]    | |
|  Funciona no celular e no PC,       | Lasanha de domingo da Vó      | |
|  sem instalar nada.                 | [- 4 porções +] [12 pessoas]  | |
|                                     | Ingredientes | Modo de preparo| |
|                                     +-------------------------------+ |
+-----------------------------------------------------------------------+
| SEÇÃO 2 — Guardar rápido, venha de onde vier                          |
| Origens reais (link com anúncios, foto do caderno, texto do WhatsApp) |
| convergindo em segundos para uma página limpa (com links para as      |
| páginas de importar da internet e digitalizar caderno).               |
+-----------------------------------------------------------------------+
| SEÇÃO 3 — Montar uma refeição inteira para receber a família          |
| Composição visual: as 3 receitas do almoço de domingo (Lasanha,       |
| Frango assado e Pudim para 12 pessoas) -> 1 lista única de mercado    |
| somada via aggregateIngredients/groupByAisle, com itens clicáveis e   |
| link para /lista-de-compras-de-receitas.                              |
+-----------------------------------------------------------------------+
| SEÇÃO 4 — Feito para o balcão da cozinha (faixa editorial com fios)   |
| Modo cozinha passo a passo (timers + tela acesa) | Livro em PDF para  |
| imprimir | Receitas do aparelho disponíveis mesmo sem internet        |
+-----------------------------------------------------------------------+
| SEÇÃO 5 — Perguntas frequentes + Chamada final para /auth             |
+-----------------------------------------------------------------------+
| Rodapé: links entre todas as páginas de PAGES + Termos e Reembolso    |
+-----------------------------------------------------------------------+
```

### Detalhes da prévia interativa no Hero (`InteractiveBookDemo`)

1. **Dados reais e familiares (3 receitas):**
   - *Lasanha de domingo da Vó Lúcia* (base 4 porções, com divisões de ingredientes como *Molho* e *Montagem* para mostrar suporte real a receitas com etapas/partes).
   - *Frango assado com batatas e alecrim* (base 4 porções, preparo simples de forno).
   - *Pudim de leite condensado* (base 6 porções, mostrando calda e creme).
2. **Troca de página:**
   - Abas curtas no topo da folha + botões `‹` / `›` com numeração estilo livro (`– 1 de 3 –` no pé da folha, igual ao `BookReader`).
   - A receita 1 sai renderizada no HTML estático do build para indexação completa e leitura imediata antes da hidratação.
3. **Recálculo de porções ao vivo:**
   - Botões `-` e `+` para diminuir/aumentar porções livremente (mínimo 1, máximo 30) mais um atalho rápido `"Almoço grande (12)"` / voltar à base.
   - Usa `scaleIngredientQuantity` (`src/lib/recipeCooking.ts`) para recalcular quantidades fracionárias e inteiras na hora.
4. **Demonstração de compartilhamento em família:**
   - Cabeçalho do livro exibe o contexto colaborativo (*"Livro: Receitas da Família · 6 membros"*).
   - Botão `"Compartilhar"` alterna um painel compacto logo abaixo do cabeçalho do livro como **prévia ilustrativa** (sem abrir `wa.me` nem gerar URL `/compartilhar/...` ou `/convite/...` real que daria 404): mostra o endereço de exemplo (`receitas.wozniack.com.br/compartilhar/exemplo-lasanha`), explica que **qualquer pessoa abre sem precisar de conta** e que a família pode colaborar no livro, oferece botão local `"Copiar exemplo"` com confirmação visual temporária (sem depender de clipboard real caso bloqueado) e link real `"Criar meu livro para compartilhar"` levando para `/auth`.

### Detalhes da seção "Refeição inteira para receber gente"

- Mostra de forma concreta como o app resolve um almoço de domingo ou ocasião especial hoje, sem prometer telas inexistentes:
  - Compartilha os **mesmos dados de exemplo** do Hero (`src/marketing/demoRecipes.ts`: *Lasanha de domingo da Vó Lúcia*, *Frango assado com batatas e alecrim* e *Pudim de leite condensado*), escalados para 12 pessoas.
  - A lista de compras é calculada em tempo real reaproveitando `aggregateIngredients` e `groupByAisle` (`src/lib/shoppingAggregate.ts`) sobre as três receitas escaladas com `scaleIngredientQuantity` — garantindo fidelidade absoluta aos corredores reais do app (`Hortifruti`, `Laticínios e ovos`, `Carnes e peixes`, `Padaria e mercearia`, `Temperos e condimentos`).
  - Itens básicos como sal e azeite aparecem separados como exemplo de despensa, e o visitante pode clicar nos itens da lista para riscar/desmarcar como no mercado.
  - Os três ingredientes de exemplo compartilham itens comuns (como ovos, alho e leite) com `item` preenchido para demonstrar a unificação real em uma única linha.

### Subpáginas públicas de busca (`PAGES.slice(1)`)

As três páginas de busca (`/importar-receita-da-internet`, `/digitalizar-caderno-de-receitas`, `/lista-de-compras-de-receitas`) continuam existindo nos mesmos endereços e com metadados únicos:
- Compartilham exatamente o **mesmo cabeçalho** de `/` (`Logo Hub Receitas` + `Entrar` + `Criar conta` apontando para `/auth`) e o mesmo rodapé padronizado.
- O quadro demonstrativo de antes → depois (`demo`) passa a exibir o resultado ("O que o app guarda") com o acabamento `.reader-sheet` sobre `bg-desk`, mantendo unidade visual com `/`.

## Componentes e arquivos envolvidos

- `src/marketing/pages.ts`: atualizar textos de `/` para refletir o novo posicionamento centrado em facilidade de consulta, família e refeições completas, mantendo os 4 caminhos de `PAGES` e metadados únicos.
- `src/marketing/demoRecipes.ts` (novo): as 3 receitas de exemplo (com `id`, divisões de ingredientes, `item` para unificação na lista e preparo curto) reutilizadas por `InteractiveBookDemo` e `FamilyMealDemo`.
- `src/marketing/InteractiveBookDemo.tsx` (novo): folha interativa do livro de família para o Hero de `/` (SSR-safe, sem efeitos colaterais fora de eventos do usuário).
- `src/marketing/FamilyMealDemo.tsx` (novo): composição interativa das 3 receitas de `demoRecipes.ts` escaladas para 12 pessoas, calculando a lista única via `aggregateIngredients` + `groupByAisle`.
- `src/marketing/MarketingPage.tsx`: separar claramente a estrutura rica de `/` (Hero em duas colunas com `InteractiveBookDemo`, seção de captura rápida, seção `FamilyMealDemo`, faixa de recursos de cozinha, FAQ e CTA final) e o layout harmonizado das 3 subpáginas de uso.
- `src/marketing/marketing.test.tsx` e `src/marketing/render.test.tsx`: manter todas as garantias atuais de SEO/rotas e adicionar testes para as interações da landing (virar receita, alterar porções recalculando quantidades, abrir prévia de compartilhamento e marcar item na lista demonstrativa).

## Testes e verificação

- `npm run typecheck` sem erros.
- `npm run test:ci` cobrindo:
  - Os 4 endereços com `<title>`, `<meta name="description">` e `rel="canonical"` únicos.
  - Exatamente um `<h1>` por página pública, presença de links para `/auth` e para todas as outras páginas de `PAGES`.
  - Interação em `/`: trocar de receita atualiza o título/ingredientes da folha; clicar em aumentar porções ou no atalho de 12 porções recalcula as quantidades exibidas; clicar em compartilhar revela a explicação do link sem conta.
  - `buildSite` em ambiente Node (`@vitest-environment node`) gerando `index.html`, as 3 subpáginas, `app.html` (`noindex`) e `sitemap.xml` com a primeira receita presente no HTML estático.
- `npm run build` executando `vite build && node scripts/prerender.mjs` até o fim sem avisos de SSR.
- Verificação visual no navegador em desktop e largura mobile (375px), nos temas claro e escuro.

## Decisões minhas, para você conferir

- **Mesma identidade quente do app:** mantive a paleta creme/laranja/mesa e as fontes `Playfair Display` + `Source Sans 3` já usadas no produto para não haver choque visual entre a vitrine e o app aberto.
- **Refeições para eventos com o que já existe hoje:** representei essa ideia como a combinação de várias receitas do livro com porções ampliadas (ex.: 12 pessoas) gerando uma única lista de compras somada por corredor, sem prometer um módulo separado ainda não construído.
- **Três receitas brasileiras clássicas na demonstração:** escolhi *Lasanha de domingo da Vó Lúcia*, *Frango assado com batatas* e *Pudim de leite condensado* por mostrarem divisões de receita, recálculo claro de unidades e ingredientes que se somam bem na lista do mercado.
- **Três subpáginas de SEO preservadas e atualizadas:** mantive `/importar-receita-da-internet`, `/digitalizar-caderno-de-receitas` e `/lista-de-compras-de-receitas` com o mesmo cabeçalho (`Entrar` + `Criar conta`), rodapé e visual de folha do livro no quadro demonstrativo.
- **Cabeçalho único nas 4 páginas públicas:** optei por `Entrar` + `Criar conta` em todas as páginas de `PAGES` em vez de links condicionais, mantendo a navegação simples e previsível.
- **Lista da refeição calculada de verdade com as funções do app:** `FamilyMealDemo` reaproveita `demoRecipes.ts`, `scaleIngredientQuantity`, `aggregateIngredients` e `groupByAisle` (com os nomes reais de corredor de `shoppingAggregate.ts`: `Hortifruti`, `Laticínios e ovos`, `Padaria e mercearia`, etc.). Nota: o `scaleIngredientQuantity` já devolve vírgula decimal (`1,5`) ao escalar frações, igual ao app.
- **Painel de compartilhamento ilustrativo sem links mortos:** não abre `wa.me` nem aponta para URLs fictícias que retornariam 404; mostra o exemplo visual, permite copiar o texto de exemplo com confirmação local e leva para `/auth`.

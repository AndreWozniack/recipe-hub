# Landing page e páginas de uso para quem vem do Google

Data: 23/12/2026. Situação: aguardando aprovação.

## Intenção

Quem busca no Google uma forma de resolver um problema ("guardar receitas", "salvar receita de um link") precisa encontrar o Hub Receitas, entender para que serve e criar a conta.

## Objetivos

- Explicar o app em uma leitura rápida.
- Uma página para cada busca principal, com texto próprio.
- Texto e metadados presentes no HTML, sem depender de JavaScript.
- Levar ao cadastro (`/auth`).

## Fora desta versão

- Receitas públicas indexáveis, blog e outros idiomas.
- Ferramentas de medição e anúncios.
- Troca de framework.
- Mostrar preço (ele vem do Stripe e não é conhecido no build).

## O que faria isto falhar

- Prometer recurso que não existe, ou "grátis ilimitado".
- Quebrar o app para quem já usa: rotas, instalação (PWA) ou uso sem internet.
- Quem está logado ver a landing piscar ao abrir `/`.
- Rotas privadas indexadas como cópias da landing.

## Abordagens consideradas

| Abordagem | Ganha | Perde |
|---|---|---|
| A. Só a landing | Rápido, pouca manutenção | Uma página disputa poucas buscas |
| **B. Landing + 3 páginas de uso (escolhida)** | Cada busca tem página própria, só com recursos prontos | Mais texto para manter |
| C. Receitas públicas | Maior potencial de tráfego | Exige consentimento e moderação |

## Páginas

| Endereço | Assunto | Título (`<title>`) |
|---|---|---|
| `/` | O que é, para que serve, como funciona, perguntas | Hub Receitas: seu livro de receitas digital |
| `/importar-receita-da-internet` | Colar o link ou o texto | Como salvar receitas da internet · Hub Receitas |
| `/digitalizar-caderno-de-receitas` | Foto do caderno, recorte ou print | Digitalizar caderno de receitas por foto · Hub Receitas |
| `/lista-de-compras-de-receitas` | Lista somada e separada por corredor | Lista de compras a partir de receitas · Hub Receitas |

Estrutura de `/`: título e botão; para que serve (os três usos, cada um com link para sua página); como funciona em três passos; o que mais há (livros em família, compartilhar por link, modo cozinha, cardápio da semana, PDF, uso sem internet); perguntas frequentes; botão final.

Cada página de uso: o problema, o passo a passo, uma imagem ou desenho da tela, perguntas do assunto, links para as outras e botão de cadastro.

Sobre custo, o texto diz: começar é grátis, a importação por IA tem limite mensal e há um plano Premium com limite maior.

Nome: **Hub Receitas** em todo lugar (hoje a landing diz "Minhas Receitas").

Visual: o atual (cores, Playfair Display e Source Sans 3), com tema claro e escuro.

## Como funciona

- **HTML pronto no build.** Um passo depois do `vite build` renderiza os mesmos componentes React para texto e grava um arquivo por página, com título, descrição, endereço canônico e dados de compartilhamento próprios. Sem dependência nova.
- **Casca do app separada.** `index.html` passa a ser a landing pronta. As demais rotas passam a receber `app.html`, vazio e com `noindex`. Muda em `firebase.json`, `vercel.json` e no `sw.js` (que passa a guardar `app.html` para uso sem internet).
- **Quem está logado.** Uma marca no `localStorage`, gravada no login, esconde o texto pronto antes de a tela aparecer.
- **Visitante.** `/` mostra a landing enquanto a sessão é verificada, no lugar do indicador de carregamento (quando não há a marca).

## SEO

- Endereço canônico em `https://receitas.wozniack.com.br`.
- `sitemap.xml` e a linha `Sitemap:` no `robots.txt`.
- Imagem de compartilhamento 1200×630 (a atual aponta para um caminho que não existe e o arquivo tem 21×20).
- Dados estruturados `WebApplication`.
- Um `h1` por página e textos alternativos nas imagens.

## Testes

- Automático, sobre o resultado do build: cada página tem título, descrição e canônico únicos, um `h1` e o texto no HTML; o sitemap lista as quatro; `app.html` tem `noindex`.
- No navegador: visitante e logado em `/`, abrir rota privada direto, navegar entre as páginas, celular e tema escuro.

## Para você fazer depois de publicar

Cadastrar o domínio no Google Search Console e enviar o sitemap. O efeito leva semanas.

## Decisões minhas, para você conferir

- Nome "Hub Receitas".
- Não há dados de volume de busca: os endereços e títulos são minha estimativa.
- Sem preço na página.
- Sem dados estruturados de perguntas frequentes: o Google quase não os exibe para sites como este.

## Fica para quem implementar

Componentes, textos finais e desenho das imagens.

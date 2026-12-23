# Painel de gestão (`/admin`), primeira versão

Data: 23/12/2026. Situação: aprovado em 23/12/2026.

## Intenção

O dono do app quer um lugar único, parecido com um CMS, para ver usuários, contas, uso e faturamento. Hoje isso está espalhado entre o console do Firebase, o Stripe e o Dokploy, e não há nenhuma tela de administração no site nem na API.

## Objetivos

- Ver todas as contas, com plano, uso de IA no mês e último acesso.
- Abrir uma conta e ver seus detalhes em contagens.
- Chegar ao cliente no Stripe com um clique.
- Acesso restrito ao dono, verificado na API.

## Fora desta versão

- Qualquer ação que altere dados (cota, bloqueio, exclusão, moderação). Fica para a fase 2, com registro de cada ação.
- Cobrança, reembolso e notas: continuam no Stripe.
- Ver o conteúdo de receitas, livros ou fotos de outras pessoas.
- Vários administradores, papéis ou permissões.
- Tela de assinatura para o usuário comum. A API tem as rotas de cobrança, o site não as chama; é um trabalho separado.

## O que faria isto falhar

- Uma conta comum conseguir ler qualquer dado do painel.
- A chave de serviço do Firebase aparecer no repositório, no log, no navegador ou em uma resposta.
- O painel derrubar a API usada pelo app.

## Abordagens consideradas

| Abordagem | Ganha | Perde |
|---|---|---|
| **`/admin` no site e rotas na API (escolhida)** | Mesmo login, visão completa, um só deploy por repositório | Mais código; a API passa a guardar um segredo poderoso |
| Appsmith ou NocoDB no Dokploy | Rápido de subir | Só enxerga bem o Postgres; mais um serviço exposto |
| App de admin separado | Isolado do site público | Duplica login, deploy e manutenção para uma pessoa só |

O dono escolheu a primeira.

## Telas

`/admin` tem quatro números no topo (contas, ativas em 30 dias, assinantes, usos de IA no mês) e a lista de contas com busca por nome ou e-mail, ordenada pelo último acesso.

Tocar em uma linha abre o detalhe: e-mail, nome, data de criação, forma de login, se está desativada, plano, uso de IA no mês por tipo, quantidade de receitas, quantidade de links públicos e o botão "Abrir no Stripe" (só se houver cliente no Stripe).

Há um botão "Atualizar". Sem atualização automática.

Estados: carregando, erro com "tentar de novo", lista vazia e busca sem resultado. No celular a tabela vira cartões.

Quem não é administrador e abre `/admin` vê a página de "não encontrado". Não há link para o painel em menus de usuários comuns; para o administrador aparece um item no menu da conta.

## API (`recipe-api`)

Três rotas novas, todas `GET`:

- `/admin/me`: responde `200` ao administrador, sem consultar dados.
- `/admin/overview`: os quatro números e a lista de contas.
- `/admin/user?uid=...`: o detalhe de uma conta. Parâmetro na query porque o roteador atual só compara o caminho exato.

Uma guarda `withAdmin`, sobre a autenticação existente:

1. Sem token válido: `401`.
2. `uid` fora de `ADMIN_UIDS`: `404`, para não anunciar que a rota existe.
3. `ADMIN_UIDS` vazio: ninguém é administrador.

Cada acesso ao detalhe gera uma linha de log com o `uid` do administrador e o `uid` consultado, sem dados pessoais.

### De onde vem cada dado

| Dado | Fonte |
|---|---|
| Contas, datas, forma de login, desativada | Firebase Auth (Admin SDK, `listUsers`) |
| Último acesso | `lastRefreshTime`, ou `lastSignInTime` se faltar |
| Plano e cliente do Stripe | Tabela `User` no Postgres. Conta sem linha é "grátis" |
| Uso de IA no mês (UTC, como na cota) | `AiUsageEvent` |
| Limite do mês | 150 se `active` ou `trialing`, senão `AI_MONTHLY_QUOTA` |
| Receitas | `users/{uid}/recipes` no Realtime Database |
| Links públicos | `sharedRecipes` filtrado por `authorId`, para incluir links antigos |

Receitas e links são lidos só no detalhe, nunca na lista. A resposta leva apenas contagens.

"Assinantes" conta status `active` ou `trialing`.

`listUsers` é paginado de mil em mil; a API percorre todas as páginas. Serve bem até alguns milhares de contas; passando disso, a lista precisa de paginação no painel.

Se o Firebase Admin não estiver configurado, as rotas de admin respondem `503` e o resto da API continua funcionando. A inicialização é feita só na primeira chamada de admin.

### Configuração nova

| Variável | Conteúdo |
|---|---|
| `ADMIN_UIDS` | IDs do Firebase separados por vírgula |
| `FIREBASE_SERVICE_ACCOUNT` | JSON da conta de serviço em base64 |
| `FIREBASE_DATABASE_URL` | `https://recipes-hub-2b2c3-default-rtdb.firebaseio.com` |

Dependência nova: `firebase-admin`.

O dono cria a chave no console do Firebase e coloca as três variáveis na aba Environment do Dokploy. A chave dá controle total sobre contas e banco: não vai para o repositório, chat nem log, e deve ser revogada no console se vazar.

## Site (`recipe-hub`)

- Rota `/admin`, carregada sob demanda, dentro da proteção de login existente.
- Chamadas com os cabeçalhos de `src/lib/aiAuth.ts` e o mesmo endereço de API usado pela IA.
- O item de menu aparece quando `/admin/me` responde `200`. A verificação é feita uma vez por sessão, ao abrir o menu da conta. O site não guarda lista de administradores.

## Testes

- API: a guarda (sem token, não administrador, `ADMIN_UIDS` vazio, administrador); a montagem da lista juntando Firebase e Postgres; contagens sem vazar conteúdo; `503` sem configuração. Firebase e Prisma simulados.
- Site: lista, busca, detalhe, erro e "não encontrado" para quem não é administrador.
- Manual, depois do deploy: entrar como administrador e como conta comum.

## Entrega

Uma PR para `dev` em cada repositório, primeiro a API. As variáveis precisam estar no Dokploy antes de o site com `/admin` chegar à produção. Sem elas, o painel mostra erro e o app continua normal.

## Decisões minhas, para você conferir

- Não administrador recebe `404`, não `403`.
- "Ativas em 30 dias" usa a última renovação de sessão.
- Contagem de receitas e links só no detalhe.
- Sem cache e sem atualização automática.

## Fica para quem implementar

Organização dos componentes, ordenação extra na tabela, formato exato do JSON e textos da interface.

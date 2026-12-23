# Assinatura Premium no perfil

Data: 23/12/2026. Situação: aprovado em 23/12/2026.

## Intenção

Permitir que a pessoa assine o Premium pelo app. A API já tem checkout, portal do cliente, status e webhook do Stripe, mas o site não tem nenhuma tela que os use. Sem isso não há receita.

## Objetivos

- Ver o plano e o uso de IA do mês.
- Assinar, e depois gerenciar ou cancelar.
- Saber o que fazer quando a cota acaba.
- Nunca cobrar duas vezes a mesma pessoa.

## Fora desta versão

- Formulário de cartão dentro do app.
- Plano anual, cupons, período de teste, Pix ou boleto.
- Benefícios Premium além da cota de IA.
- Mostrar a data em que uma assinatura cancelada termina (o Stripe mostra).
- Termos de uso e política de reembolso. São necessários antes de vender, e são decisão do dono.

## O que faria isto falhar

- Cobrar e não liberar o Premium.
- Permitir duas assinaturas para a mesma conta.
- Mostrar um preço diferente do cobrado.
- A seção quebrar o perfil quando o Stripe não está configurado.

## Abordagens consideradas

Pagamento: só as páginas hospedadas pelo Stripe (Checkout e portal). Já está pronto na API e o app nunca toca em dados de cartão. Um formulário próprio traria trabalho e responsabilidade sem ganho.

| Onde fica | Ganha | Perde |
|---|---|---|
| **Seção no perfil (escolhida)** | É para onde o Stripe já devolve a pessoa; menos código | Pouco espaço para divulgar |
| Página `/planos` | Espaço para comparar planos | Ficaria vazia com um único benefício |

## Seção "Plano" em `/perfil`

Sempre mostra o uso: "IA no mês: X de Y", uma barra e a data de renovação (dia 1º, em UTC, igual à cota). Abaixo do número: "Inclui o modo cozinha, gerado automaticamente ao salvar receitas."

| Situação | O que aparece |
|---|---|
| Grátis (inclui assinatura cancelada) | Benefício, preço e "Assinar Premium" |
| `active` ou `trialing` | Selo "ativo" e "Gerenciar assinatura" |
| `past_due`, `unpaid` ou `incomplete` | Selo "pendente", aviso de que vale o limite grátis e "Atualizar pagamento" (portal) |
| Stripe não configurado | Só o uso, sem botões |
| Falha ao consultar | Mensagem com "tentar de novo"; o resto do perfil funciona |

### Volta do pagamento

O Stripe devolve para `/perfil?session_id=...`. O Premium só vale depois que o webhook chega à API. A seção mostra "Confirmando assinatura..." e consulta o status a cada 3 segundos, por até 30 segundos. Se não confirmar, diz que o pagamento pode levar alguns minutos, oferece "Atualizar" e não oferece "Assinar" nesse carregamento. O parâmetro sai da URL depois.

### Cota esgotada

A API responde `429` com `code: "QUOTA_EXCEEDED"`. Na importação por IA e no modo cozinha pedido pela pessoa, o aviso ganha um botão "Ver plano" que leva ao perfil. A geração automática em segundo plano continua silenciosa.

## Mudanças na API (`recipe-api`)

`GET /billing/status` passa a devolver também:

- `configured`: `true` só com `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` e `STRIPE_PRICE_ID` preenchidos. Sem o webhook, o pagamento seria cobrado e o Premium nunca liberado.
- `price`: `{ amount, currency, interval }` lido do Stripe e guardado em memória por 10 minutos, ou `null` se a leitura falhar. Sem preço, não há botão de assinar.

`POST /billing/checkout`:

- responde `503` se não configurado;
- responde `409` se o status for `active`, `trialing`, `past_due`, `unpaid` ou `incomplete`;
- antes de criar a sessão, consulta no Stripe as assinaturas do cliente e também responde `409` se houver uma em aberto. Cobre o intervalo em que o webhook ainda não chegou.

`canceled` e `incomplete_expired` podem assinar de novo.

## Testes

- API: cada status no checkout (libera ou `409`), assinatura no Stripe ainda não refletida no banco, `configured` falso, preço indisponível. Stripe simulado.
- Site: cada linha da tabela, redirecionamento para checkout e portal, confirmação após a volta (com e sem sucesso), botão "Ver plano" na cota esgotada.
- Manual, com chaves **de teste** do Stripe: assinar com o cartão de teste, conferir o Premium, cancelar no portal.

## Configuração (dono)

1. No Stripe: produto "Premium" com preço mensal em reais, portal do cliente ativado e webhook para `https://receitas-api.wozniack.com/billing/webhook` com os eventos `checkout.session.completed`, `customer.subscription.updated` e `customer.subscription.deleted`.
2. No Dokploy: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID` e `APP_FRONTEND_URL=https://receitas.wozniack.com.br`.
3. Testar tudo em modo de teste antes de trocar para as chaves reais.

## Entrega

Uma PR para `dev` em cada repositório, API primeiro.

## Decisões minhas, para você conferir

- O modo cozinha automático **continua** contando na cota, e a tela avisa. Alternativa: não contar, o que ajuda o usuário grátis mas aumenta o seu custo de IA.
- O preço é definido só no Stripe.
- Quem está com cobrança pendente fica no limite grátis (comportamento atual da API).

## Fica para quem implementar

Componentes, textos finais e formato do aviso de cota.

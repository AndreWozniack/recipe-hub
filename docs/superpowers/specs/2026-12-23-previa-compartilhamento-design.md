# Prévia da receita compartilhada (WhatsApp)

Data: 23/12/2026. Situação: aprovado em 23/12/2026.

## Intenção

Link de receita enviado no WhatsApp mostra foto, nome e resumo. O WhatsApp não roda JavaScript, então os dados precisam vir no HTML.

## Desenho

- Vercel (domínio de produção): `/compartilhar/:id` vai para `api/share`, que entrega o `app.html` com título e metadados `og:` da receita, mantendo `noindex`.
- `api/share-image?id=` entrega a foto guardada no banco, só de receitas compartilhadas. Sem foto, `og.png`.
- Resumo: descrição; sem ela, ingredientes, tempo e porções.
- Leitura pública do Realtime Database, sem chave.
- Link inexistente ou banco fora: a página abre normal, sem prévia.

## Abordagens

| Abordagem | Ganha | Perde |
|---|---|---|
| **Funções na Vercel (escolhida)** | Sem infra nova, mesmo link | Não vale para `web.app` |
| Cloud Function no Firebase | Vale para `web.app` | Exige plano pago |
| Página na API (Dokploy) | Reaproveita a API | Muda o domínio do link |

# Catálogo de ingredientes e lista de compras unificada

## Por quê
A lista de compras soma pelo nome inteiro do ingrediente. "alho amassado" e
"Alho bem picado ou ralado" viram linhas separadas, e não dá para saber
quanto alho comprar.

## Objetivo
Uma linha por coisa que se compra, com o total:

    Alho      8,5 dentes + 2 a 3 cabeças
              amassado · bem picado ou ralado
    Cebola    3,5 un
              cebola grande cortada em 4 partes · cebola pequena · picada

Fora do objetivo: preços, corredor vindo do catálogo, converter cabeça em dente.

## Caminhos considerados
1. Separar item e preparo na IA. Barato, mas sem lista comum os nomes variam.
2. Catálogo de itens no banco da API. Consistente e evolui, mas pede tabela e curadoria.
3. Só regras no site. Sem IA, falha fácil.

Escolhido: **1 + 2**.

## Desenho

### Catálogo (API, Postgres)
- Tabela de itens: nome no singular ("alho"), apelidos, situação (`aprovado` ou `pendente`).
- Carga inicial: cerca de 300 itens comuns, já aprovados, incluindo os compostos
  que não podem ser confundidos (limão siciliano, batata doce, leite de coco,
  molho de tomate, caldo de legumes).
- `GET /ingredients/catalog`: público, devolve **só os aprovados**.

### IA (API)
- Cada ingrediente ganha `item`: o que se compra, sem preparo nem tamanho.
  O `name` continua com o texto completo.
- O prompt leva os nomes aprovados e pede para reaproveitá-los.
- Item que não existe no catálogo é gravado como `pendente`. Só vai para o
  catálogo público depois de aprovado, para que texto de uma receita pessoal
  não apareça para outras pessoas.
- O cache de respostas antigas da IA é invalidado, porque não tem `item`.

### Site
- `Ingredient.item?: string`, preservado ao salvar e compartilhar.
- Mudar o nome de um ingrediente no formulário apaga o `item` dele.
- Qual é o item: o `item` salvo (passando pelos apelidos); sem ele, o item do
  catálogo com que o nome começa, ganhando o mais longo. Prefixos como
  "raspas de", "suco de" e "dentes de" são ignorados. Se depois do trecho vier
  "de", não casa ("leite de amêndoas" não é "leite"). Sem correspondência, vale
  o nome inteiro, como hoje.
- Soma por item. Unidades que não se convertem aparecem juntas com "+".
- Quantidades "1 e 1/2" e "2 a 3" passam a ser entendidas (faixa soma mínimo e
  máximo). O que não der para somar aparece como está escrito; nada some.
- "Cabeças de alho" sem unidade: a unidade sai do começo do nome.
- A despensa compara pelo mesmo item.
- Sem catálogo (offline e sem cópia guardada), a lista funciona como hoje.
- Marcações de "comprado" passam a ser por item; as atuais se perdem uma vez.

## Receitas já salvas
A lista de compras tem o botão "Organizar ingredientes": `POST /ingredients/identify`
devolve o item de cada nome e o site grava nas receitas, sem refazer o modo cozinha.
Conta como um uso de IA.

## Entregas
1. Catálogo, IA e lista unificada. Já resolve as receitas salvas.
2. Tela no painel admin para aprovar pendentes e juntar duplicados (o nome
   juntado vira apelido).

## Testes
- Os casos da captura de tela (alho, cebola, limão) como teste da soma.
- Casos que não podem juntar: limão × limão siciliano, leite × leite de coco.
- API: `item` no esquema, pendentes fora do catálogo público.

## Decisões minhas, para conferir
- Catálogo único para todos os usuários.
- A linha mostra os textos originais embaixo, em vez de um campo "preparo".
- A aprovação é manual; nada entra no catálogo público sozinho.

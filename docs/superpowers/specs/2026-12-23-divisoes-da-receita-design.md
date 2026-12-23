# Divisões na receita (ingredientes e modo de preparo)

Data: 23/12/2026. Situação: aprovado em 23/12/2026.

## Intenção

Guardar um prato com várias preparações (chester, manteiga, batatas, farofa) numa receita só, sem virar uma lista corrida.

## Regras

- Ingredientes e passos têm divisões **independentes**: os grupos de ingredientes não correspondem às etapas do preparo.
- Divisões são opcionais. Receita sem divisão não muda em nada, e não há migração.
- Aparecem na tela da receita, link compartilhado, leitor de livro, PDF e modo cozinhar.
- Importação por texto, foto e link reconhece as divisões. Limite do texto: 5.000 → 12.000 caracteres.
- Lista de compras e semana continuam somando tudo.

## Dados

- `Ingredient.section?: string`
- `Recipe.stepSections?: string[]`, alinhado a `steps` (`""` = sem divisão). Omitido ou vazio quando nenhum passo tem divisão.

## Abordagens consideradas

- **Rótulo em cada item (escolhida):** listas continuam planas; compras, backup, busca e porções não mudam.
- Receita feita de blocos com ingredientes e passos próprios: força a mesma divisão nos dois lados e exige mexer em muito mais código.

## Fora desta versão

- Puxar outra receita para dentro desta.
- Reordenar divisões.

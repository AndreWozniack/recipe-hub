# Divisões na receita: plano

**Spec:** ../specs/2026-12-23-divisoes-da-receita-design.md. Execução na própria sessão. Branch `claude/receita-divisoes` nos dois repositórios; PRs para `dev`.

## Review Focus

- Passo vazio removido não pode deslocar `stepSections`.
- Remover todas as divisões ao editar precisa apagar o que estava gravado.
- Realtime Database rejeita `undefined` dentro de arrays: omitir `section` vazio.
- Divisão sem nome depois de uma nomeada se junta à anterior.
- Copiar (livro, link, importação) não pode perder as divisões.

## Tarefas

1. **API** (`recipe-api`): `ai.ts` devolve `ingredients[].section` e `stepSections` (a IA responde passos como `{section, text}`); `urlParser.ts` marca `HowToSection` como linha `## nome`; `validation.ts` 12.000 caracteres, corpo 40.000, preserva quebras de linha; modo cozinhar recebe as divisões, até 20 passos. Testes em `tests/modules/recipes/sections.test.ts`.
2. **Site, dados:** `src/lib/sections.ts` (`groupBySection`, `toBlocks`, `fromBlocks`), tipos, `recipeData.ts`, `recipeAI.ts`, `recipeCookAI.ts`, cópias (`bookPermissions`, compartilhamento, `Index`, `SharedRecipe`).
3. **Site, telas:** formulário com divisões; tela da receita, link, leitor, modo cozinhar.
4. **PDF:** `content.ts` e `RecipeBookDocument.tsx`.
5. **Verificação:** testes, typecheck, build e a receita do chester de ponta a ponta.

import { singularize } from "@/lib/shoppingAggregate";
import type { Ingredient } from "@/types/recipe";

export interface CatalogItem {
  name: string;
  aliases: string[];
}

/** Começos que não mudam o que se compra: "raspas de limão" continua sendo limão. */
const PREFIX = /^(raspa|suco|polpa|folha|cabeca|dente|ramo|talo) de /;

function findAlias(name: string, catalog: CatalogItem[]): string | undefined {
  const text = singularize(name).replace(PREFIX, "");
  let best: { length: number; name: string } | undefined;
  for (const item of catalog) {
    for (const alias of [item.name, ...item.aliases]) {
      const key = singularize(alias);
      // "leite de amêndoa" não é "leite": depois do item não pode vir "de".
      const matches = text === key || (text.startsWith(`${key} `) && !/^ (de|da|do) /.test(text.slice(key.length)));
      if (matches && key.length > (best?.length ?? 0)) best = { length: key.length, name: item.name };
    }
  }
  return best?.name;
}

/** O que se compra para este ingrediente, se der para saber. */
export function itemFor(ingredient: Ingredient, catalog: CatalogItem[]): string | undefined {
  const saved = ingredient.item?.trim();
  if (saved) {
    const key = singularize(saved);
    const known = catalog.find((c) => [c.name, ...c.aliases].some((a) => singularize(a) === key));
    return known?.name ?? saved.toLowerCase();
  }
  return findAlias(ingredient.name ?? "", catalog);
}

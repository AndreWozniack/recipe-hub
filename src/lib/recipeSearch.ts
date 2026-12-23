import { normalizeText, singularize } from "@/lib/shoppingAggregate";
import type { Recipe } from "@/types/recipe";

export const SORT_LABELS = {
  recent: "Mais recentes",
  cooked: "Mais feitas",
  fastest: "Mais rápidas",
  name: "Nome (A–Z)",
} as const;

export type SortOrder = keyof typeof SORT_LABELS;

/** Todos os termos precisam aparecer em título, descrição, ingredientes ou tags. */
export function matchesQuery(recipe: Recipe, query: string): boolean {
  const text = [
    recipe.title,
    recipe.description ?? "",
    ...(recipe.ingredients ?? []).map((ingredient) => ingredient.name),
    ...(recipe.tags ?? []),
  ].join(" | ");
  const exact = normalizeText(text);
  const singular = singularize(text);

  return normalizeText(query)
    .split(/[\s,+]+/)
    .filter((term) => term && term !== "e")
    .every((term) => exact.includes(term) || singular.includes(singularize(term)));
}

export function withinTime(recipe: Recipe, maxMinutes: number | null): boolean {
  if (maxMinutes === null) return true;
  return !!recipe.prepTime && recipe.prepTime <= maxMinutes;
}

export function sortRecipes(recipes: Recipe[], order: SortOrder): Recipe[] {
  const recent = (a: Recipe, b: Recipe) => b.createdAt.getTime() - a.createdAt.getTime();
  const compare: Record<SortOrder, (a: Recipe, b: Recipe) => number> = {
    recent,
    cooked: (a, b) => (b.cookedCount ?? 0) - (a.cookedCount ?? 0) || recent(a, b),
    fastest: (a, b) => (a.prepTime || Infinity) - (b.prepTime || Infinity) || recent(a, b),
    name: (a, b) => a.title.localeCompare(b.title, "pt-BR"),
  };
  return [...recipes].sort(compare[order]);
}

export function parseTags(raw: string): string[] {
  const seen = new Map<string, string>();
  raw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .forEach((tag) => {
      if (!seen.has(normalizeText(tag))) seen.set(normalizeText(tag), tag);
    });
  return [...seen.values()];
}

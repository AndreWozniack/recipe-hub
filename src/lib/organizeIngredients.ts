import type { Ingredient, Recipe } from "@/types/recipe";

const missing = (ingredient: Ingredient) => !ingredient.item && Boolean(ingredient.name?.trim());

export const needsOrganizing = (recipes: Recipe[]) =>
  recipes.filter((recipe) => recipe.ingredients.some(missing));

/** Descobre o item dos ingredientes que não têm; devolve só o que mudou. */
export async function organizeIngredients(
  recipes: Recipe[],
  identify: (names: string[]) => Promise<string[]>,
): Promise<Array<{ id: string; ingredients: Ingredient[] }>> {
  const names = [
    ...new Set(recipes.flatMap((r) => r.ingredients.filter(missing).map((i) => i.name.trim()))),
  ];
  if (names.length === 0) return [];
  const items = await identify(names);
  const byName = new Map(names.map((name, i) => [name, items[i]]));

  return recipes.flatMap((recipe) => {
    let changed = false;
    const ingredients = recipe.ingredients.map((ingredient) => {
      const item = missing(ingredient) ? byName.get(ingredient.name.trim()) : undefined;
      if (!item) return ingredient;
      changed = true;
      return { ...ingredient, item };
    });
    return changed ? [{ id: recipe.id, ingredients }] : [];
  });
}

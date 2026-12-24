import { ShoppingListItem } from "@/data/repositories";
import { Ingredient, Recipe } from "@/types/recipe";
import { aggregateIngredients, type ShoppingRow } from "@/lib/shoppingAggregate";
import type { CatalogItem } from "@/lib/ingredientItems";

export const normalizeRecipe = (recipe: Recipe): Recipe => ({
  ...recipe,
  folderId: recipe.folderId || null,
  title: recipe.title || "Receita sem nome",
  description: recipe.description || "",
  categories: Array.isArray(recipe.categories) ? recipe.categories : [],
  ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
  instructions: recipe.instructions || "",
  steps: Array.isArray(recipe.steps) ? recipe.steps.filter((s) => s?.trim()) : undefined,
  // Filtrado junto com os passos, para não desalinhar.
  stepSections: recipe.stepSections?.length
    ? (recipe.steps ?? []).flatMap((s, i) => (s?.trim() ? [recipe.stepSections?.[i] ?? ""] : []))
    : undefined,
  isFavorite: Boolean(recipe.isFavorite),
  tags: Array.isArray(recipe.tags) ? recipe.tags : [],
  cookMode:
    recipe.cookMode &&
    Array.isArray(recipe.cookMode.steps) &&
    recipe.cookMode.steps.length > 0
      ? {
          summary: recipe.cookMode.summary || "",
          estimatedTotalMinutes: recipe.cookMode.estimatedTotalMinutes,
          steps: recipe.cookMode.steps.map((step, index) => ({
            id: step.id || `step-${index + 1}`,
            title: step.title || `Passo ${index + 1}`,
            instruction: step.instruction || step.title || "",
            estimatedMinutes: step.estimatedMinutes,
            ingredients: Array.isArray(step.ingredients) ? step.ingredients : [],
            tips: Array.isArray(step.tips) ? step.tips : [],
          })),
        }
      : null,
});

export function buildShoppingListIngredients(
  recipes: Recipe[],
  shoppingList: ShoppingListItem[],
  catalog: CatalogItem[] = [],
): ShoppingRow[] {
  const all: Ingredient[] = [];
  shoppingList.forEach(({ recipeId, times = 1 }) => {
    const recipe = recipes.find((item) => item.id === recipeId);
    if (recipe) for (let i = 0; i < times; i++) all.push(...recipe.ingredients);
  });
  return aggregateIngredients(all, catalog);
}

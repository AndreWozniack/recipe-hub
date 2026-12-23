import { Ingredient, Recipe } from "@/types/recipe";
import { formatQuantity, parseQuantity } from "@/lib/shoppingAggregate";

export interface RecipeStep {
  id: string;
  text: string;
  title?: string;
  instruction?: string;
  estimatedMinutes?: number;
  ingredients?: string[];
  tips?: string[];
}

// Inteiro misto, fração, fração unicode ou decimal.
const QUANTITY_PATTERN = /\d+\s+\d+\/\d+|\d+\/\d+|(?:\d+\s*)?[½¼¾⅓⅔⅛]|\d+(?:[.,]\d+)?/g;

export function parseInstructionSteps(instructions: string): RecipeStep[] {
  const normalized = instructions
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (normalized.length === 0) {
    return [{ id: "step-1", text: "Sem instruções disponíveis." }];
  }

  const bulletLikeLines = normalized.filter((line) =>
    /^(\d+[.)-]?|[-*•])\s+/.test(line),
  );

  const source =
    bulletLikeLines.length >= 2
      ? bulletLikeLines.map((line) => line.replace(/^(\d+[.)-]?|[-*•])\s+/, ""))
      : normalized.join(" ").split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú])/);

  return source
    .map((step) => step.trim())
    .filter(Boolean)
    .map((text, index) => ({
      id: `step-${index + 1}`,
      text,
      title: `Passo ${index + 1}`,
      instruction: text,
      ingredients: [],
      tips: [],
    }));
}

export function scaleIngredientQuantity(
  quantity: string,
  multiplier: number,
): string {
  const trimmed = quantity.trim();
  if (multiplier === 1) return trimmed;

  return trimmed.replace(QUANTITY_PATTERN, (token) => {
    const value = parseQuantity(token);
    return value === null ? token : formatQuantity(value * multiplier);
  });
}

export function buildCookModeIngredients(
  ingredients: Ingredient[],
  multiplier: number,
): Ingredient[] {
  return ingredients.map((ingredient) => ({
    ...ingredient,
    quantity: scaleIngredientQuantity(ingredient.quantity, multiplier),
  }));
}

export function getRecipeServings(recipe: Recipe): number {
  return recipe.servings && recipe.servings > 0 ? recipe.servings : 1;
}

import type { AIRecipeResponse } from "@/lib/recipeAI";
import { mirrorRemoteImage } from "@/lib/recipeImages";
import type { Recipe } from "@/types/recipe";

/** Salva o resultado da IA direto, sem passar pelo formulário. */
export async function saveImported(
  parsed: AIRecipeResponse,
  addRecipe: (recipe: Omit<Recipe, "id" | "createdAt">, options?: { skipCookMode?: boolean }) => Promise<Recipe>,
  options?: { skipCookMode?: boolean },
): Promise<Recipe> {
  if (parsed.ingredients.length === 0 || parsed.steps.length === 0) {
    throw new Error('A receita veio incompleta. Use "Revisar antes" para completar.');
  }
  const imageUrl = parsed.imageUrl ? await mirrorRemoteImage(parsed.imageUrl) : undefined;
  return addRecipe(
    {
      title: parsed.title,
      description: parsed.description,
      categories: parsed.categories,
      ingredients: parsed.ingredients,
      steps: parsed.steps,
      ...(parsed.stepSections && { stepSections: parsed.stepSections }),
      instructions: parsed.steps.join("\n"),
      prepTime: parsed.prepTime,
      servings: parsed.servings,
      difficulty: parsed.difficulty,
      isFavorite: false,
      imageUrl,
    },
    options,
  );
}

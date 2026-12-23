import { Recipe } from "@/types/recipe";
import { BookRecipe, BookRole } from "@/types/book";

export const ROLE_LABELS: Record<BookRole, string> = {
  owner: "Dono",
  editor: "Editor",
  viewer: "Leitor",
};

export const ROLE_DESCRIPTIONS: Record<BookRole, string> = {
  owner: "Gerencia membros, convites e o livro",
  editor: "Adiciona, edita e remove receitas",
  viewer: "Apenas vê e copia receitas",
};

export const canEditRecipes = (role?: BookRole | null) => role === "owner" || role === "editor";
export const canManageBook = (role?: BookRole | null) => role === "owner";

type RecipeInput = Omit<Recipe, "id" | "createdAt">;

/** Campos que vão para o livro (sem dados pessoais da biblioteca de origem). */
export function toBookRecipePayload(recipe: RecipeInput | Recipe): RecipeInput {
  return {
    title: recipe.title,
    description: recipe.description,
    categories: recipe.categories ?? [],
    ingredients: recipe.ingredients ?? [],
    instructions: recipe.instructions ?? "",
    steps: recipe.steps,
    ...(recipe.stepSections?.length && { stepSections: recipe.stepSections }),
    prepTime: recipe.prepTime,
    servings: recipe.servings,
    difficulty: recipe.difficulty,
    imageUrl: recipe.imageUrl,
    tags: recipe.tags,
    cookMode: recipe.cookMode ?? null,
    isFavorite: false,
    folderId: null,
  };
}

/** Receita do livro -> rascunho para a biblioteca pessoal de quem copia. */
export function bookRecipeToPersonalDraft(recipe: BookRecipe): RecipeInput {
  return toBookRecipePayload(recipe);
}

const INVITE_CODE_BYTES = 16;

export function generateInviteCode(): string {
  const bytes = new Uint8Array(INVITE_CODE_BYTES);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function createInviteLink(code: string): string {
  return `${window.location.origin}/convite/${code}`;
}

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

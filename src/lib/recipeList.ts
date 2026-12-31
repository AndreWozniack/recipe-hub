import { getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase, ref, remove, set } from "firebase/database";
import type { Recipe } from "@/types/recipe";

export const MAX_LIST = 50;

/** Só o que serve a quem abre o link; nada de pasta ou favorito de quem enviou. */
export function toSharedPayload(recipe: Recipe) {
  const { title, description, ingredients, instructions, steps, stepSections, categories } = recipe;
  const { prepTime, servings, difficulty, imageUrl, tags, cookMode } = recipe;
  // O Realtime Database recusa undefined, inclusive dentro dos ingredientes.
  return JSON.parse(
    JSON.stringify({
      title, description, ingredients, instructions, steps, stepSections, categories,
      prepTime, servings, difficulty, imageUrl, tags, cookMode: cookMode || null,
    }),
  );
}

/** Cria um link com uma cópia das receitas como estão agora. */
export async function createRecipeList(name: string, recipes: Recipe[]): Promise<string> {
  const user = getAuth(getApp()).currentUser;
  if (!user) throw new Error("Faça login para compartilhar.");
  const shareId = crypto.randomUUID().replace(/-/g, "");
  const title = name.trim() || "Lista de receitas";
  const cover = recipes.find((recipe) => recipe.imageUrl)?.imageUrl;
  // Mesmo nó das receitas avulsas: as regras do banco e a prévia do link já valem.
  await set(ref(getDatabase(getApp()), `sharedRecipes/${shareId}`), {
    authorId: user.uid,
    authorName: user.displayName || null,
    createdAt: new Date().toISOString(),
    allowSave: true,
    recipe: { title, description: recipes.map((r) => r.title).join(", "), ...(cover && { imageUrl: cover }) },
    recipes: recipes.map(toSharedPayload),
  });
  return shareId;
}

export async function deleteRecipeList(shareId: string): Promise<void> {
  await remove(ref(getDatabase(getApp()), `sharedRecipes/${shareId}`));
}

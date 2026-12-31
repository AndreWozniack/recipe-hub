import { addRecipeToBook, getBookRecipes } from "@/data/books";
import type { Recipe } from "@/types/recipe";

const key = (title: string) => title.trim().toLowerCase();

/** Copia para o livro, pulando títulos que já estão lá. */
export async function sendToBook(
  bookId: string,
  recipes: Recipe[],
  onProgress?: (done: number) => void,
): Promise<{ added: number; skipped: number }> {
  const existing = new Set((await getBookRecipes(bookId)).map((recipe) => key(recipe.title)));
  let added = 0;
  for (const [index, recipe] of recipes.entries()) {
    if (!existing.has(key(recipe.title))) {
      await addRecipeToBook(bookId, recipe);
      existing.add(key(recipe.title));
      added++;
    }
    onProgress?.(index + 1);
  }
  return { added, skipped: recipes.length - added };
}

export function sentMessage({ added, skipped }: { added: number; skipped: number }, book = "livro") {
  const plural = (n: number) => (n === 1 ? "receita" : "receitas");
  const already = skipped ? ` ${skipped} ${skipped === 1 ? "já estava" : "já estavam"} lá.` : "";
  return `${added} ${plural(added)} enviada${added === 1 ? "" : "s"} para ${book}.${already}`;
}

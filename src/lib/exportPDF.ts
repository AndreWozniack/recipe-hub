import { toPdfRecipe } from "@/lib/pdf/content";
import { PdfOptions } from "@/lib/pdf/options";
import { compressImage, isStoredImage, loadStoredImage } from "@/lib/recipeImages";
import { Recipe } from "@/types/recipe";

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Foto como JPEG embutível no PDF; undefined se o site de origem bloquear a cópia. */
async function loadPdfImage(url: string): Promise<string | undefined> {
  try {
    if (isStoredImage(url)) return await loadStoredImage(url);
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return undefined;
    return await toDataUrl(await compressImage(await response.blob()));
  } catch {
    return undefined;
  }
}

function fileName(title: string) {
  const clean = title.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
  return `${clean.slice(0, 80) || "receitas"}.pdf`;
}

/** Gera e baixa o PDF. Devolve quantas fotos não puderam ser incluídas. */
export async function exportRecipesToPDF(recipes: Recipe[], title: string, options: PdfOptions) {
  // A biblioteca de PDF é grande: só carrega quando alguém exporta.
  const { renderRecipeBook } = await import("@/lib/pdf/RecipeBookDocument");

  let missingPhotos = 0;
  const views = await Promise.all(
    recipes.map(async (recipe) => {
      const image = options.photo && recipe.imageUrl ? await loadPdfImage(recipe.imageUrl) : undefined;
      if (options.photo && recipe.imageUrl && !image) missingPhotos += 1;
      return toPdfRecipe(recipe, options, image);
    }),
  );

  const { blob } = await renderRecipeBook(views, title, options);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName(title);
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return { missingPhotos };
}

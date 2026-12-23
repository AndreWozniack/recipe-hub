// @vitest-environment node
import { describe, expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import { renderRecipeBook } from "@/lib/pdf/RecipeBookDocument";
import { toPdfRecipe } from "@/lib/pdf/content";
import { DEFAULT_PDF_OPTIONS } from "@/lib/pdf/options";
import { Recipe } from "@/types/recipe";

const recipe = (id: string, title: string, steps: number): Recipe => ({
  id,
  title,
  description: "Receita de família, para o café da tarde.",
  categories: ["sobremesa"],
  ingredients: Array.from({ length: 9 }, (_, i) => ({ id: String(i), name: `ingrediente ${i + 1}`, quantity: "2", unit: "xícaras" })),
  instructions: "",
  steps: Array.from({ length: steps }, (_, i) => `Passo ${i + 1}: misture com cuidado até ficar homogêneo e leve ao forno.`),
  prepTime: 45,
  servings: 6,
  difficulty: "medio",
  isFavorite: false,
  createdAt: new Date(),
});

describe("renderRecipeBook", () => {
  it("gera um PDF com capa, índice e o número da página de cada receita", async () => {
    const recipes = [recipe("a", "Bolo de fubá", 4), recipe("b", "Lombo com abacaxi", 40), recipe("c", "Pão caseiro", 3)].map((r) =>
      toPdfRecipe(r, DEFAULT_PDF_OPTIONS),
    );
    const { blob, pages } = await renderRecipeBook(recipes, "Meu livro de receitas", DEFAULT_PDF_OPTIONS);
    const buffer = Buffer.from(await blob.arrayBuffer());

    expect(buffer.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pages.a).toBe(3); // 1 capa, 2 índice
    expect(pages.b).toBe(4);
    expect(pages.c).toBeGreaterThan(5); // a segunda receita ocupa mais de uma página
    if (process.env.PDF_OUT) writeFileSync(process.env.PDF_OUT, buffer);
  }, 30000);
});

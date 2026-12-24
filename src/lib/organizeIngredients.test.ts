import { describe, expect, it, vi } from "vitest";
import { needsOrganizing, organizeIngredients } from "@/lib/organizeIngredients";
import type { Recipe } from "@/types/recipe";

const recipe = (id: string, ...ingredients: Array<[string, string?]>) =>
  ({ id, ingredients: ingredients.map(([name, item]) => ({ id: name, name, quantity: "1", unit: "", item })) }) as Recipe;

describe("organizeIngredients", () => {
  it("pergunta cada nome uma vez e só devolve as receitas que mudaram", async () => {
    const identify = vi.fn().mockResolvedValue(["alho", ""]);
    const recipes = [
      recipe("a", ["alho amassado"], ["Cebola", "cebola"]),
      recipe("b", ["alho amassado"]),
      recipe("c", ["???"]),
    ];

    const changes = await organizeIngredients(recipes, identify);

    expect(identify).toHaveBeenCalledWith(["alho amassado", "???"]);
    expect(changes.map((c) => c.id)).toEqual(["a", "b"]);
    expect(changes[0].ingredients.map((i) => i.item)).toEqual(["alho", "cebola"]);
  });

  it("não chama a IA quando está tudo organizado", async () => {
    const identify = vi.fn();
    await expect(organizeIngredients([recipe("a", ["Cebola", "cebola"])], identify)).resolves.toEqual([]);
    expect(identify).not.toHaveBeenCalled();
    expect(needsOrganizing([recipe("a", ["Cebola", "cebola"])])).toEqual([]);
  });
});

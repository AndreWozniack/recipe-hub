import { describe, expect, it } from "vitest";
import { fromBlocks, groupBySection, toBlocks } from "@/lib/sections";
import { normalizeRecipe } from "@/lib/recipeData";
import { normalizeAIResponse } from "@/lib/recipeAI";
import { toBookRecipePayload } from "@/lib/bookPermissions";
import type { Recipe } from "@/types/recipe";

const items = [
  { n: "a", s: "Ave" },
  { n: "b", s: "Ave" },
  { n: "c", s: "Farofa" },
  { n: "d", s: "Ave" },
];

describe("groupBySection", () => {
  it("agrupa itens seguidos e guarda o índice original", () => {
    const groups = groupBySection(items, (i) => i.s);
    expect(groups.map((g) => [g.section, g.items.map((x) => x.index)])).toEqual([
      ["Ave", [0, 1]],
      ["Farofa", [2]],
      ["Ave", [3]],
    ]);
  });
});

describe("blocos do formulário", () => {
  it("ida e volta mantém a divisão de cada item", () => {
    const blocks = toBlocks(items, (i) => i.s, () => ({ n: "", s: "" }));
    expect(fromBlocks(blocks, () => true).map((x) => x.section)).toEqual(["Ave", "Ave", "Farofa", "Ave"]);
  });

  it("sem itens, abre um bloco com um item vazio", () => {
    const blocks = toBlocks([] as { n: string }[], () => "", () => ({ n: "" }));
    expect(blocks).toHaveLength(1);
    expect(blocks[0].items).toEqual([{ n: "" }]);
  });

  it("descarta vazios e junta bloco sem nome ao anterior", () => {
    const flat = fromBlocks(
      [
        { key: "1", name: " Ave ", items: ["a", ""] },
        { key: "2", name: "", items: ["b"] },
      ],
      Boolean,
    );
    expect(flat).toEqual([
      { item: "a", section: "Ave" },
      { item: "b", section: "Ave" },
    ]);
  });
});

const recipe = {
  id: "1",
  title: "Chester",
  categories: [],
  ingredients: [],
  instructions: "",
  steps: ["Asse.", "  ", "Refogue."],
  stepSections: ["Forno", "Farofa", "Farofa"],
  isFavorite: false,
  createdAt: new Date(),
} as Recipe;

describe("divisões preservadas", () => {
  it("passo vazio removido não desloca as divisões", () => {
    expect(normalizeRecipe(recipe).stepSections).toEqual(["Forno", "Farofa"]);
  });

  it("copiar para um livro leva as divisões, sem campo vazio", () => {
    expect(toBookRecipePayload(recipe).stepSections).toEqual(recipe.stepSections);
    expect(toBookRecipePayload({ ...recipe, stepSections: undefined })).not.toHaveProperty("stepSections");
  });

  it("resposta da IA mantém seção e alinhamento", () => {
    const parsed = normalizeAIResponse({
      title: "x",
      categories: [],
      ingredients: [
        { id: "1", name: "queijo", quantity: "", unit: "", section: "Farofa" },
        { id: "2", name: "sal", quantity: "", unit: "" },
      ],
      steps: ["", "Refogue."],
      stepSections: ["Forno", "Farofa"],
    });
    expect(parsed.ingredients[0].section).toBe("Farofa");
    expect(parsed.ingredients[1]).not.toHaveProperty("section");
    expect(parsed.stepSections).toEqual(["Farofa"]);
  });
});

import { describe, expect, it } from "vitest";
import { matchesQuery, parseTags, sortRecipes, withinTime } from "@/lib/recipeSearch";
import type { Recipe } from "@/types/recipe";

const recipe = (over: object) =>
  ({
    title: "Receita",
    description: "",
    ingredients: [],
    tags: [],
    createdAt: new Date("2026-01-01"),
    ...over,
  }) as unknown as Recipe;

const frango = recipe({
  title: "Assado de domingo",
  ingredients: [{ name: "Frango" }, { name: "Batatas" }],
  tags: ["Natal", "sem glúten"],
});

describe("matchesQuery", () => {
  it.each(["frango batata", "frango, batata", "batata e frango", "assado", "natal", "gluten", ""])("acha por '%s'", (q) => {
    expect(matchesQuery(frango, q)).toBe(true);
  });

  it("exige todos os termos", () => {
    expect(matchesQuery(frango, "frango, arroz")).toBe(false);
  });
});

describe("withinTime", () => {
  it("filtra por tempo e deixa fora receita sem tempo", () => {
    expect(withinTime(recipe({ prepTime: 30 }), 30)).toBe(true);
    expect(withinTime(recipe({ prepTime: 45 }), 30)).toBe(false);
    expect(withinTime(recipe({}), 30)).toBe(false);
    expect(withinTime(recipe({}), null)).toBe(true);
  });
});

describe("sortRecipes", () => {
  const list = [
    recipe({ title: "B", createdAt: new Date("2026-03-01"), prepTime: 50 }),
    recipe({ title: "A", createdAt: new Date("2026-02-01"), cookedCount: 3 }),
    recipe({ title: "C", createdAt: new Date("2026-01-01"), prepTime: 10, cookedCount: 1 }),
  ];
  const titles = (order: Parameters<typeof sortRecipes>[1]) =>
    sortRecipes(list, order).map((r) => r.title);

  it("ordena sem alterar a lista original", () => {
    expect(titles("recent")).toEqual(["B", "A", "C"]);
    expect(titles("cooked")).toEqual(["A", "C", "B"]);
    expect(titles("fastest")).toEqual(["C", "B", "A"]);
    expect(titles("name")).toEqual(["A", "B", "C"]);
    expect(list[0]!.title).toBe("B");
  });
});

describe("parseTags", () => {
  it("separa por vírgula, sem vazios nem repetidas", () => {
    expect(parseTags("Natal, sem glúten,, natal ")).toEqual(["Natal", "sem glúten"]);
  });
});

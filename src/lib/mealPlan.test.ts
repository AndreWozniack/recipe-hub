import { describe, expect, it } from "vitest";
import { countRecipes, mealKey, splitByPantry, weekDays } from "@/lib/mealPlan";
import { buildShoppingListIngredients } from "@/lib/recipeData";

describe("weekDays", () => {
  it("vai de segunda a domingo da semana da data", () => {
    const days = weekDays(new Date(2026, 11, 23)); // quarta
    expect(days).toHaveLength(7);
    expect(days[0]).toBe("2026-12-21");
    expect(days[6]).toBe("2026-12-27");
    expect(weekDays(new Date(2026, 11, 27))[0]).toBe("2026-12-21"); // domingo
    expect(weekDays(new Date(2026, 11, 30), -1)[0]).toBe("2026-12-21");
  });
});

describe("countRecipes", () => {
  it("conta quantas vezes cada receita aparece nos dias pedidos", () => {
    const plan = {
      [mealKey("2026-12-21", "almoco")]: "r1",
      [mealKey("2026-12-22", "jantar")]: "r1",
      [mealKey("2026-12-22", "almoco")]: "r2",
      [mealKey("2027-01-10", "almoco")]: "r3",
    };
    expect(countRecipes(plan, weekDays(new Date(2026, 11, 23)))).toEqual({ r1: 2, r2: 1 });
  });
});

describe("splitByPantry", () => {
  it("separa o que já tem, ignorando acento e plural", () => {
    const items = [
      { id: "1", name: "Ovos", quantity: "2", unit: "un" },
      { id: "2", name: "Açúcar", quantity: "1", unit: "xícara" },
    ];
    const { needed, atHome } = splitByPantry(items, [{ id: "p", name: "ovo" }]);
    expect(needed.map((i) => i.name)).toEqual(["Açúcar"]);
    expect(atHome.map((i) => i.name)).toEqual(["Ovos"]);
  });
});

describe("lista de compras com repetição", () => {
  it("multiplica os ingredientes pelas vezes no plano", () => {
    const recipes = [
      { id: "r1", ingredients: [{ id: "i", name: "Arroz", quantity: "200", unit: "g" }] },
    ] as never;
    const [item] = buildShoppingListIngredients(recipes, [{ recipeId: "r1", recipeName: "x", times: 3 }]);
    expect(item?.quantity).toBe("600");
  });
});

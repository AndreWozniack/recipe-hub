import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { mealKey, weekDays } from "@/lib/mealPlan";

const [monday, tuesday] = weekDays(new Date());
const context = {
  recipes: [{ id: "r1", title: "Lasanha" }],
  loading: false,
  mealPlan: { [mealKey(monday!, "almoco")]: "r1", [mealKey(tuesday!, "jantar")]: "r1" },
  setMeal: vi.fn(async () => {}),
  setShoppingRecipes: vi.fn(async () => {}),
};

vi.mock("@/contexts/RecipeContext", () => ({ useRecipes: () => context }));
vi.mock("@/components/layout/Header", () => ({ Header: () => null }));

import MealPlanPage from "@/pages/MealPlanPage";

describe("plano da semana", () => {
  it("salva a escolha e gera a lista contando repetições", async () => {
    render(
      <MemoryRouter>
        <MealPlanPage />
      </MemoryRouter>,
    );

    const firstSelect = screen.getAllByRole("combobox")[0]!;
    fireEvent.change(firstSelect, { target: { value: "" } });
    expect(context.setMeal).toHaveBeenCalledWith(mealKey(monday!, "almoco"), null);

    fireEvent.click(screen.getByRole("button", { name: /gerar lista/i }));
    expect(context.setShoppingRecipes).toHaveBeenCalledWith([
      { recipeId: "r1", recipeName: "Lasanha", times: 2 },
    ]);
  });
});

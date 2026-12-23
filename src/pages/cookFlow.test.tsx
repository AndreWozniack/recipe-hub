import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

const recipe = {
  id: "r1",
  title: "Bolo",
  categories: [],
  ingredients: [{ id: "i1", name: "leite", quantity: "1/2", unit: "xícara" }],
  instructions: "",
  steps: ["Asse por 2 minutos."],
  cookMode: {
    summary: "ok",
    steps: [{ id: "s1", title: "Forno", instruction: "Asse por 2 minutos.", ingredients: [], tips: [] }],
  },
  servings: 4,
  isFavorite: false,
  createdAt: new Date(),
};

vi.mock("@/contexts/RecipeContext", () => ({
  useRecipes: () => ({ recipes: [recipe], loading: false, shoppingList: [], updateRecipe: vi.fn() }),
}));
vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/components/recipes/ShareRecipeDialog", () => ({ ShareRecipeDialog: () => null }));
vi.mock("@/components/books/AddToBookDialog", () => ({ AddToBookDialog: () => null }));
vi.mock("@/lib/recipeCookAI", () => ({ generateStructuredCookMode: vi.fn() }));

import CookRecipe from "@/pages/CookRecipe";
import RecipeDetail from "@/pages/RecipeDetail";

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/receita/:id" element={<RecipeDetail />} />
        <Route path="/receita/:id/fazer" element={<CookRecipe />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("porções e cronômetros", () => {
  afterEach(() => vi.useRealTimers());

  it("recalcula na receita e leva as porções para o preparo", () => {
    open("/receita/r1");
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByLabelText("Aumentar porções"));

    expect(screen.getByText("8 porções")).toBeTruthy();
    expect(screen.getByText("1", { selector: "strong" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /fazer receita/i }));
    expect(screen.getAllByText("8 porções").length).toBeGreaterThan(0);
  });

  it("inicia o cronômetro do passo e conta até zero", async () => {
    vi.useFakeTimers();
    open("/receita/r1/fazer");
    await act(async () => {});
    fireEvent.click(screen.getByRole("button", { name: /começar preparo/i }));
    fireEvent.click(screen.getByRole("button", { name: "Iniciar 2 minutos" }));

    expect(screen.getByText("2:00")).toBeTruthy();
    act(() => void vi.advanceTimersByTime(121_000));
    expect(screen.getByText("0:00")).toBeTruthy();
  });
});

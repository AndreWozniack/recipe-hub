import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BatchImport from "./BatchImport";

const addRecipe = vi.fn();
const parseRecipeFromUrl = vi.fn();
vi.mock("@/contexts/RecipeContext", () => ({ useRecipes: () => ({ addRecipe }) }));
vi.mock("@/auth/AuthContext", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/lib/recipeAI", () => ({
  parseRecipeFromUrl: (url: string) => parseRecipeFromUrl(url),
  parseRecipeWithAI: vi.fn(),
  parseRecipeFromPhoto: vi.fn(),
}));

const parsed = (title: string) => ({
  title,
  ingredients: [{ id: "1", name: "ovo", quantity: "1", unit: "" }],
  steps: ["Misture."],
  categories: [],
});

describe("BatchImport", () => {
  beforeEach(() => {
    localStorage.clear();
    addRecipe.mockReset().mockImplementation(async (recipe) => ({ ...recipe, id: recipe.title }));
    parseRecipeFromUrl.mockReset().mockImplementation(async (url: string) => {
      if (url.endsWith("2")) throw new Error("Não achei a receita");
      return parsed("Bolo");
    });
  });

  it("importa cada link, sem gerar modo de preparo, e mostra a que falhou", async () => {
    render(
      <MemoryRouter>
        <BatchImport />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText(/links/i), { target: { value: "https://a.com/1\nhttps://a.com/2" } });
    fireEvent.click(screen.getByRole("button", { name: /importar 2 receitas/i }));

    expect(await screen.findByText("Não achei a receita")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("1 de 2 salvas");
    expect(addRecipe).toHaveBeenCalledWith(expect.objectContaining({ title: "Bolo" }), { skipCookMode: true });
    expect(screen.getByRole("button", { name: /tentar as que faltam/i })).toBeTruthy();
  });
});

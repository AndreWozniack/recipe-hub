import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { RecipeForm } from "./RecipeForm";
import type { Recipe } from "@/types/recipe";

vi.mock("@/lib/recipeImages", () => ({ mirrorRemoteImage: vi.fn(), uploadRecipeImage: vi.fn() }));
vi.mock("./ImportRecipeDialog", () => ({ ImportRecipeDialog: () => null }));
vi.mock("@/lib/recipeAI", () => ({ convertTextToSteps: vi.fn() }));

const initial = {
  title: "Chester",
  categories: [],
  ingredients: [
    { id: "1", name: "chester", quantity: "1", unit: "", section: "Ave" },
    { id: "2", name: "queijo", quantity: "200", unit: "g", section: "Farofa" },
  ],
  instructions: "",
  steps: ["Asse.", "Refogue."],
  stepSections: ["Forno", "Farofa"],
  isFavorite: false,
} as Partial<Recipe> as Recipe;

async function submit(interact?: () => void) {
  const onSubmit = vi.fn();
  render(
    <MemoryRouter>
      <RecipeForm mode="edit" initialRecipe={initial} onSubmit={onSubmit} />
    </MemoryRouter>,
  );
  interact?.();
  fireEvent.click(screen.getByRole("button", { name: /salvar alterações/i }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalled());
  return onSubmit.mock.calls[0][0];
}

// O Switch do formulário mede o próprio tamanho; o jsdom não sabe.
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

describe("RecipeForm com divisões", () => {
  it("salva as divisões como estavam", async () => {
    const saved = await submit();
    expect(saved.ingredients.map((i: { section?: string }) => i.section)).toEqual(["Ave", "Farofa"]);
    expect(saved.stepSections).toEqual(["Forno", "Farofa"]);
  });

  it("remover todas as divisões mantém os itens e apaga os rótulos", async () => {
    const saved = await submit(() => {
      while (screen.queryAllByRole("button", { name: "Remover divisão" }).length) {
        fireEvent.click(screen.getAllByRole("button", { name: "Remover divisão" })[0]);
      }
    });
    expect(saved.steps).toEqual(["Asse.", "Refogue."]);
    expect(saved.stepSections).toEqual([]);
    expect(saved.ingredients).toHaveLength(2);
    expect(saved.ingredients.every((i: object) => !("section" in i))).toBe(true);
  });
});

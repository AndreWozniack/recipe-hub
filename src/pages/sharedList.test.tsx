import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import SharedRecipe from "@/pages/SharedRecipe";

const addRecipe = vi.fn(async (recipe) => recipe);
vi.mock("@/auth/AuthContext", () => ({
  useAuth: () => ({ user: { id: "bia" }, isAuthenticated: true, loading: false }),
}));
vi.mock("@/contexts/RecipeContext", () => ({
  useRecipes: () => ({ addRecipe, recipes: [{ id: "1", title: "Peru" }], loading: false }),
}));
vi.mock("@/data/repositories", () => ({
  getRepository: () => ({
    getSharedRecipe: async () => ({
      title: "Ceia",
      authorId: "ana",
      authorName: "Ana",
      recipes: [
        { title: "Peru", ingredients: [], instructions: "Asse." },
        { title: "Farofa", ingredients: [], instructions: "Refogue." },
      ],
    }),
  }),
}));

describe("lista recebida por link", () => {
  it("mostra as receitas e salva só as que a pessoa ainda não tem", async () => {
    render(
      <MemoryRouter initialEntries={["/compartilhar/abc"]}>
        <Routes>
          <Route path="/compartilhar/:shareId" element={<SharedRecipe />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Salvar todas (1)" }));
    await waitFor(() => expect(addRecipe).toHaveBeenCalledTimes(1));
    expect(addRecipe).toHaveBeenCalledWith(expect.objectContaining({ title: "Farofa" }), { skipCookMode: true });
    expect(screen.getByText("Ceia")).toBeTruthy();
  });
});

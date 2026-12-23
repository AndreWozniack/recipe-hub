import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  user: null as { id: string } | null,
  addRecipe: vi.fn(),
  recipes: [] as { id: string }[],
  allowSave: true,
}));

vi.mock("@/auth/AuthContext", () => ({
  useAuth: () => ({ user: state.user, isAuthenticated: !!state.user, loading: false }),
}));
vi.mock("@/contexts/RecipeContext", () => ({
  useRecipes: () => ({ addRecipe: state.addRecipe, recipes: state.recipes, loading: false }),
}));
vi.mock("@/data/repositories", () => ({
  getRepository: () => ({
    getSharedRecipe: async () => ({
      title: "Bolo",
      ingredients: [],
      instructions: "Asse.",
      categories: [],
      authorId: "ana",
      authorName: "Ana",
      sourceRecipeId: "r1",
      allowSave: state.allowSave,
    }),
  }),
}));

import SharedRecipe from "@/pages/SharedRecipe";
import { PENDING_SAVE_KEY } from "@/lib/recipeSharing";

function open(path = "/compartilhar/abc") {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/compartilhar/:shareId" element={<SharedRecipe />} />
        <Route path="/auth" element={<p>tela de login</p>} />
        <Route path="/receita/:id" element={<p>minha receita</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const firstButton = async (name: RegExp) => (await screen.findAllByRole("button", { name }))[0];

describe("receita recebida", () => {
  beforeEach(() => {
    state.user = null;
    state.recipes = [];
    state.allowSave = true;
    state.addRecipe.mockReset().mockResolvedValue({ id: "novo" });
    sessionStorage.clear();
  });

  it("sem login, guarda a intenção e leva ao login", async () => {
    open();
    fireEvent.click(await firstButton(/entrar para salvar/i));
    expect(sessionStorage.getItem(PENDING_SAVE_KEY)).toBe("abc");
    expect(screen.getByText("tela de login")).toBeTruthy();
    expect(state.addRecipe).not.toHaveBeenCalled();
  });

  it("de volta do login, salva sozinho uma única vez", async () => {
    state.user = { id: "bia" };
    sessionStorage.setItem(PENDING_SAVE_KEY, "abc");
    open("/compartilhar/abc?salvar=1");
    expect(await screen.findByText("minha receita")).toBeTruthy();
    expect(state.addRecipe).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(PENDING_SAVE_KEY)).toBeNull();
  });

  it("?salvar=1 sem intenção guardada não salva nada", async () => {
    state.user = { id: "bia" };
    open("/compartilhar/abc?salvar=1");
    await firstButton(/salvar nas minhas receitas/i);
    await waitFor(() => expect(state.addRecipe).not.toHaveBeenCalled());
  });

  it("link só para ver não oferece salvar", async () => {
    state.user = { id: "bia" };
    state.allowSave = false;
    sessionStorage.setItem(PENDING_SAVE_KEY, "abc");
    open("/compartilhar/abc?salvar=1");
    expect(await screen.findByText("Bolo")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /salvar/i })).toBeNull();
    expect(state.addRecipe).not.toHaveBeenCalled();
  });

  it("para quem é o autor, abre a própria receita em vez de duplicar", async () => {
    state.user = { id: "ana" };
    state.recipes = [{ id: "r1" }];
    open();
    fireEvent.click(await firstButton(/abrir minha receita/i));
    expect(screen.getByText("minha receita")).toBeTruthy();
    expect(state.addRecipe).not.toHaveBeenCalled();
  });
});

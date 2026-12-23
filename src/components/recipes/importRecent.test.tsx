import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ai = vi.hoisted(() => ({
  parseRecipeWithAI: vi.fn(),
  parseRecipeFromUrl: vi.fn(),
  parseRecipeFromPhoto: vi.fn(),
}));
vi.mock("@/lib/recipeAI", () => ai);
vi.mock("@/auth/AuthContext", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));

import { ImportRecipeDialog } from "@/components/recipes/ImportRecipeDialog";
import { addRecentImport } from "@/lib/recentImports";

// O jsdom daqui não expõe localStorage (o do Node tem precedência).
const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, value),
  clear: () => store.clear(),
});

describe("Importações recentes", () => {
  beforeEach(() => localStorage.clear());

  it("reabre o resultado sem chamar a IA", () => {
    addRecentImport("u1", { title: "Bolo de cenoura" } as never);
    const onImported = vi.fn();
    render(
      <MemoryRouter>
        <ImportRecipeDialog onRecipeImported={onImported} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: /importar com ia/i }));
    fireEvent.click(screen.getByRole("button", { name: "Bolo de cenoura" }));
    expect(onImported).toHaveBeenCalledWith({ title: "Bolo de cenoura" });
    expect(ai.parseRecipeFromUrl).not.toHaveBeenCalled();
  });

  it("só pede resultado novo quando a pessoa marca", async () => {
    ai.parseRecipeFromUrl.mockResolvedValue({ title: "Pão" });
    for (const mark of [false, true]) {
      const view = render(
        <MemoryRouter>
          <ImportRecipeDialog onRecipeImported={vi.fn()} />
        </MemoryRouter>,
      );
      fireEvent.click(screen.getByRole("button", { name: /importar com ia/i }));
      fireEvent.change(screen.getByLabelText("URL da receita"), { target: { value: "https://a.com/r" } });
      if (mark) fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(screen.getByRole("button", { name: /^importar com ia$/i }));
      await act(async () => {});
      expect(ai.parseRecipeFromUrl).toHaveBeenLastCalledWith("https://a.com/r", mark || undefined);
      view.unmount();
    }
  });
});

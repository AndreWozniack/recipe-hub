import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const shareRecipe = vi.hoisted(() => vi.fn(async (_id: string, mode: string) => `id${mode}`));

vi.mock("@/data/repositories", () => ({
  getRepository: () => ({ shareRecipe, unshareRecipe: vi.fn() }),
}));

import { ShareRecipeDialog } from "@/components/recipes/ShareRecipeDialog";
import { Recipe } from "@/types/recipe";

const link = () => (screen.getByLabelText("Link da receita") as HTMLInputElement).value;

describe("ShareRecipeDialog", () => {
  it("já abre com o link para salvar e troca para o só de leitura", async () => {
    render(
      <ShareRecipeDialog recipe={{ id: "r1", title: "Bolo" } as Recipe} open onOpenChange={vi.fn()} />,
    );
    await waitFor(() => expect(link()).toContain("/compartilhar/idsave"));

    fireEvent.click(screen.getByRole("button", { name: "Só para ver" }));
    await waitFor(() => expect(link()).toContain("/compartilhar/idview"));
    expect(shareRecipe).toHaveBeenLastCalledWith("r1", "view");
  });
});

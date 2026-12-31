import { describe, expect, it, vi } from "vitest";
import { sendToBook, sentMessage } from "./sendToBook";

const addRecipeToBook = vi.fn(async (_book: string, _recipe: unknown) => "id");
vi.mock("@/data/books", () => ({
  addRecipeToBook: (book: string, recipe: unknown) => addRecipeToBook(book, recipe),
  getBookRecipes: async () => [{ title: "Bolo " }],
}));

describe("sendToBook", () => {
  it("pula o que já está no livro e os repetidos da seleção", async () => {
    const result = await sendToBook("b1", [{ title: "bolo" }, { title: "Pão" }, { title: "pão" }] as never);
    expect(result).toEqual({ added: 1, skipped: 2 });
    expect(addRecipeToBook).toHaveBeenCalledTimes(1);
    expect(sentMessage(result, '"Família"')).toBe('1 receita enviada para "Família". 2 já estavam lá.');
  });
});

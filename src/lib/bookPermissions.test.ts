import { describe, expect, it } from "vitest";
import {
  bookRecipeToPersonalDraft,
  canEditRecipes,
  canManageBook,
  generateInviteCode,
  toBookRecipePayload,
} from "./bookPermissions";
import { BookRecipe } from "@/types/book";

describe("bookPermissions", () => {
  it("só dono e editor editam receitas", () => {
    expect(canEditRecipes("owner")).toBe(true);
    expect(canEditRecipes("editor")).toBe(true);
    expect(canEditRecipes("viewer")).toBe(false);
    expect(canEditRecipes(null)).toBe(false);
  });
  it("só o dono gerencia o livro", () => {
    expect(canManageBook("owner")).toBe(true);
    expect(canManageBook("editor")).toBe(false);
  });
  it("gera códigos longos e únicos", () => {
    const a = generateInviteCode();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(generateInviteCode()).not.toBe(a);
  });
  it("não leva dados de origem ao copiar para a biblioteca pessoal", () => {
    const recipe = {
      id: "x", createdAt: new Date(), userId: "u1", title: "Bolo", categories: [], ingredients: [],
      instructions: "a", isFavorite: true, folderId: "f1", addedBy: "u2", addedByName: "Ana",
    } as BookRecipe;
    const draft = bookRecipeToPersonalDraft(recipe) as Record<string, unknown>;
    expect(draft.isFavorite).toBe(false);
    expect(draft.folderId).toBeNull();
    for (const key of ["id", "createdAt", "userId", "addedBy", "addedByName"]) {
      expect(key in draft).toBe(false);
    }
    expect(toBookRecipePayload(recipe).title).toBe("Bolo");
  });
});

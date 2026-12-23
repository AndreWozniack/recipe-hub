import { describe, expect, it } from "vitest";
import { buildBackup } from "@/lib/backup";

const recipe = { title: "Bolo", categories: [], ingredients: [], instructions: "", notes: "menos açúcar" } as never;

describe("buildBackup", () => {
  it("inclui receitas com notas e identifica a versão", () => {
    const backup = JSON.parse(buildBackup({ recipes: [recipe], folders: [], mealPlan: {}, pantry: [] }));
    expect(backup.version).toBe(1);
    expect(backup.recipes[0].notes).toBe("menos açúcar");
    expect(backup.exportedAt).toBeTruthy();
  });
});

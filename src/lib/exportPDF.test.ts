import { describe, expect, it } from "vitest";
import { buildRecipesHtml } from "@/lib/exportPDF";
import { buildBackup } from "@/lib/backup";

const recipe = {
  title: '<img src=x onerror="alert(1)">',
  categories: ["sobremesa"],
  ingredients: [{ id: "1", name: "<script>", quantity: "1", unit: "" }],
  instructions: "</div><script>alert(2)</script>",
  difficulty: "facil",
  notes: "menos açúcar",
} as never;

describe("buildRecipesHtml", () => {
  it("escapa o conteúdo das receitas, que pode vir de sites e links de terceiros", () => {
    const html = buildRecipesHtml([recipe], "x");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;script&gt;");
  });

  it("traz todas as receitas com categoria e dificuldade em português", () => {
    const html = buildRecipesHtml([recipe, recipe], "Todas");
    expect(html.match(/<article>/g)).toHaveLength(2);
    expect(html).toContain("Sobremesa");
    expect(html).toContain("Fácil");
  });
});

describe("buildBackup", () => {
  it("inclui receitas com notas e identifica a versão", () => {
    const backup = JSON.parse(buildBackup({ recipes: [recipe], folders: [], mealPlan: {}, pantry: [] }));
    expect(backup.version).toBe(1);
    expect(backup.recipes[0].notes).toBe("menos açúcar");
    expect(backup.exportedAt).toBeTruthy();
  });
});

import { describe, expect, it } from "vitest";
import { pdfText, toPdfRecipe } from "@/lib/pdf/content";
import { DEFAULT_PDF_OPTIONS } from "@/lib/pdf/options";
import { Recipe } from "@/types/recipe";

const recipe: Recipe = {
  id: "r1",
  title: "Bolo de fubá 🌽",
  categories: ["sobremesa"],
  ingredients: [
    { id: "1", name: "leite", quantity: "⅓", unit: "xícara" },
    { id: "2", name: "sal", quantity: "", unit: "" },
  ],
  instructions: "Misture tudo.\n\nAsse por 40 min.",
  prepTime: 50,
  servings: 8,
  difficulty: "facil",
  notes: "menos açúcar",
  tags: ["café"],
  isFavorite: false,
  createdAt: new Date(),
};

describe("pdfText", () => {
  it("mantém acentos e pontuação, troca frações e tira o que a fonte não desenha", () => {
    expect(pdfText("Pão “caseiro” — 1½ e ⅔ 🎉")).toBe("Pão “caseiro” — 1½ e 2/3");
    expect(pdfText("1⅓ xícara")).toBe("1 1/3 xícara");
  });
});

describe("toPdfRecipe", () => {
  it("monta ingredientes, passos e a linha de informações", () => {
    const view = toPdfRecipe(recipe, DEFAULT_PDF_OPTIONS);
    expect(view.title).toBe("Bolo de fubá");
    expect(view.ingredients).toEqual(["1/3 xícara leite", "sal"]);
    expect(view.steps).toEqual(["Misture tudo.", "Asse por 40 min."]);
    expect(view.meta).toBe("50 min  •  8 porções  •  Fácil  •  Sobremesa");
  });

  it("só inclui notas e tags quando pedido, pois são pessoais", () => {
    expect(toPdfRecipe(recipe, DEFAULT_PDF_OPTIONS).notes).toBeUndefined();
    const view = toPdfRecipe(recipe, { ...DEFAULT_PDF_OPTIONS, notes: true });
    expect(view.notes).toBe("menos açúcar");
    expect(view.tags).toEqual(["café"]);
  });
});

describe("divisões no PDF", () => {
  it("mantém cada divisão alinhada mesmo descartando linhas vazias", () => {
    const view = toPdfRecipe(
      {
        ...recipe,
        ingredients: [
          { id: "0", name: "🌽", quantity: "", unit: "" },
          { id: "1", name: "queijo", quantity: "", unit: "", section: "Farofa 🌽" },
        ],
        steps: ["🎉", "Refogue."],
        stepSections: ["Forno", "Farofa"],
      },
      DEFAULT_PDF_OPTIONS,
    );
    expect(view.ingredients).toEqual(["queijo"]);
    expect(view.ingredientSections).toEqual(["Farofa"]);
    expect(view.steps).toEqual(["Refogue."]);
    expect(view.stepSections).toEqual(["Farofa"]);
  });
});

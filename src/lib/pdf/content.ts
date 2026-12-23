import { PdfOptions } from "@/lib/pdf/options";
import { CATEGORIES, DIFFICULTY_LABELS, Recipe } from "@/types/recipe";

export interface PdfRecipe {
  id: string;
  title: string;
  description?: string;
  meta: string;
  image?: string;
  ingredients: string[];
  steps: string[];
  notes?: string;
  tags: string[];
}

const FRACTIONS: Record<string, string> = {
  "⅓": "1/3", "⅔": "2/3", "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5",
  "⅙": "1/6", "⅚": "5/6", "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8",
};

/** As fontes padrão do PDF só desenham Latin-1 e a pontuação do Windows-1252. */
export function pdfText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/(\d?)([⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])/g, (_, whole, fraction) => (whole ? `${whole} ` : "") + FRACTIONS[fraction])
    .replace(/[^\n\x20-\x7E\u00A0-\u00FF‘’“”–—•…€]/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function toPdfRecipe(recipe: Recipe, options: PdfOptions, image?: string): PdfRecipe {
  const categories = (recipe.categories ?? []).map((id) => CATEGORIES.find((c) => c.id === id)?.label);
  const meta = [
    recipe.prepTime ? `${recipe.prepTime} min` : "",
    recipe.servings ? `${recipe.servings} porções` : "",
    recipe.difficulty ? DIFFICULTY_LABELS[recipe.difficulty] : "",
    ...categories,
  ];
  const steps = recipe.steps?.length ? recipe.steps : (recipe.instructions ?? "").split("\n");

  return {
    id: recipe.id,
    title: pdfText(recipe.title) || "Sem título",
    description: pdfText(recipe.description) || undefined,
    meta: pdfText(meta.filter(Boolean).join("  •  ")).replace(/ • /g, "  •  "),
    image: options.photo ? image : undefined,
    ingredients: (recipe.ingredients ?? [])
      .map((i) => pdfText([i.quantity, i.unit, i.name].filter(Boolean).join(" ")))
      .filter(Boolean),
    steps: steps.map(pdfText).filter(Boolean),
    notes: (options.notes && pdfText(recipe.notes)) || undefined,
    tags: options.notes ? (recipe.tags ?? []).map(pdfText).filter(Boolean) : [],
  };
}

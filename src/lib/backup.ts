import type { PantryItem } from "@/data/repositories/types";
import type { MealPlan } from "@/lib/mealPlan";
import type { Recipe, RecipeFolder } from "@/types/recipe";

interface BackupData {
  recipes: Recipe[];
  folders: RecipeFolder[];
  mealPlan: MealPlan;
  pantry: PantryItem[];
}

export function buildBackup(data: BackupData): string {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...data }, null, 2);
}

export function downloadBackup(data: BackupData) {
  const url = URL.createObjectURL(new Blob([buildBackup(data)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `receitas-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

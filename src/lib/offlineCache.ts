import type { ExtraShoppingItem, PantryItem, ShoppingListItem } from "@/data/repositories/types";
import type { MealPlan } from "@/lib/mealPlan";
import type { Recipe, RecipeFolder } from "@/types/recipe";

export interface OfflineData {
  recipes: Recipe[];
  folders: RecipeFolder[];
  shoppingList: ShoppingListItem[];
  extraItems: ExtraShoppingItem[];
  mealPlan?: MealPlan;
  pantry?: PantryItem[];
}

const PREFIX = "hub-offline:";

export function saveOfflineData(userId: string, data: OfflineData) {
  try {
    localStorage.setItem(PREFIX + userId, JSON.stringify(data));
  } catch {
    // armazenamento cheio: o app segue só online
  }
}

export function loadOfflineData(userId: string): OfflineData | null {
  try {
    const raw = localStorage.getItem(PREFIX + userId);
    if (!raw) return null;
    const data = JSON.parse(raw) as OfflineData;
    const revive = <T extends { createdAt: Date }>(item: T) => ({
      ...item,
      createdAt: new Date(item.createdAt),
    });
    return { ...data, recipes: data.recipes.map(revive), folders: data.folders.map(revive) };
  } catch {
    return null;
  }
}

/** Ao sair da conta, não deixa receitas guardadas no aparelho. */
export function clearOfflineData() {
  Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!)
    .filter((key) => key.startsWith(PREFIX))
    .forEach((key) => localStorage.removeItem(key));
}

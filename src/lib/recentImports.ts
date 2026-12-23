import type { AIRecipeResponse } from "@/lib/recipeAI";

/** Resultados de IA já pagos com a cota, guardados neste aparelho para não se perderem. */
export interface RecentImport {
  at: number;
  recipe: AIRecipeResponse;
}

const MAX = 10;
const key = (uid: string) => `recentImports:${uid}`;

export function listRecentImports(uid: string | undefined): RecentImport[] {
  if (!uid) return [];
  try {
    const value = JSON.parse(localStorage.getItem(key(uid)) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function addRecentImport(uid: string | undefined, recipe: AIRecipeResponse): void {
  if (!uid) return;
  const others = listRecentImports(uid).filter((item) => item.recipe.title !== recipe.title);
  try {
    localStorage.setItem(key(uid), JSON.stringify([{ at: Date.now(), recipe }, ...others].slice(0, MAX)));
  } catch {
    // Armazenamento cheio ou bloqueado: a importação segue normalmente.
  }
}

import { singularize } from "@/lib/shoppingAggregate";
import type { PantryItem } from "@/data/repositories/types";
import type { Ingredient } from "@/types/recipe";

export const MEAL_SLOTS = [
  { id: "almoco", label: "Almoço" },
  { id: "jantar", label: "Jantar" },
] as const;

export type MealSlot = (typeof MEAL_SLOTS)[number]["id"];

/** Chave `AAAA-MM-DD_refeicao` → id da receita */
export type MealPlan = Record<string, string>;

export const mealKey = (day: string, slot: MealSlot) => `${day}_${slot}`;

const isoDay = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

/** Segunda a domingo da semana de `date`; `offset` anda semanas. */
export function weekDays(date: Date, offset = 0): string[] {
  const sinceMonday = (date.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) =>
    isoDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() - sinceMonday + offset * 7 + i)),
  );
}

export function countRecipes(plan: MealPlan, days: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  days.forEach((day) =>
    MEAL_SLOTS.forEach((slot) => {
      const recipeId = plan[mealKey(day, slot.id)];
      if (recipeId) counts[recipeId] = (counts[recipeId] ?? 0) + 1;
    }),
  );
  return counts;
}

export function splitByPantry<T extends Ingredient>(items: T[], pantry: PantryItem[]) {
  const owned = new Set(pantry.map((item) => singularize(item.name)));
  const has = (item: Ingredient) =>
    owned.has(singularize(item.name)) || Boolean(item.item && owned.has(singularize(item.item)));
  return {
    needed: items.filter((item) => !has(item)),
    atHome: items.filter(has),
  };
}

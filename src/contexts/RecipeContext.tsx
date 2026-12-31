import React, { createContext, useContext } from "react";
import { Recipe, Ingredient, RecipeFolder } from "@/types/recipe";
import { useRepository } from "@/hooks/useRepository";
import { ExtraShoppingItem, ShoppingListItem } from "@/data/repositories";
import { useAuth } from "@/auth/AuthContext";
import type { PantryItem } from "@/data/repositories/types";
import type { MealPlan } from "@/lib/mealPlan";
import type { ShoppingRow } from "@/lib/shoppingAggregate";

interface RecipeContextType {
  recipes: Recipe[];
  folders: RecipeFolder[];
  loading: boolean;
  error: Error | null;
  addRecipe: (
    recipe: Omit<Recipe, "id" | "createdAt">,
    options?: { skipCookMode?: boolean },
  ) => Promise<Recipe>;
  updateRecipe: (
    id: string,
    recipe: Partial<Recipe>,
  ) => Promise<Recipe | null | undefined>;
  deleteRecipe: (id: string) => Promise<boolean>;
  toggleFavorite: (id: string) => Promise<Recipe | null | undefined>;
  createFolder: (name: string) => Promise<RecipeFolder>;
  updateFolder: (
    id: string,
    updates: Partial<RecipeFolder>,
  ) => Promise<RecipeFolder | null | undefined>;
  deleteFolder: (id: string) => Promise<boolean>;
  shoppingList: ShoppingListItem[];
  addToShoppingList: (recipeId: string, recipeName: string) => Promise<void>;
  removeFromShoppingList: (recipeId: string) => Promise<void>;
  clearShoppingList: () => Promise<void>;
  extraItems: ExtraShoppingItem[];
  addExtraItem: (text: string) => Promise<void>;
  removeExtraItem: (id: string) => Promise<void>;
  getShoppingListIngredients: () => ShoppingRow[];
  organizeSavedIngredients: () => Promise<number>;
  setShoppingRecipes: (entries: ShoppingListItem[]) => Promise<void>;
  mealPlan: MealPlan;
  setMeal: (key: string, recipeId: string | null) => Promise<void>;
  pantry: PantryItem[];
  addPantryItem: (name: string) => Promise<void>;
  removePantryItem: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const RecipeContext = createContext<RecipeContextType | undefined>(undefined);

export function RecipeProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const repository = useRepository({ enabled: isAuthenticated, userId: user?.id });

  return (
    <RecipeContext.Provider
      value={{
        ...repository,
        loading: authLoading || repository.loading,
      }}
    >
      {children}
    </RecipeContext.Provider>
  );
}

export function useRecipes() {
  const context = useContext(RecipeContext);
  if (!context) {
    throw new Error("useRecipes must be used within a RecipeProvider");
  }
  return context;
}

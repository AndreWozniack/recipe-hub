import { Recipe, Ingredient, RecipeFolder } from "@/types/recipe";
import type { MealPlan } from "@/lib/mealPlan";

// Base repository interface for CRUD operations
export interface IRecipeRepository {
  // Recipes
  getAll(): Promise<Recipe[]>;
  getById(id: string): Promise<Recipe | null>;
  create(recipe: Omit<Recipe, "id" | "createdAt">): Promise<Recipe>;
  update(id: string, updates: Partial<Recipe>): Promise<Recipe | null>;
  delete(id: string): Promise<boolean>;

  // Folders
  getFolders(): Promise<RecipeFolder[]>;
  createFolder(name: string): Promise<RecipeFolder>;
  updateFolder(id: string, updates: Partial<RecipeFolder>): Promise<RecipeFolder | null>;
  deleteFolder(id: string): Promise<boolean>;

  // Shopping List
  getShoppingList(): Promise<ShoppingListItem[]>;
  addToShoppingList(recipeId: string, recipeName: string): Promise<void>;
  removeFromShoppingList(recipeId: string): Promise<void>;
  clearShoppingList(): Promise<void>;

  // Itens avulsos da lista de compras (não vinculados a receitas)
  getExtraItems(): Promise<ExtraShoppingItem[]>;
  addExtraItem(text: string): Promise<ExtraShoppingItem>;
  removeExtraItem(id: string): Promise<void>;

  /** Define (substitui) quantas vezes cada receita entra na lista de compras */
  setShoppingRecipes(entries: ShoppingListItem[]): Promise<void>;

  // Plano da semana
  getMealPlan(): Promise<MealPlan>;
  setMeal(key: string, recipeId: string | null): Promise<void>;

  // Despensa: o que sempre se tem em casa
  getPantry(): Promise<PantryItem[]>;
  addPantryItem(name: string): Promise<PantryItem>;
  removePantryItem(id: string): Promise<void>;
}

export interface PantryItem {
  id: string;
  name: string;
}

export interface ExtraShoppingItem {
  id: string;
  text: string;
}

export interface ShoppingListItem {
  recipeId: string;
  recipeName: string;
  /** Vezes que a receita será feita; ausente = 1 */
  times?: number;
}

// Database provider types
export type DatabaseProvider = "localStorage" | "supabase" | "aws" | "firebase";

// Configuration for database connection
export interface DatabaseConfig {
  provider: DatabaseProvider;
  // Supabase config
  supabaseUrl?: string;
  supabaseKey?: string;
  // AWS config
  awsRegion?: string;
  awsAccessKeyId?: string;
  awsSecretAccessKey?: string;
  awsTableName?: string;
  // Firebase config
  firebaseConfig?: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    measurementId?: string;
    databaseURL?: string;
  };
}

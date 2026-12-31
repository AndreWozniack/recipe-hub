import { Recipe, RecipeFolder } from "@/types/recipe";
import { ExtraShoppingItem, IRecipeRepository, PantryItem, ShoppingListItem } from "./types";
import type { MealPlan } from "@/lib/mealPlan";
import type { ShareMode } from "@/lib/recipeSharing";
import {
  getDatabase,
  ref,
  get,
  set,
  remove,
  child,
  Database,
  update,
  push,
} from "firebase/database";
import { getAuth, Auth } from "firebase/auth";
import { FirebaseApp } from "firebase/app";
import { getOrCreateFirebaseApp } from "@/lib/firebase";

// Helper function to remove undefined values from objects
function cleanObject<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.entries(obj).reduce((acc, [key, value]) => {
    if (value !== undefined) {
      acc[key as keyof T] = value as T[keyof T];
    }
    return acc;
  }, {} as Partial<T>);
}

export class FirebaseRepository implements IRecipeRepository {
  private db: Database;
  private auth: Auth;
  private app: FirebaseApp;
  private userId: string | null = null;
  private authPromise: Promise<void>;

  constructor(firebaseConfig: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    measurementId?: string;
    databaseURL?: string;
  }) {
    this.app = getOrCreateFirebaseApp(firebaseConfig);
    this.db = getDatabase(this.app);
    this.auth = getAuth(this.app);

    // Create a promise that resolves when auth state is determined
    this.authPromise = new Promise((resolve) => {
      this.auth.onAuthStateChanged((user) => {
        this.userId = user?.uid || null;
        resolve();
      });
    });
  }

  private async ensureAuthenticated(): Promise<void> {
    await this.authPromise;
    if (!this.userId) {
      throw new Error("User must be authenticated to use Firebase Repository");
    }
  }

  private getUserRecipesRef() {
    if (!this.userId) {
      throw new Error("User must be authenticated");
    }
    return ref(this.db, `users/${this.userId}/recipes`);
  }

  private getUserShareRef(recipeId: string) {
    return ref(this.db, `users/${this.userId}/recipeShares/${recipeId}`);
  }

  private getUserShoppingListRef() {
    if (!this.userId) {
      throw new Error("User must be authenticated");
    }
    return ref(this.db, `users/${this.userId}/shoppingList`);
  }

  private getUserDataRef(path: "mealPlan" | "pantry") {
    if (!this.userId) {
      throw new Error("User must be authenticated");
    }
    return ref(this.db, `users/${this.userId}/${path}`);
  }

  private getUserExtraItemsRef() {
    if (!this.userId) {
      throw new Error("User must be authenticated");
    }
    return ref(this.db, `users/${this.userId}/shoppingExtras`);
  }

  private getUserFoldersRef() {
    if (!this.userId) {
      throw new Error("User must be authenticated");
    }
    return ref(this.db, `users/${this.userId}/folders`);
  }

  // Recipe methods
  async getAll(): Promise<Recipe[]> {
    await this.ensureAuthenticated();

    try {
      const recipesRef = this.getUserRecipesRef();
      const snapshot = await get(recipesRef);

      if (!snapshot.exists()) {
        return [];
      }

      const data = snapshot.val() as Record<string, Omit<Recipe, "id">>;
      return Object.entries(data).map(([id, recipe]) => ({
        ...recipe,
        id,
        createdAt: new Date(recipe.createdAt),
      })) as Recipe[];
    } catch (error) {
      const errorMessage = this.formatError(error, "carregar receitas");
      console.error("Erro ao carregar receitas:", error);
      throw new Error(errorMessage);
    }
  }

  async getById(id: string): Promise<Recipe | null> {
    await this.ensureAuthenticated();

    try {
      const recipeRef = child(this.getUserRecipesRef(), id);
      const snapshot = await get(recipeRef);

      if (!snapshot.exists()) {
        return null;
      }

      const data = snapshot.val();
      return {
        ...data,
        id,
        createdAt: new Date(data.createdAt),
      } as Recipe;
    } catch (error) {
      const errorMessage = this.formatError(error, "carregar receita");
      console.error("Erro ao carregar receita:", error);
      throw new Error(errorMessage);
    }
  }

  async create(recipe: Omit<Recipe, "id" | "createdAt">): Promise<Recipe> {
    await this.ensureAuthenticated();

    try {
      const recipesRef = this.getUserRecipesRef();
      const cleanedRecipe = cleanObject({
        ...recipe,
        createdAt: new Date().toISOString(),
      });

      // Generate a new key
      const recipeId = Date.now().toString();
      const newRecipeRef = child(recipesRef, recipeId);
      await set(newRecipeRef, cleanedRecipe);

      return {
        ...recipe,
        id: recipeId,
        createdAt: new Date(),
      } as Recipe;
    } catch (error) {
      const errorMessage = this.formatError(error, "criar receita");
      console.error("Erro ao criar receita:", error);
      throw new Error(errorMessage);
    }
  }

  async update(id: string, updates: Partial<Recipe>): Promise<Recipe | null> {
    await this.ensureAuthenticated();

    try {
      // Get the existing recipe first
      const existingRecipe = await this.getById(id);
      if (!existingRecipe) {
        return null;
      }

      // Remove id and createdAt from updates if present
      const { id: _, createdAt: __, ...safeUpdates } = updates;
      const cleanedUpdates = cleanObject(safeUpdates);

      // Merge with existing data to preserve all fields
      let createdAtStr: string;

      if (existingRecipe.createdAt instanceof Date) {
        // Validate the date is valid
        if (isNaN(existingRecipe.createdAt.getTime())) {
          createdAtStr = new Date().toISOString();
        } else {
          createdAtStr = existingRecipe.createdAt.toISOString();
        }
      } else if (typeof existingRecipe.createdAt === "string") {
        createdAtStr = existingRecipe.createdAt;
      } else {
        createdAtStr = new Date().toISOString();
      }

      const mergedData = {
        ...existingRecipe,
        ...cleanedUpdates,
        createdAt: createdAtStr,
      };

      const recipeRef = child(this.getUserRecipesRef(), id);
      await set(recipeRef, mergedData);

      return this.getById(id);
    } catch (error) {
      const errorMessage = this.formatError(error, "atualizar receita");
      console.error("Erro ao atualizar receita:", error);
      throw new Error(errorMessage);
    }
  }

  async delete(id: string): Promise<boolean> {
    await this.ensureAuthenticated();

    try {
      const recipeRef = child(this.getUserRecipesRef(), id);
      await remove(recipeRef);

      // Also remove from shopping list
      await this.removeFromShoppingList(id);

      return true;
    } catch (error) {
      const errorMessage = this.formatError(error, "deletar receita");
      console.error("Erro ao deletar receita:", error);
      throw new Error(errorMessage);
    }
  }

  async getFolders(): Promise<RecipeFolder[]> {
    await this.ensureAuthenticated();

    try {
      const foldersRef = this.getUserFoldersRef();
      const snapshot = await get(foldersRef);

      if (!snapshot.exists()) {
        return [];
      }

      const data = snapshot.val() as Record<string, Omit<RecipeFolder, "id">>;
      return Object.entries(data)
        .map(([id, folder]) => ({
          ...folder,
          id,
          createdAt: new Date(folder.createdAt),
        }))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    } catch (error) {
      const errorMessage = this.formatError(error, "carregar pastas");
      console.error("Erro ao carregar pastas:", error);
      throw new Error(errorMessage);
    }
  }

  async createFolder(name: string): Promise<RecipeFolder> {
    await this.ensureAuthenticated();

    try {
      const folderId = Date.now().toString();
      const folderRef = child(this.getUserFoldersRef(), folderId);
      const folder = {
        name: name.trim(),
        createdAt: new Date().toISOString(),
      };
      await set(folderRef, folder);

      return {
        id: folderId,
        name: folder.name,
        createdAt: new Date(folder.createdAt),
      };
    } catch (error) {
      const errorMessage = this.formatError(error, "criar pasta");
      console.error("Erro ao criar pasta:", error);
      throw new Error(errorMessage);
    }
  }

  async updateFolder(
    id: string,
    updates: Partial<RecipeFolder>,
  ): Promise<RecipeFolder | null> {
    await this.ensureAuthenticated();

    try {
      const folderRef = child(this.getUserFoldersRef(), id);
      const snapshot = await get(folderRef);

      if (!snapshot.exists()) {
        return null;
      }

      const existing = snapshot.val() as { name: string; createdAt: string };
      const merged = cleanObject({
        ...existing,
        name: updates.name ?? existing.name,
        createdAt: existing.createdAt,
      }) as { name: string; createdAt: string };

      await set(folderRef, merged);

      return {
        name: merged.name,
        id,
        createdAt: new Date(String(merged.createdAt)),
      };
    } catch (error) {
      const errorMessage = this.formatError(error, "atualizar pasta");
      console.error("Erro ao atualizar pasta:", error);
      throw new Error(errorMessage);
    }
  }

  async deleteFolder(id: string): Promise<boolean> {
    await this.ensureAuthenticated();

    try {
      const folderRef = child(this.getUserFoldersRef(), id);
      await remove(folderRef);

      const recipes = await this.getAll();
      await Promise.all(
        recipes
          .filter((recipe) => recipe.folderId === id)
          .map((recipe) => this.update(recipe.id, { folderId: null })),
      );

      return true;
    } catch (error) {
      const errorMessage = this.formatError(error, "excluir pasta");
      console.error("Erro ao excluir pasta:", error);
      throw new Error(errorMessage);
    }
  }

  // Shopping list methods
  async getShoppingList(): Promise<ShoppingListItem[]> {
    await this.ensureAuthenticated();

    try {
      const shoppingListRef = this.getUserShoppingListRef();
      const snapshot = await get(shoppingListRef);

      if (!snapshot.exists()) {
        return [];
      }

      const data = snapshot.val();
      return Object.values(data) as ShoppingListItem[];
    } catch (error) {
      const errorMessage = this.formatError(error, "carregar lista de compras");
      console.error("Erro ao carregar lista de compras:", error);
      throw new Error(errorMessage);
    }
  }

  async addToShoppingList(recipeId: string, recipeName: string): Promise<void> {
    await this.ensureAuthenticated();

    try {
      const shoppingListRef = this.getUserShoppingListRef();
      const snapshot = await get(shoppingListRef);

      // Check if already exists
      let exists = false;
      if (snapshot.exists()) {
        const data = snapshot.val() as Record<string, ShoppingListItem>;
        exists = Object.values(data).some((item) => item.recipeId === recipeId);
      }

      if (!exists) {
        const newItemRef = child(shoppingListRef, Date.now().toString());
        await set(newItemRef, { recipeId, recipeName });
      }
    } catch (error) {
      const errorMessage = this.formatError(
        error,
        "adicionar à lista de compras",
      );
      console.error("Erro ao adicionar à lista de compras:", error);
      throw new Error(errorMessage);
    }
  }

  async removeFromShoppingList(recipeId: string): Promise<void> {
    await this.ensureAuthenticated();

    try {
      const shoppingListRef = this.getUserShoppingListRef();
      const snapshot = await get(shoppingListRef);

      if (snapshot.exists()) {
        const data = snapshot.val() as Record<string, ShoppingListItem>;
        await Promise.all(
          Object.entries(data)
            .filter(([, item]) => item.recipeId === recipeId)
            .map(([key]) => remove(child(shoppingListRef, key))),
        );
      }
    } catch (error) {
      const errorMessage = this.formatError(
        error,
        "remover da lista de compras",
      );
      console.error("Erro ao remover da lista de compras:", error);
      throw new Error(errorMessage);
    }
  }

  async clearShoppingList(): Promise<void> {
    await this.ensureAuthenticated();

    try {
      await Promise.all([
        remove(this.getUserShoppingListRef()),
        remove(this.getUserExtraItemsRef()),
      ]);
    } catch (error) {
      const errorMessage = this.formatError(error, "limpar lista de compras");
      console.error("Erro ao limpar lista de compras:", error);
      throw new Error(errorMessage);
    }
  }

  async setShoppingRecipes(entries: ShoppingListItem[]): Promise<void> {
    await this.ensureAuthenticated();
    try {
      const listRef = this.getUserShoppingListRef();
      const snapshot = await get(listRef);
      const current = (snapshot.val() ?? {}) as Record<string, ShoppingListItem>;
      await Promise.all(
        entries.map((entry, index) => {
          const key =
            Object.keys(current).find((k) => current[k]!.recipeId === entry.recipeId) ??
            `${Date.now()}-${index}`;
          return set(child(listRef, key), entry);
        }),
      );
    } catch (error) {
      throw new Error(this.formatError(error, "gerar lista de compras"));
    }
  }

  async getMealPlan(): Promise<MealPlan> {
    await this.ensureAuthenticated();
    try {
      const snapshot = await get(this.getUserDataRef("mealPlan"));
      return (snapshot.val() ?? {}) as MealPlan;
    } catch (error) {
      throw new Error(this.formatError(error, "carregar o plano da semana"));
    }
  }

  async setMeal(key: string, recipeId: string | null): Promise<void> {
    await this.ensureAuthenticated();
    try {
      const mealRef = child(this.getUserDataRef("mealPlan"), key);
      await (recipeId ? set(mealRef, recipeId) : remove(mealRef));
    } catch (error) {
      throw new Error(this.formatError(error, "salvar o plano da semana"));
    }
  }

  async getPantry(): Promise<PantryItem[]> {
    await this.ensureAuthenticated();
    try {
      const snapshot = await get(this.getUserDataRef("pantry"));
      return Object.entries((snapshot.val() ?? {}) as Record<string, { name: string }>).map(
        ([id, value]) => ({ id, name: value.name }),
      );
    } catch (error) {
      throw new Error(this.formatError(error, "carregar a despensa"));
    }
  }

  async addPantryItem(name: string): Promise<PantryItem> {
    await this.ensureAuthenticated();
    try {
      const itemRef = push(this.getUserDataRef("pantry"));
      await set(itemRef, { name });
      return { id: itemRef.key!, name };
    } catch (error) {
      throw new Error(this.formatError(error, "salvar na despensa"));
    }
  }

  async removePantryItem(id: string): Promise<void> {
    await this.ensureAuthenticated();
    try {
      await remove(child(this.getUserDataRef("pantry"), id));
    } catch (error) {
      throw new Error(this.formatError(error, "remover da despensa"));
    }
  }

  async getExtraItems(): Promise<ExtraShoppingItem[]> {
    await this.ensureAuthenticated();
    try {
      const snapshot = await get(this.getUserExtraItemsRef());
      if (!snapshot.exists()) return [];
      return Object.entries(snapshot.val() as Record<string, { text: string }>).map(
        ([id, value]) => ({ id, text: value.text }),
      );
    } catch (error) {
      throw new Error(this.formatError(error, "carregar itens avulsos"));
    }
  }

  async addExtraItem(text: string): Promise<ExtraShoppingItem> {
    await this.ensureAuthenticated();
    try {
      const id = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
      await set(child(this.getUserExtraItemsRef(), id), { text });
      return { id, text };
    } catch (error) {
      throw new Error(this.formatError(error, "adicionar item"));
    }
  }

  async removeExtraItem(id: string): Promise<void> {
    await this.ensureAuthenticated();
    try {
      await remove(child(this.getUserExtraItemsRef(), id));
    } catch (error) {
      throw new Error(this.formatError(error, "remover item"));
    }
  }

  // Shared Recipes methods
  async shareRecipe(recipeId: string, mode: ShareMode): Promise<string> {
    await this.ensureAuthenticated();

    try {
      const recipe = await this.getById(recipeId);
      if (!recipe) {
        throw new Error("Receita não encontrada");
      }

      // Um link por receita e tipo: compartilhar de novo atualiza o mesmo.
      const mappingRef = child(this.getUserShareRef(recipeId), mode);
      const existing = await get(mappingRef);
      const shareId: string = existing.val() ?? this.generateShareId();
      const sharedRecipesRef = ref(this.db, `sharedRecipes/${shareId}`);

      const cleanedRecipe = cleanObject({
        title: recipe.title,
        description: recipe.description,
        ingredients: recipe.ingredients,
        instructions: recipe.instructions,
        steps: recipe.steps,
        stepSections: recipe.stepSections,
        categories: recipe.categories,
        prepTime: recipe.prepTime,
        servings: recipe.servings,
        difficulty: recipe.difficulty,
        imageUrl: recipe.imageUrl,
        tags: recipe.tags,
        cookMode: recipe.cookMode || null,
      });

      await set(sharedRecipesRef, {
        recipeId,
        authorId: this.userId,
        authorName: this.auth.currentUser?.displayName || null,
        recipe: cleanedRecipe,
        allowSave: mode === "save",
        createdAt: new Date().toISOString(),
        sharedAt: new Date().toISOString(),
      });

      await set(mappingRef, shareId);

      return shareId;
    } catch (error) {
      const errorMessage = this.formatError(error, "compartilhar receita");
      console.error("Erro ao compartilhar receita:", error);
      throw new Error(errorMessage);
    }
  }

  /** Desativa os links da receita: quem o abrir não vê mais nada. */
  async unshareRecipe(recipeId: string): Promise<void> {
    await this.ensureAuthenticated();

    try {
      const mappingRef = this.getUserShareRef(recipeId);
      const shares: Partial<Record<ShareMode, string>> = (await get(mappingRef)).val() ?? {};
      for (const shareId of Object.values(shares)) {
        await remove(ref(this.db, `sharedRecipes/${shareId}`));
      }
      await remove(mappingRef);
    } catch (error) {
      throw new Error(this.formatError(error, "desativar link"));
    }
  }

  async getSharedRecipe(
    shareId: string,
  ): Promise<
    (Recipe & {
      authorId: string;
      authorName?: string | null;
      sourceRecipeId?: string;
      allowSave: boolean;
      recipes?: Recipe[];
    }) | null
  > {
    try {
      const sharedRecipeRef = ref(this.db, `sharedRecipes/${shareId}`);
      const snapshot = await get(sharedRecipeRef);

      if (!snapshot.exists()) {
        return null;
      }

      const data = snapshot.val();
      return {
        ...data.recipe,
        ...(data.recipes && { recipes: Object.values(data.recipes) }),
        id: shareId,
        userId: data.authorId,
        authorId: data.authorId,
        authorName: data.authorName || null,
        sourceRecipeId: data.recipeId,
        allowSave: data.allowSave !== false,
        createdAt: new Date(data.createdAt),
      } as Recipe & {
        authorId: string;
        authorName?: string | null;
        sourceRecipeId?: string;
        allowSave: boolean;
      };
    } catch (error) {
      const errorMessage = this.formatError(
        error,
        "obter receita compartilhada",
      );
      console.error("Erro ao obter receita compartilhada:", error);
      throw new Error(errorMessage);
    }
  }

  async importSharedRecipe(shareId: string): Promise<Recipe> {
    await this.ensureAuthenticated();

    try {
      const sharedRecipe = await this.getSharedRecipe(shareId);
      if (!sharedRecipe) {
        throw new Error("Receita compartilhada não encontrada");
      }

      // Remove user-specific properties
      const { userId, ...recipeData } = sharedRecipe;

      // Create new recipe for current user
      return this.create({
        ...recipeData,
        isFavorite: false,
      });
    } catch (error) {
      const errorMessage = this.formatError(
        error,
        "importar receita compartilhada",
      );
      console.error("Erro ao importar receita compartilhada:", error);
      throw new Error(errorMessage);
    }
  }

  private generateShareId(): string {
    return crypto.randomUUID().replace(/-/g, "");
  }

  // Error handling helper
  private formatError(error: unknown, context: string): string {
    if (error instanceof Error) {
      // Handle specific Firebase errors
      if (error.message.includes("PERMISSION_DENIED")) {
        return `Sem permissão para ${context}. Faça login novamente.`;
      }
      if (
        error.message.includes("network") ||
        error.message.includes("NETWORK_ERROR")
      ) {
        return "Sem conexão de internet. Verifique sua rede.";
      }
      if (error.message.includes("Unsupported field value")) {
        return `Erro ao ${context}: Campo inválido. Tente novamente.`;
      }
      return `Erro ao ${context}: ${error.message}`;
    }
    return `Erro desconhecido ao ${context}.`;
  }
}

import { Recipe } from "@/types/recipe";

export type BookRole = "owner" | "editor" | "viewer";
export type InviteRole = Exclude<BookRole, "owner">;

export interface BookInfo {
  id: string;
  name: string;
  ownerId: string;
  createdAt: string;
}

export interface BookSummary extends BookInfo {
  role: BookRole;
}

export interface BookMember {
  id: string;
  role: BookRole;
  name?: string | null;
  email?: string | null;
  joinedAt: string;
}

export interface BookRecipe extends Recipe {
  addedBy: string;
  addedByName?: string | null;
}

export interface BookShoppingItem {
  id: string;
  text: string;
  done: boolean;
  uid: string;
  name: string;
}

export interface BookComment {
  id: string;
  text: string;
  uid: string;
  name: string;
  createdAt: number;
}

export interface BookRecipeRevision {
  id: string;
  data: Omit<Recipe, "id" | "createdAt">;
  uid: string;
  name: string;
  savedAt: number;
}

export interface PendingInvite {
  /** Código do convite */
  id: string;
  role: InviteRole;
  expiresAt: number;
}

export interface BookInvite {
  code: string;
  bookId: string;
  bookName: string;
  role: InviteRole;
  expiresAt: number;
}

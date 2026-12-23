// Lista de compras, comentários, histórico e convites de um livro compartilhado.
import { getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { get, getDatabase, onValue, push, ref, remove, set } from "firebase/database";
import type { BookComment, BookRecipeRevision, BookShoppingItem, PendingInvite } from "@/types/book";

const db = () => getDatabase(getApp());
const at = (bookId: string, path: string) => ref(db(), `books/${bookId}/${path}`);

function me() {
  const user = getAuth(getApp()).currentUser;
  if (!user) throw new Error("Faça login para usar os livros compartilhados.");
  return { uid: user.uid, name: user.displayName || user.email || "Membro" };
}

const entries = <T>(value: unknown) =>
  Object.entries((value ?? {}) as Record<string, T>).map(([id, item]) => ({ id, ...item }));

// ---------- lista de compras do livro ----------

/** Atualiza ao vivo: duas pessoas no mercado veem a mesma lista. */
export function watchShopping(
  bookId: string,
  onItems: (items: BookShoppingItem[]) => void,
  onError: (error: Error) => void,
) {
  return onValue(
    at(bookId, "shopping"),
    (snapshot) => onItems(entries<Omit<BookShoppingItem, "id">>(snapshot.val())),
    onError,
  );
}

export async function addShoppingItems(bookId: string, texts: string[]) {
  const { uid, name } = me();
  await Promise.all(
    texts
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text) => set(push(at(bookId, "shopping")), { text, done: false, uid, name })),
  );
}

export const setShoppingDone = (bookId: string, id: string, done: boolean) =>
  set(at(bookId, `shopping/${id}/done`), done);

export const removeShoppingItem = (bookId: string, id: string) => remove(at(bookId, `shopping/${id}`));

// ---------- comentários ----------

export async function getComments(bookId: string, recipeId: string): Promise<BookComment[]> {
  const snapshot = await get(at(bookId, `comments/${recipeId}`));
  return entries<Omit<BookComment, "id">>(snapshot.val()).sort((a, b) => a.createdAt - b.createdAt);
}

export async function addComment(bookId: string, recipeId: string, text: string) {
  const { uid, name } = me();
  await set(push(at(bookId, `comments/${recipeId}`)), { text: text.trim(), uid, name, createdAt: Date.now() });
}

export const removeComment = (bookId: string, recipeId: string, id: string) =>
  remove(at(bookId, `comments/${recipeId}/${id}`));

// ---------- histórico ----------

/** Guarda como a receita estava antes de uma edição, para poder desfazer. */
export async function saveRevision(bookId: string, recipeId: string, data: Record<string, unknown>) {
  const { uid, name } = me();
  await // O Realtime Database recusa undefined, inclusive dentro de ingredientes.
  const plain = JSON.parse(JSON.stringify(data));
  await set(push(at(bookId, `history/${recipeId}`)), { data: plain, uid, name, savedAt: Date.now() });
}

export async function getRevisions(bookId: string, recipeId: string): Promise<BookRecipeRevision[]> {
  const snapshot = await get(at(bookId, `history/${recipeId}`));
  return entries<Omit<BookRecipeRevision, "id">>(snapshot.val()).sort((a, b) => b.savedAt - a.savedAt);
}

// ---------- convites em aberto ----------

export async function getPendingInvites(bookId: string): Promise<PendingInvite[]> {
  const snapshot = await get(at(bookId, "invites"));
  return entries<Omit<PendingInvite, "id">>(snapshot.val()).filter((invite) => invite.expiresAt > Date.now());
}

export async function cancelInvite(bookId: string, code: string) {
  await remove(ref(db(), `invites/${code}`));
  await remove(at(bookId, `invites/${code}`));
}

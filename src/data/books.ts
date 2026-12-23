import { getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { child, get, getDatabase, push, ref, remove, set, update } from "firebase/database";
import { Recipe } from "@/types/recipe";
import {
  BookInfo,
  BookInvite,
  BookMember,
  BookRecipe,
  BookRole,
  BookSummary,
  InviteRole,
} from "@/types/book";
import { normalizeRecipe } from "@/lib/recipeData";
import { saveRevision } from "@/data/bookExtras";
import {
  INVITE_TTL_MS,
  generateInviteCode,
  toBookRecipePayload,
} from "@/lib/bookPermissions";

type RecipeInput = Omit<Recipe, "id" | "createdAt">;

const db = () => getDatabase(getApp());

function currentUser() {
  const user = getAuth(getApp()).currentUser;
  if (!user) throw new Error("Faça login para usar os livros compartilhados.");
  return user;
}

function clean<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}

const bookRef = (bookId: string, path = "") => ref(db(), `books/${bookId}${path ? `/${path}` : ""}`);

function friendlyError(error: unknown, action: string): Error {
  const code = (error as { code?: string })?.code;
  if (code === "PERMISSION_DENIED" || (error instanceof Error && /permission_denied/i.test(error.message))) {
    return new Error(`Sem permissão para ${action}.`);
  }
  return new Error(error instanceof Error ? error.message : `Erro ao ${action}.`);
}

// ---------- livros ----------

export async function createBook(name: string): Promise<BookSummary> {
  const user = currentUser();
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Dê um nome ao livro.");

  try {
    const id = push(ref(db(), "books")).key!;
    const info = { name: trimmed, ownerId: user.uid, createdAt: new Date().toISOString() };
    // Escritas em sequência: cada passo é validado pelas regras com o estado anterior.
    await set(bookRef(id, "info"), info);
    await set(bookRef(id, `members/${user.uid}`), {
      role: "owner",
      name: user.displayName || null,
      email: user.email || null,
      joinedAt: new Date().toISOString(),
    });
    await set(ref(db(), `userBooks/${user.uid}/${id}`), true);
    return { id, ...info, role: "owner" };
  } catch (error) {
    throw friendlyError(error, "criar o livro");
  }
}

export async function listMyBooks(): Promise<BookSummary[]> {
  const user = currentUser();
  const snapshot = await get(ref(db(), `userBooks/${user.uid}`));
  if (!snapshot.exists()) return [];

  const ids = Object.keys(snapshot.val() as Record<string, unknown>);
  const results = await Promise.all(
    ids.map(async (id): Promise<BookSummary | null> => {
      try {
        const [info, role] = await Promise.all([
          get(bookRef(id, "info")),
          get(bookRef(id, `members/${user.uid}/role`)),
        ]);
        if (!info.exists() || !role.exists()) throw new Error("removed");
        return { id, ...(info.val() as Omit<BookInfo, "id">), role: role.val() as BookRole };
      } catch {
        // Livro apagado ou acesso removido: limpa o índice local.
        void remove(ref(db(), `userBooks/${user.uid}/${id}`)).catch(() => undefined);
        return null;
      }
    }),
  );
  return results
    .filter((b): b is BookSummary => b !== null)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export async function getBook(bookId: string): Promise<BookSummary | null> {
  const user = currentUser();
  try {
    const [info, role] = await Promise.all([
      get(bookRef(bookId, "info")),
      get(bookRef(bookId, `members/${user.uid}/role`)),
    ]);
    if (!info.exists() || !role.exists()) return null;
    return { id: bookId, ...(info.val() as Omit<BookInfo, "id">), role: role.val() as BookRole };
  } catch {
    return null;
  }
}

export async function renameBook(bookId: string, name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Dê um nome ao livro.");
  try {
    await set(bookRef(bookId, "info/name"), trimmed);
  } catch (error) {
    throw friendlyError(error, "renomear o livro");
  }
}

export async function deleteBook(bookId: string): Promise<void> {
  const user = currentUser();
  try {
    await remove(bookRef(bookId));
    await remove(ref(db(), `userBooks/${user.uid}/${bookId}`));
  } catch (error) {
    throw friendlyError(error, "excluir o livro");
  }
}

// ---------- membros ----------

export async function getMembers(bookId: string): Promise<BookMember[]> {
  const snapshot = await get(bookRef(bookId, "members"));
  if (!snapshot.exists()) return [];
  const order: Record<BookRole, number> = { owner: 0, editor: 1, viewer: 2 };
  return Object.entries(snapshot.val() as Record<string, Omit<BookMember, "id">>)
    .map(([id, m]) => ({ id, ...m }))
    .sort((a, b) => order[a.role] - order[b.role] || (a.name ?? "").localeCompare(b.name ?? ""));
}

export async function setMemberRole(bookId: string, memberId: string, role: InviteRole): Promise<void> {
  try {
    await set(bookRef(bookId, `members/${memberId}/role`), role);
  } catch (error) {
    throw friendlyError(error, "alterar o papel");
  }
}

export async function removeMember(bookId: string, memberId: string): Promise<void> {
  try {
    await remove(bookRef(bookId, `members/${memberId}`));
  } catch (error) {
    throw friendlyError(error, "remover o membro");
  }
}

export async function leaveBook(bookId: string): Promise<void> {
  const user = currentUser();
  try {
    await remove(bookRef(bookId, `members/${user.uid}`));
    await remove(ref(db(), `userBooks/${user.uid}/${bookId}`));
  } catch (error) {
    throw friendlyError(error, "sair do livro");
  }
}

// ---------- convites ----------

export async function createInvite(bookId: string, bookName: string, role: InviteRole): Promise<BookInvite> {
  const user = currentUser();
  const invite: BookInvite = {
    code: generateInviteCode(),
    bookId,
    bookName,
    role,
    expiresAt: Date.now() + INVITE_TTL_MS,
  };
  try {
    const { code, ...data } = invite;
    await set(ref(db(), `invites/${code}`), { ...data, createdBy: user.uid });
    // Índice para o dono listar e cancelar; sem ele o convite ainda funciona.
    await set(bookRef(bookId, `invites/${code}`), { role, expiresAt: invite.expiresAt }).catch(() => undefined);
    return invite;
  } catch (error) {
    throw friendlyError(error, "criar o convite");
  }
}

export async function getInvite(code: string): Promise<BookInvite | null> {
  const snapshot = await get(ref(db(), `invites/${code}`));
  if (!snapshot.exists()) return null;
  const data = snapshot.val() as Omit<BookInvite, "code">;
  if (data.expiresAt < Date.now()) return null;
  return { code, ...data };
}

export async function joinBook(code: string): Promise<string> {
  const user = currentUser();
  const invite = await getInvite(code);
  if (!invite) throw new Error("Convite inválido ou expirado.");

  const existing = await get(ref(db(), `userBooks/${user.uid}/${invite.bookId}`));
  if (existing.exists()) return invite.bookId;

  try {
    await set(bookRef(invite.bookId, `members/${user.uid}`), {
      role: invite.role,
      name: user.displayName || null,
      email: user.email || null,
      joinedAt: new Date().toISOString(),
      inviteCode: code,
    });
    await set(ref(db(), `userBooks/${user.uid}/${invite.bookId}`), true);
    return invite.bookId;
  } catch (error) {
    throw friendlyError(error, "entrar no livro");
  }
}

// ---------- receitas do livro ----------

function toBookRecipe(id: string, data: Record<string, unknown>): BookRecipe {
  const recipe = normalizeRecipe({
    ...(data as unknown as Recipe),
    id,
    createdAt: new Date(String(data.createdAt ?? Date.now())),
  });
  return {
    ...recipe,
    addedBy: String(data.addedBy ?? ""),
    addedByName: (data.addedByName as string | null) ?? null,
  };
}

export async function getBookRecipes(bookId: string): Promise<BookRecipe[]> {
  const snapshot = await get(bookRef(bookId, "recipes"));
  if (!snapshot.exists()) return [];
  return Object.entries(snapshot.val() as Record<string, Record<string, unknown>>)
    .map(([id, data]) => toBookRecipe(id, data))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getBookRecipe(bookId: string, recipeId: string): Promise<BookRecipe | null> {
  const snapshot = await get(bookRef(bookId, `recipes/${recipeId}`));
  return snapshot.exists() ? toBookRecipe(recipeId, snapshot.val()) : null;
}

export async function addRecipeToBook(bookId: string, recipe: RecipeInput | Recipe): Promise<string> {
  const user = currentUser();
  try {
    const id = push(bookRef(bookId, "recipes")).key!;
    await set(
      bookRef(bookId, `recipes/${id}`),
      clean({
        ...toBookRecipePayload(recipe),
        createdAt: new Date().toISOString(),
        addedBy: user.uid,
        addedByName: user.displayName || user.email || null,
      }),
    );
    return id;
  } catch (error) {
    throw friendlyError(error, "adicionar a receita ao livro");
  }
}

export async function updateBookRecipe(bookId: string, recipeId: string, updates: RecipeInput): Promise<void> {
  try {
    const payload = clean({ ...toBookRecipePayload(updates), updatedAt: new Date().toISOString() });
    const previous = await getBookRecipe(bookId, recipeId);
    if (previous) {
      // Falha no histórico não impede a edição.
      await saveRevision(bookId, recipeId, clean({ ...toBookRecipePayload(previous) })).catch(() => undefined);
    }
    // update() preserva createdAt/addedBy; campos removidos precisam ser nulos para sumir.
    const full: Record<string, unknown> = { ...payload };
    for (const key of ["description", "steps", "prepTime", "servings", "difficulty", "imageUrl", "tags"]) {
      if (!(key in payload)) full[key] = null;
    }
    await update(bookRef(bookId, `recipes/${recipeId}`), full);
  } catch (error) {
    throw friendlyError(error, "editar a receita");
  }
}

export async function removeBookRecipe(bookId: string, recipeId: string): Promise<void> {
  try {
    await remove(child(bookRef(bookId, "recipes"), recipeId));
  } catch (error) {
    throw friendlyError(error, "remover a receita");
  }
}

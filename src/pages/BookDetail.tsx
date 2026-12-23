import { useCallback, useEffect, useState } from "react";
import { RecipeImage } from "@/components/recipes/RecipeImage";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChefHat, Clock, FileDown, Loader2, LogOut, Plus, Search, Trash2, UserMinus } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookShoppingList } from "@/components/books/BookShoppingList";
import { InvitePanel } from "@/components/books/InvitePanel";
import { ExportPdfDialog } from "@/components/recipes/ExportPdfDialog";
import { PickRecipesDialog } from "@/components/books/PickRecipesDialog";
import { useAuth } from "@/auth/AuthContext";
import {
  deleteBook,
  getBook,
  getBookRecipes,
  getMembers,
  leaveBook,
  removeMember,
  renameBook,
  setMemberRole,
} from "@/data/books";
import { ROLE_LABELS, canEditRecipes, canManageBook } from "@/lib/bookPermissions";
import { BookMember, BookRecipe, BookSummary, InviteRole } from "@/types/book";
import { toast } from "sonner";

const BookDetail = () => {
  const { bookId = "" } = useParams<{ bookId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [book, setBook] = useState<BookSummary | null | undefined>(undefined);
  const [recipes, setRecipes] = useState<BookRecipe[]>([]);
  const [members, setMembers] = useState<BookMember[]>([]);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");

  const load = useCallback(async () => {
    const found = await getBook(bookId);
    setBook(found);
    if (!found) return;
    setName(found.name);
    const [r, m] = await Promise.all([getBookRecipes(bookId), getMembers(bookId)]);
    setRecipes(r);
    setMembers(m);
  }, [bookId]);

  useEffect(() => {
    load().catch(() => setBook(null));
  }, [load]);

  const run = async (action: () => Promise<unknown>, success?: string) => {
    try {
      await action();
      if (success) toast.success(success);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  };

  if (book === undefined) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (book === null) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto flex flex-col items-center gap-4 px-4 py-20 text-center">
          <p className="text-muted-foreground">Livro não encontrado ou você não tem acesso.</p>
          <Button onClick={() => navigate("/livros")}>Meus livros</Button>
        </main>
      </div>
    );
  }

  const isOwner = canManageBook(book.role);
  const canEdit = canEditRecipes(book.role);
  const filtered = recipes.filter((r) => r.title.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto max-w-4xl space-y-6 px-4 py-8">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/livros")} aria-label="Voltar">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0 flex-1">
            {isOwner ? (
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => name.trim() && name !== book.name && void run(() => renameBook(book.id, name))}
                className="h-auto border-0 bg-transparent p-0 font-display text-3xl font-bold shadow-none focus-visible:ring-0"
                aria-label="Nome do livro"
              />
            ) : (
              <h1 className="truncate font-display text-3xl font-bold">{book.name}</h1>
            )}
            <p className="text-sm text-muted-foreground">
              {recipes.length} receita{recipes.length !== 1 && "s"} • {members.length} pessoa{members.length !== 1 && "s"} •
              você é {ROLE_LABELS[book.role].toLowerCase()}
            </p>
          </div>
        </div>

        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button asChild className="gap-2">
              <Link to={`/livros/${book.id}/nova`}>
                <Plus className="h-4 w-4" />
                Nova receita
              </Link>
            </Button>
            <PickRecipesDialog bookId={book.id} onAdded={() => void load()} />
          </div>
        )}

        {recipes.length > 0 && (
          <ExportPdfDialog
            recipes={[...recipes].sort((a, b) => a.title.localeCompare(b.title, "pt-BR"))}
            title={book.name}
            trigger={
              <Button variant="outline" size="sm" className="gap-2">
                <FileDown className="h-4 w-4" />
                Livro em PDF
              </Button>
            }
          />
        )}

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar no livro..." className="pl-9" />
        </div>

        {filtered.length === 0 ? (
          <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground shadow-card">
            {recipes.length === 0 ? "Este livro ainda não tem receitas." : "Nenhuma receita encontrada."}
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((recipe) => (
              <li key={recipe.id}>
                <Link
                  to={`/livros/${book.id}/receita/${recipe.id}`}
                  className="block overflow-hidden rounded-2xl bg-card shadow-card transition-shadow hover:shadow-card-hover"
                >
                  <div className="relative h-32 bg-gradient-to-br from-primary/20 via-primary/10 to-secondary">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <ChefHat className="h-12 w-12 text-primary/30" />
                    </div>
                    {recipe.imageUrl && (
                      <RecipeImage
                        src={recipe.imageUrl}
                        alt={recipe.title}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-3">
                    <p className="line-clamp-1 font-display font-semibold">{recipe.title}</p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      {recipe.prepTime ? (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {recipe.prepTime} min
                        </span>
                      ) : null}
                      {recipe.addedByName && <span className="truncate">por {recipe.addedByName}</span>}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <BookShoppingList bookId={book.id} canEdit={canEdit} />

        {isOwner && <InvitePanel bookId={book.id} bookName={book.name} />}

        <section className="space-y-3 rounded-2xl bg-card p-6 shadow-card">
          <h2 className="font-display text-lg font-semibold">Membros</h2>
          <ul className="divide-y divide-border">
            {members.map((member) => (
              <li key={member.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {member.name || member.email || "Membro"}
                    {member.id === user?.id && " (você)"}
                  </p>
                  {member.name && member.email && (
                    <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                  )}
                </div>
                {isOwner && member.role !== "owner" ? (
                  <>
                    <select
                      value={member.role}
                      onChange={(e) => void run(() => setMemberRole(book.id, member.id, e.target.value as InviteRole))}
                      className="rounded-md border border-input bg-background px-2 py-1 text-sm"
                      aria-label={`Papel de ${member.name || member.email}`}
                    >
                      <option value="editor">{ROLE_LABELS.editor}</option>
                      <option value="viewer">{ROLE_LABELS.viewer}</option>
                    </select>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Remover membro"
                      onClick={() =>
                        confirm(`Remover ${member.name || member.email || "este membro"} do livro?`) &&
                        void run(() => removeMember(book.id, member.id), "Membro removido")
                      }
                    >
                      <UserMinus className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{ROLE_LABELS[member.role]}</span>
                )}
              </li>
            ))}
          </ul>

          <div className="flex justify-end">
            {isOwner ? (
              <Button
                variant="destructive"
                size="sm"
                className="gap-2"
                onClick={async () => {
                  if (!confirm(`Excluir "${book.name}" para todos? As receitas do livro serão apagadas.`)) return;
                  try {
                    await deleteBook(book.id);
                    toast.success("Livro excluído");
                    navigate("/livros");
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : "Erro ao excluir");
                  }
                }}
              >
                <Trash2 className="h-4 w-4" />
                Excluir livro
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={async () => {
                  if (!confirm(`Sair de "${book.name}"?`)) return;
                  try {
                    await leaveBook(book.id);
                    navigate("/livros");
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : "Erro ao sair");
                  }
                }}
              >
                <LogOut className="h-4 w-4" />
                Sair do livro
              </Button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default BookDetail;

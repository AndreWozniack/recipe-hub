import { useEffect, useState } from "react";
import { RecipeImage } from "@/components/recipes/RecipeImage";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BookDown, ChefHat, Clock, Loader2, Pencil, ShoppingCart, Trash2, Users } from "lucide-react";
import { RecipeComments } from "@/components/books/RecipeComments";
import { RecipeHistory } from "@/components/books/RecipeHistory";
import { addShoppingItems } from "@/data/bookExtras";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { useRecipes } from "@/contexts/RecipeContext";
import { getBook, getBookRecipe, removeBookRecipe } from "@/data/books";
import { bookRecipeToPersonalDraft, canEditRecipes } from "@/lib/bookPermissions";
import { BookRecipe, BookSummary } from "@/types/book";
import { CATEGORIES, DIFFICULTY_LABELS } from "@/types/recipe";
import { toast } from "sonner";

const BookRecipeView = () => {
  const { bookId = "", recipeId = "" } = useParams<{ bookId: string; recipeId: string }>();
  const navigate = useNavigate();
  const { addRecipe } = useRecipes();
  const [book, setBook] = useState<BookSummary | null>(null);
  const [recipe, setRecipe] = useState<BookRecipe | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    Promise.all([getBook(bookId), getBookRecipe(bookId, recipeId)])
      .then(([b, r]) => {
        setBook(b);
        setRecipe(r);
      })
      .catch(() => setRecipe(null));
  }, [bookId, recipeId, version]);

  if (recipe === undefined) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!recipe || !book) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto flex flex-col items-center gap-4 px-4 py-20 text-center">
          <p className="text-muted-foreground">Receita não encontrada.</p>
          <Button onClick={() => navigate(`/livros/${bookId}`)}>Voltar ao livro</Button>
        </main>
      </div>
    );
  }

  const canEdit = canEditRecipes(book.role);
  const steps = recipe.steps?.length
    ? recipe.steps
    : recipe.instructions.split("\n").map((s) => s.trim()).filter(Boolean);

  const handleCopy = async () => {
    setBusy(true);
    try {
      const saved = await addRecipe(bookRecipeToPersonalDraft(recipe));
      toast.success("Receita copiada para o seu livro!", {
        action: { label: "Abrir", onClick: () => navigate(`/receita/${saved.id}`) },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao copiar receita");
    } finally {
      setBusy(false);
    }
  };

  const handleShop = async () => {
    try {
      await addShoppingItems(
        bookId,
        recipe.ingredients.map((i) => [i.quantity, i.unit, i.name].filter(Boolean).join(" ")),
      );
      toast.success("Ingredientes na lista do livro");
    } catch {
      toast.error("Não foi possível adicionar à lista do livro");
    }
  };

  const handleRemove = async () => {
    if (!confirm(`Remover "${recipe.title}" do livro "${book.name}"? Isso vale para todos os membros.`)) return;
    setBusy(true);
    try {
      await removeBookRecipe(bookId, recipeId);
      toast.success("Receita removida do livro");
      navigate(`/livros/${bookId}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao remover");
      setBusy(false);
    }
  };

  const categories = recipe.categories.map((id) => CATEGORIES.find((c) => c.id === id)).filter(Boolean);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto max-w-4xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" className="gap-2" onClick={() => navigate(`/livros/${bookId}`)}>
            <ArrowLeft className="h-5 w-5" />
            {book.name}
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void handleCopy()} disabled={busy} className="gap-2">
              <BookDown className="h-4 w-4" />
              Trazer para meu livro
            </Button>
            {canEdit && (
              <>
                <Button variant="outline" className="gap-2" onClick={() => void handleShop()}>
                  <ShoppingCart className="h-4 w-4" />
                  Comprar
                </Button>
                <Button variant="outline" className="gap-2" onClick={() => navigate(`/livros/${bookId}/receita/${recipeId}/editar`)}>
                  <Pencil className="h-4 w-4" />
                  Editar
                </Button>
                <Button variant="destructive" className="gap-2" disabled={busy} onClick={() => void handleRemove()}>
                  <Trash2 className="h-4 w-4" />
                  Remover
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="relative h-56 overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-secondary">
          <div className="flex h-full items-center justify-center">
            <ChefHat className="h-24 w-24 text-primary/30" />
          </div>
          {recipe.imageUrl && (
            <RecipeImage
              src={recipe.imageUrl}
              alt={recipe.title}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold">{recipe.title}</h1>
          {recipe.description && <p className="text-lg text-muted-foreground">{recipe.description}</p>}
          <p className="text-sm text-muted-foreground">
            {recipe.addedByName ? `Adicionada por ${recipe.addedByName}` : "Receita do livro"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-sm">
          {categories.map((c) => (
            <span key={c!.id} className="rounded-full bg-secondary px-3 py-1">
              {c!.icon} {c!.label}
            </span>
          ))}
          {recipe.prepTime ? (
            <span className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1">
              <Clock className="h-4 w-4" />
              {recipe.prepTime} min
            </span>
          ) : null}
          {recipe.servings ? (
            <span className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1">
              <Users className="h-4 w-4" />
              {recipe.servings} porções
            </span>
          ) : null}
          {recipe.difficulty && (
            <span className="rounded-full bg-secondary px-3 py-1">{DIFFICULTY_LABELS[recipe.difficulty]}</span>
          )}
        </div>

        <section className="rounded-2xl bg-card p-6 shadow-card">
          <h2 className="font-display text-xl font-semibold">Ingredientes</h2>
          <ul className="mt-3 space-y-2">
            {recipe.ingredients.map((ing) => (
              <li key={ing.id} className="flex gap-2">
                <span className="font-medium">{[ing.quantity, ing.unit].filter(Boolean).join(" ")}</span>
                <span>{ing.name}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-card p-6 shadow-card">
          <h2 className="font-display text-xl font-semibold">Modo de preparo</h2>
          <ol className="mt-3 space-y-3">
            {steps.map((step, index) => (
              <li key={index} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {index + 1}
                </span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <RecipeComments bookId={bookId} recipeId={recipeId} isOwner={book.role === "owner"} />
        {canEdit && (
          <RecipeHistory
            key={version}
            bookId={bookId}
            recipeId={recipeId}
            onRestored={() => setVersion((v) => v + 1)}
          />
        )}
      </main>
    </div>
  );
};

export default BookRecipeView;

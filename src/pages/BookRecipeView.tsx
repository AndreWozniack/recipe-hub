import { Sectioned } from "@/components/recipes/Sectioned";
import { useCallback, useEffect, useState } from "react";
import { RecipeImage } from "@/components/recipes/RecipeImage";
import { useNavigate, useParams } from "react-router-dom";
import { BookDown, ChefHat, Clock, Loader2, MoreVertical, Pencil, ShoppingCart, Trash2, Users } from "lucide-react";
import { RecipeComments } from "@/components/books/RecipeComments";
import { RecipeHistory } from "@/components/books/RecipeHistory";
import { addShoppingItems } from "@/data/bookExtras";
import { Header } from "@/components/layout/Header";
import { BookReader } from "@/components/reader/BookReader";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRecipes } from "@/contexts/RecipeContext";
import { getBook, getBookRecipes, removeBookRecipe } from "@/data/books";
import { bookRecipeToPersonalDraft, canEditRecipes } from "@/lib/bookPermissions";
import { BookRecipe, BookSummary } from "@/types/book";
import { CATEGORIES, DIFFICULTY_LABELS } from "@/types/recipe";
import { toast } from "sonner";

const BookRecipeView = () => {
  const { bookId = "", recipeId = "" } = useParams<{ bookId: string; recipeId: string }>();
  const navigate = useNavigate();
  const { addRecipe } = useRecipes();
  const [book, setBook] = useState<BookSummary | null>(null);
  const [recipes, setRecipes] = useState<BookRecipe[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  // O livro inteiro vem de uma vez: é o índice, e virar a página fica instantâneo.
  useEffect(() => {
    let active = true;
    Promise.all([getBook(bookId), getBookRecipes(bookId)])
      .then(([foundBook, foundRecipes]) => {
        if (!active) return;
        setBook(foundBook);
        setRecipes(foundRecipes);
      })
      .catch(() => active && setRecipes([]));
    return () => {
      active = false;
    };
  }, [bookId, version]);

  const pathFor = useCallback((id: string) => `/livros/${bookId}/receita/${id}`, [bookId]);
  const recipe = recipes?.find((item) => item.id === recipeId);

  if (!recipes) {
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

  const actions = (
    <>
      <Button size="sm" onClick={() => void handleCopy()} disabled={busy} className="gap-2">
        <BookDown className="h-4 w-4" />
        <span className="sr-only sm:not-sr-only">Trazer para meu livro</span>
      </Button>
      {canEdit && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" aria-label="Mais ações">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => navigate(`${pathFor(recipeId)}/editar`)}>
              <Pencil className="mr-2 h-4 w-4" />
              Editar
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void handleShop()}>
              <ShoppingCart className="mr-2 h-4 w-4" />
              Comprar ingredientes
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={busy}
              onSelect={() => void handleRemove()}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Remover do livro
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </>
  );

  const after = (
    <>
      <RecipeComments
        key={`comments-${recipeId}`}
        bookId={bookId}
        recipeId={recipeId}
        isOwner={book.role === "owner"}
      />
      {canEdit && (
        <RecipeHistory
          key={`history-${recipeId}-${version}`}
          bookId={bookId}
          recipeId={recipeId}
          onRestored={() => setVersion((v) => v + 1)}
        />
      )}
    </>
  );

  return (
    <BookReader
      title={book.name}
      backTo={`/livros/${bookId}`}
      pages={recipes}
      currentId={recipeId}
      pathFor={pathFor}
      actions={actions}
      after={after}
    >
      <div className="space-y-6">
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
          <div className="mt-3">
            <Sectioned items={recipe.ingredients} sectionOf={(i) => i.section} className="space-y-2">
              {(ing) => (
                <li key={ing.id} className="flex gap-2">
                  <span className="font-medium">{[ing.quantity, ing.unit].filter(Boolean).join(" ")}</span>
                  <span>{ing.name}</span>
                </li>
              )}
            </Sectioned>
          </div>
        </section>

        <section className="rounded-2xl bg-card p-6 shadow-card">
          <h2 className="font-display text-xl font-semibold">Modo de preparo</h2>
          <div className="mt-3">
            <Sectioned items={steps} sectionOf={(_, i) => recipe.stepSections?.[i]} as="ol" className="space-y-3">
              {(step, index) => (
                <li key={index} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {index + 1}
                  </span>
                  <p className="whitespace-pre-line">{step}</p>
                </li>
              )}
            </Sectioned>
          </div>
        </section>
      </div>
    </BookReader>
  );
};

export default BookRecipeView;

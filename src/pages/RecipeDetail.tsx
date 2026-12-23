import { Sectioned } from "@/components/recipes/Sectioned";
import { useEffect, useState } from "react";
import { RecipeImage } from "@/components/recipes/RecipeImage";
import { useParams, useNavigate } from "react-router-dom";
import {
  Clock,
  Users,
  Heart,
  ChefHat,
  ShoppingCart,
  Pencil,
  Trash2,
  Download,
  PlayCircle,
  MoreVertical,
  Minus,
  Plus,
  Share2,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ShareRecipeDialog } from "@/components/recipes/ShareRecipeDialog";
import { AddToBookDialog } from "@/components/books/AddToBookDialog";
import { useRecipes } from "@/contexts/RecipeContext";
import { CATEGORIES, DIFFICULTY_LABELS } from "@/types/recipe";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ExportPdfDialog } from "@/components/recipes/ExportPdfDialog";
import { Header } from "@/components/layout/Header";
import { BookReader } from "@/components/reader/BookReader";
import { RecipeJournal } from "@/components/recipes/RecipeJournal";
import { buildCookModeIngredients } from "@/lib/recipeCooking";

const recipePath = (recipeId: string) => `/receita/${recipeId}`;

export default function RecipeDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    recipes,
    loading,
    deleteRecipe,
    toggleFavorite,
    addToShoppingList,
    shoppingList,
    updateRecipe,
  } = useRecipes();

  const recipe = recipes.find((item) => item.id === id) ?? null;
  const [openDialog, setOpenDialog] = useState<"share" | "book" | "pdf" | null>(null);

  // Porções escolhidas só valem para a receita aberta.
  const [chosenServings, setChosenServings] = useState<number | null>(null);
  useEffect(() => setChosenServings(null), [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto flex min-h-[70vh] items-center justify-center px-4 py-8">
          <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 py-8 text-center">
          <p className="text-muted-foreground">Receita não encontrada</p>
          <Button onClick={() => navigate("/")}>Voltar para receitas</Button>
        </div>
      </div>
    );
  }

  const isInShoppingList = shoppingList.some(
    (item) => item.recipeId === recipe.id,
  );
  const categoryLabels = (recipe.categories ?? [])
    .map((catId) => CATEGORIES.find((category) => category.id === catId))
    .filter(Boolean);

  const servings = chosenServings ?? recipe.servings;
  const ingredients = buildCookModeIngredients(
    recipe.ingredients ?? [],
    recipe.servings && servings ? servings / recipe.servings : 1,
  );
  const cookPath =
    servings && servings !== recipe.servings
      ? `/receita/${recipe.id}/fazer?porcoes=${servings}`
      : `/receita/${recipe.id}/fazer`;

  const handleDelete = async () => {
    if (confirm(`Tem certeza que deseja excluir "${recipe.title}"?`)) {
      try {
        await deleteRecipe(recipe.id);
        toast.success("Receita excluída com sucesso!");
        navigate("/");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Erro ao excluir receita");
      }
    }
  };

  const handleAddToList = async () => {
    try {
      await addToShoppingList(recipe.id, recipe.title);
      toast.success(`${recipe.title} adicionada à lista de compras!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao adicionar à lista de compras");
    }
  };

  const actions = (
    <>
      <Button size="sm" className="gap-2" aria-label="Fazer receita" onClick={() => navigate(cookPath)}>
        <PlayCircle className="hidden h-4 w-4 sm:block" />
        <span>
          Fazer<span className="hidden sm:inline"> receita</span>
        </span>
      </Button>
      <Button variant="outline" size="sm" className="hidden sm:inline-flex" onClick={() => setOpenDialog("pdf")}>
        <Download className="mr-2 h-4 w-4" />
        PDF
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" aria-label="Mais ações">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => navigate(`/receita/${recipe.id}/editar`)}>
            <Pencil className="mr-2 h-4 w-4" />
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setOpenDialog("share")}>
            <Share2 className="mr-2 h-4 w-4" />
            Compartilhar
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setOpenDialog("book")}>
            <BookOpen className="mr-2 h-4 w-4" />
            Adicionar a um livro
          </DropdownMenuItem>
          <DropdownMenuItem className="sm:hidden" onSelect={() => setOpenDialog("pdf")}>
            <Download className="mr-2 h-4 w-4" />
            Exportar PDF
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => void handleDelete()}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Excluir receita
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );

  return (
    <>
      <BookReader
        title="Minhas Receitas"
        backTo="/"
        pages={recipes}
        currentId={recipe.id}
        pathFor={recipePath}
        actions={actions}
      >
        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-secondary">
            <div className="flex h-56 items-center justify-center">
              <ChefHat className="h-24 w-24 text-primary/30" />
            </div>
            {recipe.imageUrl && (
              <RecipeImage
                src={recipe.imageUrl}
                alt={recipe.title}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <button
              onClick={() => toggleFavorite(recipe.id)}
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm transition-transform hover:scale-110"
            >
              <Heart
                className={cn(
                  "h-6 w-6 transition-colors",
                  recipe.isFavorite
                    ? "fill-destructive text-destructive"
                    : "text-muted-foreground",
                )}
              />
            </button>
            <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
              {categoryLabels.map((cat) => (
                <span
                  key={cat!.id}
                  className="rounded-full bg-background/80 px-3 py-1 text-sm font-medium backdrop-blur-sm"
                >
                  {cat!.icon} {cat!.label}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-foreground">
              {recipe.title}
            </h1>
            {recipe.description && (
              <p className="text-lg text-muted-foreground">{recipe.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
            {recipe.prepTime && (
              <span className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2">
                <Clock className="h-4 w-4" />
                {recipe.prepTime} min
              </span>
            )}
            {!!recipe.servings && !!servings && (
              <span className="flex items-center gap-2 rounded-full bg-secondary px-2 py-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-full"
                  aria-label="Diminuir porções"
                  disabled={servings <= 1}
                  onClick={() => setChosenServings(servings - 1)}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Users className="h-4 w-4" />
                {servings} porções
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-full"
                  aria-label="Aumentar porções"
                  onClick={() => setChosenServings(servings + 1)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </span>
            )}
            {recipe.difficulty && (
              <span className="rounded-full bg-primary/10 px-4 py-2 text-primary">
                {DIFFICULTY_LABELS[recipe.difficulty]}
              </span>
            )}
          </div>

          <Button
            variant={isInShoppingList ? "secondary" : "default"}
            className="w-full gap-2"
            onClick={handleAddToList}
            disabled={isInShoppingList}
          >
            <ShoppingCart className="h-4 w-4" />
            {isInShoppingList
              ? "Já está na lista de compras"
              : "Adicionar à lista de compras"}
          </Button>

          <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="rounded-2xl bg-card p-6 shadow-card">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">
                Ingredientes
              </h2>
              <Sectioned items={ingredients} sectionOf={(i) => i.section} className="space-y-2">
                {(ingredient) => (
                  <li key={ingredient.id} className="flex items-center gap-2 text-foreground">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                    <span>
                      {ingredient.quantity && <strong>{ingredient.quantity}</strong>}{" "}
                      {ingredient.unit && <span>{ingredient.unit}</span>}{" "}
                      {ingredient.name}
                    </span>
                  </li>
                )}
              </Sectioned>
            </div>

            <div className="rounded-2xl bg-card p-6 shadow-card">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">
                Modo de Preparo
              </h2>
              {recipe.steps?.length ? (
                <Sectioned items={recipe.steps} sectionOf={(_, i) => recipe.stepSections?.[i]} as="ol" className="space-y-4">
                  {(step, index) => (
                    <li key={index} className="flex gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-semibold">
                        {index + 1}
                      </span>
                      <p className="whitespace-pre-line leading-relaxed text-foreground pt-0.5">{step}</p>
                    </li>
                  )}
                </Sectioned>
              ) : (
                <div className="whitespace-pre-line leading-relaxed text-foreground">
                  {recipe.instructions}
                </div>
              )}
            </div>
          </div>
          <RecipeJournal
            key={recipe.id}
            recipe={recipe}
            onUpdate={(updates) => updateRecipe(recipe.id, updates)}
          />
        </div>
      </BookReader>
      <ShareRecipeDialog
        key={`share-${recipe.id}`}
        recipe={recipe}
        open={openDialog === "share"}
        onOpenChange={(open) => setOpenDialog(open ? "share" : null)}
      />
      <ExportPdfDialog
        recipes={[recipe]}
        title={recipe.title}
        open={openDialog === "pdf"}
        onOpenChange={(open) => setOpenDialog(open ? "pdf" : null)}
      />
      <AddToBookDialog
        recipe={recipe}
        open={openDialog === "book"}
        onOpenChange={(open) => setOpenDialog(open ? "book" : null)}
      />
    </>
  );
}

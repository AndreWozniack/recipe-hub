import { SharedList } from "@/components/recipes/SharedList";
import { Sectioned } from "@/components/recipes/Sectioned";
import { useState, useEffect, useRef } from "react";
import { RecipeImage } from "@/components/recipes/RecipeImage";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Clock, Users, Loader2, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getRepository } from "@/data/repositories";
import { Recipe } from "@/types/recipe";
import { useRecipes } from "@/contexts/RecipeContext";
import { useAuth } from "@/auth/AuthContext";
import { PENDING_SAVE_KEY } from "@/lib/recipeSharing";

type Shared = Recipe & {
  authorId: string;
  authorName?: string | null;
  sourceRecipeId?: string;
  allowSave: boolean;
  recipes?: Recipe[];
};

interface SharedRecipeRepository {
  getSharedRecipe(shareId: string): Promise<Shared | null>;
}

// Category definitions
const CATEGORIES = [
  { id: "breakfast", label: "Café da Manhã", icon: "🌅" },
  { id: "lunch", label: "Almoço", icon: "🍽️" },
  { id: "dinner", label: "Jantar", icon: "🌙" },
  { id: "dessert", label: "Sobremesa", icon: "🍰" },
  { id: "snack", label: "Lanche", icon: "🥪" },
  { id: "beverage", label: "Bebida", icon: "🥤" },
];

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "Fácil",
  medium: "Médio",
  hard: "Difícil",
};

export default function SharedRecipe() {
  const { shareId } = useParams<{ shareId: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { addRecipe, recipes, loading: recipesLoading } = useRecipes();

  const [recipe, setRecipe] = useState<Shared | null>(null);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const autoSaved = useRef(false);

  useEffect(() => {
    if (!shareId) return;
    let active = true;
    setLoading(true);
    (getRepository() as unknown as SharedRecipeRepository)
      .getSharedRecipe(shareId)
      .then((shared) => active && setRecipe(shared))
      .catch((error) => {
        if (!active) return;
        setRecipe(null);
        toast.error(error instanceof Error ? error.message : "Erro ao carregar receita");
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [shareId]);

  const ownRecipeId =
    recipe && user?.id === recipe.authorId
      ? recipes.find((item) => item.id === recipe.sourceRecipeId)?.id
      : undefined;

  const handleImportRecipe = async () => {
    if (!recipe) return;

    setImporting(true);
    try {
      const newRecipe = await addRecipe({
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
        isFavorite: false,
        cookMode: recipe.cookMode || null,
        imageUrl: recipe.imageUrl,
      });

      toast.success("Receita salva!");
      navigate(`/receita/${newRecipe.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar receita");
      setImporting(false);
    }
  };

  // Voltou do login: conclui o "salvar" que a pessoa pediu antes de entrar.
  useEffect(() => {
    if (!isAuthenticated || recipesLoading || !recipe || recipe.recipes || autoSaved.current) return;
    const pending = sessionStorage.getItem(PENDING_SAVE_KEY);
    sessionStorage.removeItem(PENDING_SAVE_KEY);
    if (pending !== shareId || !params.has("salvar")) return;
    if (!recipe.allowSave || user?.id === recipe.authorId) return;
    autoSaved.current = true;
    void handleImportRecipe();
    // handleImportRecipe muda a cada render; o ref garante uma única execução.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, recipesLoading, recipe]);

  const handleLogin = () => {
    sessionStorage.setItem(PENDING_SAVE_KEY, shareId!);
    navigate("/auth");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="space-y-4 px-4 text-center">
          <p className="text-muted-foreground">
            Este link não existe mais. Peça um novo para quem enviou.
          </p>
          <Button onClick={() => navigate("/")}>Ir para o início</Button>
        </div>
      </div>
    );
  }

  if (recipe.recipes) {
    return (
      <div className="min-h-screen bg-background">
        <SharedList
          shareId={shareId!}
          title={recipe.title}
          authorId={recipe.authorId}
          authorName={recipe.authorName}
          recipes={recipe.recipes}
        />
      </div>
    );
  }

  const categoryLabels = (recipe.categories ?? [])
    .map((catId) => CATEGORIES.find((c) => c.id === catId))
    .filter(Boolean);

  const action = ownRecipeId
    ? { label: "Abrir minha receita", run: () => navigate(`/receita/${ownRecipeId}`) }
    : !recipe.allowSave
      ? null
      : isAuthenticated
      ? { label: "Salvar nas minhas receitas", run: () => void handleImportRecipe() }
      : { label: "Entrar para salvar", run: handleLogin };

  const actionButton = (className?: string) =>
    action && (
    <Button className={className} onClick={action.run} disabled={importing || authLoading}>
      {importing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {action.label}
    </Button>
    );

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" aria-label="Início" onClick={() => navigate("/")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            {actionButton()}
          </div>

          {recipe.imageUrl && (
            <RecipeImage
              src={recipe.imageUrl}
              alt={recipe.title}
              className="h-56 w-full rounded-2xl object-cover"
            />
          )}

          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm text-primary">
              <BadgeCheck className="h-4 w-4" />
              Compartilhado por {recipe.authorName || "um cozinheiro"}
            </div>
            <h1 className="text-3xl font-bold text-foreground">{recipe.title}</h1>
            {recipe.description && (
              <p className="text-lg text-muted-foreground">{recipe.description}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {categoryLabels.map((cat) => (
                <span key={cat!.id} className="rounded-full bg-secondary px-3 py-1 text-sm">
                  {cat!.icon} {cat!.label}
                </span>
              ))}
            </div>
          </div>

          {/* Meta Info */}
          <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
            {recipe.prepTime && (
              <span className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2">
                <Clock className="h-4 w-4" />
                {recipe.prepTime} min
              </span>
            )}
            {recipe.servings && (
              <span className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2">
                <Users className="h-4 w-4" />
                {recipe.servings} porções
              </span>
            )}
            {recipe.difficulty && (
              <span className="rounded-full bg-primary/10 px-4 py-2 text-primary">
                {DIFFICULTY_LABELS[recipe.difficulty]}
              </span>
            )}
          </div>

          {/* Ingredients */}
          <div className="rounded-2xl bg-card p-6 shadow-md">
            <h2 className="mb-4 text-xl font-semibold text-foreground">
              Ingredientes
            </h2>
            <Sectioned items={recipe.ingredients ?? []} sectionOf={(i) => i.section} className="space-y-2">
              {(ing) => (
                <li key={ing.id} className="flex items-center gap-2 text-foreground">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                  <span>
                    {ing.quantity && <strong>{ing.quantity}</strong>}{" "}
                    {ing.unit && <span>{ing.unit}</span>} {ing.name}
                  </span>
                </li>
              )}
            </Sectioned>
          </div>

          {/* Instructions */}
          <div className="rounded-2xl bg-card p-6 shadow-md">
            <h2 className="mb-4 text-xl font-semibold text-foreground">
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

          {actionButton("w-full")}
        </div>
      </div>
    </div>
  );
}

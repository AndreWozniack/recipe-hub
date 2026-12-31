import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RecipeImage } from "@/components/recipes/RecipeImage";
import { Sectioned } from "@/components/recipes/Sectioned";
import { useAuth } from "@/auth/AuthContext";
import { useRecipes } from "@/contexts/RecipeContext";
import { deleteRecipeList } from "@/lib/recipeList";
import { PENDING_SAVE_KEY } from "@/lib/recipeSharing";
import type { Recipe } from "@/types/recipe";

interface Props {
  shareId: string;
  title: string;
  authorId: string;
  authorName?: string | null;
  recipes: Recipe[];
}

const key = (title: string) => title.trim().toLowerCase();

/** Lista de receitas recebida por link. */
export function SharedList({ shareId, title, authorId, authorName, recipes }: Props) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { addRecipe, recipes: mine, loading } = useRecipes();
  const [saving, setSaving] = useState(false);
  const isOwner = user?.id === authorId;
  const owned = new Set(mine.map((recipe) => key(recipe.title)));
  const missing = recipes.filter((recipe) => !owned.has(key(recipe.title)));

  const save = async (list: Recipe[]) => {
    setSaving(true);
    let saved = 0;
    try {
      for (const recipe of list) {
        await addRecipe({ ...recipe, isFavorite: false }, { skipCookMode: true });
        saved++;
      }
      toast.success(`${saved} ${saved === 1 ? "receita salva" : "receitas salvas"}!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  const disable = async () => {
    if (!confirm("Desativar este link? Quem o tiver não verá mais a lista.")) return;
    try {
      await deleteRecipeList(shareId);
      toast.success("Link desativado.");
      navigate("/");
    } catch {
      toast.error("Não foi possível desativar o link.");
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div className="space-y-2">
        <p className="text-sm text-primary">Lista compartilhada por {authorName || "um cozinheiro"}</p>
        <h1 className="text-3xl font-bold text-foreground">{title}</h1>
        <p className="text-muted-foreground">
          {recipes.length} {recipes.length === 1 ? "receita" : "receitas"}
        </p>
        <div className="flex flex-wrap gap-2">
          {isOwner ? (
            <Button variant="outline" onClick={() => void disable()}>
              Desativar link
            </Button>
          ) : !isAuthenticated ? (
            <Button
              onClick={() => {
                sessionStorage.setItem(PENDING_SAVE_KEY, shareId);
                navigate("/auth");
              }}
            >
              Entrar para salvar
            </Button>
          ) : (
            <Button disabled={saving || loading || missing.length === 0} onClick={() => void save(missing)}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {missing.length === 0 ? "Todas já estão nas suas receitas" : `Salvar todas (${missing.length})`}
            </Button>
          )}
          <Button variant="ghost" onClick={() => navigate("/")}>
            Ir para o início
          </Button>
        </div>
      </div>

      <ul className="space-y-3">
        {recipes.map((recipe, position) => (
          <li key={position} className="rounded-2xl bg-card p-4 shadow-card">
            <details>
              <summary className="cursor-pointer text-lg font-semibold text-foreground">{recipe.title}</summary>
              <div className="mt-3 space-y-4">
                {recipe.imageUrl && (
                  <RecipeImage src={recipe.imageUrl} alt={recipe.title} className="h-48 w-full rounded-xl object-cover" />
                )}
                {recipe.description && <p className="text-muted-foreground">{recipe.description}</p>}
                <h2 className="font-semibold">Ingredientes</h2>
                <Sectioned items={recipe.ingredients ?? []} sectionOf={(i) => i.section} className="space-y-1">
                  {(ing) => (
                    <li key={ing.id}>
                      {[ing.quantity, ing.unit, ing.name].filter(Boolean).join(" ")}
                    </li>
                  )}
                </Sectioned>
                <h2 className="font-semibold">Modo de preparo</h2>
                {recipe.steps?.length ? (
                  <Sectioned
                    items={recipe.steps}
                    sectionOf={(_, i) => recipe.stepSections?.[i]}
                    as="ol"
                    className="list-inside list-decimal space-y-2"
                  >
                    {(step, i) => <li key={i}>{step}</li>}
                  </Sectioned>
                ) : (
                  <p className="whitespace-pre-line">{recipe.instructions}</p>
                )}
                {isAuthenticated && !isOwner && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={saving || loading || owned.has(key(recipe.title))}
                    onClick={() => void save([recipe])}
                  >
                    {owned.has(key(recipe.title)) ? "Já está nas suas" : "Salvar esta"}
                  </Button>
                )}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

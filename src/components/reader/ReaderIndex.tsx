import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChefHat, Search } from "lucide-react";
import { RecipeImage } from "@/components/recipes/RecipeImage";
import { Input } from "@/components/ui/input";
import { matchesQuery } from "@/lib/recipeSearch";
import { cn } from "@/lib/utils";
import type { Recipe } from "@/types/recipe";

interface Props {
  pages: Recipe[];
  currentId: string;
  pathFor: (recipeId: string) => string;
  onPick?: () => void;
}

/** Índice do livro: cada receita é uma página. */
export function ReaderIndex({ pages, currentId, pathFor, onPick }: Props) {
  const [query, setQuery] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const current = useRef<HTMLLIElement>(null);

  // Mantém a página aberta visível no índice sem rolar a receita junto.
  useEffect(() => {
    const box = list.current;
    const item = current.current;
    if (!box || !item) return;
    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) {
      box.scrollTop = top - box.clientHeight / 2 + item.offsetHeight / 2;
    }
  }, [currentId]);

  const found = pages
    .map((recipe, index) => ({ recipe, page: index + 1 }))
    .filter(({ recipe }) => matchesQuery(recipe, query));

  return (
    <nav aria-label="Índice" className="flex h-full flex-col">
      <div className="space-y-3 p-4 pb-3">
        <h2 className="font-display text-lg font-semibold">Índice</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Buscar no índice"
            placeholder="Buscar..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-9 pl-9"
          />
        </div>
      </div>

      {found.length === 0 && (
        <p className="px-4 py-2 text-sm text-muted-foreground">Nenhuma receita encontrada.</p>
      )}
      <ol ref={list} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4">
        {found.map(({ recipe, page }) => {
          const active = recipe.id === currentId;
          return (
            <li key={recipe.id} ref={active ? current : undefined}>
              <Link
                to={pathFor(recipe.id)}
                aria-current={active ? "page" : undefined}
                onClick={onPick}
                className={cn(
                  "flex items-center gap-3 rounded-lg p-2 text-sm transition-colors hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active && "bg-primary/10 font-semibold text-foreground hover:bg-primary/15",
                )}
              >
                <span className="relative flex h-12 w-9 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border bg-background">
                  <ChefHat className="h-4 w-4 text-primary/40" />
                  {recipe.imageUrl && (
                    <RecipeImage
                      src={recipe.imageUrl}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                </span>
                <span className="line-clamp-2 min-w-0 flex-1">{recipe.title}</span>
                <span className={cn("tabular-nums text-muted-foreground", active && "text-primary")}>{page}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

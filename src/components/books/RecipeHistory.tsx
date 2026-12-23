import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getRevisions } from "@/data/bookExtras";
import { updateBookRecipe } from "@/data/books";
import type { BookRecipeRevision } from "@/types/book";

interface Props {
  bookId: string;
  recipeId: string;
  onRestored: () => void;
}

export function RecipeHistory({ bookId, recipeId, onRestored }: Props) {
  const [revisions, setRevisions] = useState<BookRecipeRevision[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getRevisions(bookId, recipeId).then(setRevisions).catch(() => setRevisions([]));
  }, [bookId, recipeId, busy]);

  if (!revisions.length) return null;

  const restore = async (revision: BookRecipeRevision) => {
    if (!confirm("Voltar a receita para esta versão? A atual também fica no histórico.")) return;
    setBusy(true);
    try {
      await updateBookRecipe(bookId, recipeId, revision.data);
      toast.success("Versão anterior restaurada");
      onRestored();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível restaurar");
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="rounded-2xl bg-card p-6 shadow-card">
      <summary className="cursor-pointer font-display text-lg font-semibold">
        Histórico ({revisions.length})
      </summary>
      <ul className="mt-3 divide-y divide-border">
        {revisions.map((revision) => (
          <li key={revision.id} className="flex items-center gap-3 py-2 text-sm">
            <span className="flex-1">
              Como estava antes da edição de {revision.name},{" "}
              {new Date(revision.savedAt).toLocaleString("pt-BR")}: <strong>{revision.data.title}</strong>
            </span>
            <Button variant="outline" size="sm" className="gap-2" disabled={busy} onClick={() => void restore(revision)}>
              <RotateCcw className="h-4 w-4" />
              Restaurar
            </Button>
          </li>
        ))}
      </ul>
    </details>
  );
}

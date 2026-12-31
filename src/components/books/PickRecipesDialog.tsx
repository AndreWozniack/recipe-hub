import { useMemo, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useRecipes } from "@/contexts/RecipeContext";
import { sendToBook, sentMessage } from "@/lib/sendToBook";
import { toast } from "sonner";

interface Props {
  bookId: string;
  onAdded: () => void;
}

/** Escolhe várias receitas da biblioteca pessoal para copiar para o livro. */
export function PickRecipesDialog({ bookId, onAdded }: Props) {
  const { recipes } = useRecipes();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes
      .filter((r) => !q || r.title.toLowerCase().includes(q))
      .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
  }, [recipes, query]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleAdd = async () => {
    setSaving(true);
    try {
      const chosen = recipes.filter((r) => selected.has(r.id));
      toast.success(sentMessage(await sendToBook(bookId, chosen)));
      setSelected(new Set());
      setOpen(false);
      onAdded();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao adicionar receitas");
      onAdded();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Plus className="h-4 w-4" />
          Das minhas receitas
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar minhas receitas</DialogTitle>
          <DialogDescription>Copiamos as selecionadas para o livro.</DialogDescription>
        </DialogHeader>
        <Input placeholder="Buscar..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button
          variant="ghost"
          size="sm"
          disabled={saving || filtered.length === 0}
          onClick={() => setSelected(new Set([...selected, ...filtered.map((r) => r.id)]))}
        >
          Selecionar todas ({filtered.length})
        </Button>
        <ul className="max-h-72 space-y-1 overflow-y-auto">
          {filtered.length === 0 && (
            <li className="py-4 text-center text-sm text-muted-foreground">Nenhuma receita encontrada.</li>
          )}
          {filtered.map((recipe) => (
            <li key={recipe.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-secondary">
                <Checkbox checked={selected.has(recipe.id)} onCheckedChange={() => toggle(recipe.id)} />
                <span className="flex-1 text-sm">{recipe.title}</span>
              </label>
            </li>
          ))}
        </ul>
        <Button onClick={() => void handleAdd()} disabled={saving || selected.size === 0}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Adicionar {selected.size > 0 ? `(${selected.size})` : ""}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

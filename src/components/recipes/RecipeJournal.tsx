import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Recipe } from "@/types/recipe";

interface Props {
  recipe: Recipe;
  onUpdate: (updates: Partial<Recipe>) => Promise<unknown>;
}

/** Histórico e anotações pessoais; não vão para links nem livros. */
export function RecipeJournal({ recipe, onUpdate }: Props) {
  const [notes, setNotes] = useState(recipe.notes ?? "");
  const [saving, setSaving] = useState(false);
  const count = recipe.cookedCount ?? 0;

  const save = async (updates: Partial<Recipe>, message: string) => {
    setSaving(true);
    try {
      await onUpdate(updates);
      toast.success(message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl bg-card p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">Minhas notas</h2>
          <p className="text-sm text-muted-foreground">
            {count === 0 ? "Você ainda não marcou que fez" : `Feita ${count} ${count === 1 ? "vez" : "vezes"}`}
            {recipe.lastCookedAt && ` · última em ${new Date(recipe.lastCookedAt).toLocaleDateString("pt-BR")}`}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={saving}
          onClick={() => save({ cookedCount: count + 1, lastCookedAt: new Date().toISOString() }, "Anotado!")}
        >
          <CheckCircle2 className="h-4 w-4" />
          Fiz hoje
        </Button>
      </div>
      <Textarea
        aria-label="Notas da receita"
        placeholder="Ex: da última vez usei menos açúcar"
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      {notes !== (recipe.notes ?? "") && (
        <Button size="sm" disabled={saving} onClick={() => save({ notes }, "Notas salvas")}>
          Salvar notas
        </Button>
      )}
    </div>
  );
}

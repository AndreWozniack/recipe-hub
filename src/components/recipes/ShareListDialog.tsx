import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createRecipeList, MAX_LIST } from "@/lib/recipeList";
import { copyShareLinkToClipboard, createShareLink } from "@/lib/recipeSharing";
import type { Recipe } from "@/types/recipe";

interface Props {
  recipes: Recipe[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Junta as receitas escolhidas em um único link. */
export function ShareListDialog({ recipes, open, onOpenChange }: Props) {
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const tooMany = recipes.length > MAX_LIST;

  const close = (next: boolean) => {
    if (busy) return;
    if (!next) setLink("");
    onOpenChange(next);
  };

  const copy = (url: string) =>
    copyShareLinkToClipboard(url).then(
      () => toast.success("Link copiado!"),
      () => toast.error("Não consegui copiar. Selecione o link e copie."),
    );

  const create = async () => {
    setBusy(true);
    try {
      const url = createShareLink(await createRecipeList(name, recipes));
      setLink(url);
      await copy(url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao criar o link.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Compartilhar lista por link</DialogTitle>
          <DialogDescription>
            Quem tiver o link vê as {recipes.length} receitas como estão agora, mesmo sem conta.
          </DialogDescription>
        </DialogHeader>
        {link ? (
          <div className="space-y-3">
            <Input readOnly aria-label="Link da lista" value={link} onFocus={(e) => e.target.select()} />
            <div className="flex gap-2">
              <Button onClick={() => void copy(link)}>Copiar link</Button>
              {typeof navigator.share === "function" && (
                <Button variant="outline" onClick={() => void navigator.share({ url: link }).catch(() => {})}>
                  Enviar
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="list-name">Nome da lista</Label>
              <Input
                id="list-name"
                placeholder="Ex: Ceia de Ano Novo"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            {tooMany && <p className="text-sm text-destructive">O máximo por lista é {MAX_LIST} receitas.</p>}
            <Button onClick={() => void create()} disabled={busy || tooMany || recipes.length === 0}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Criar link
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

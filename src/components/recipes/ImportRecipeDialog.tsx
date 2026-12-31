import { useState } from "react";
import { preparePhoto } from "@/lib/photo";
import type { SharedContent } from "@/lib/shareTarget";
import { shareIdFromUrl } from "@/lib/recipeSharing";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { Loader2, Wand2, Link, FileText, Camera } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseRecipeWithAI, parseRecipeFromUrl, parseRecipeFromPhoto, AIRecipeResponse } from "@/lib/recipeAI";
import { QuotaError } from "@/lib/aiError";
import { toast } from "sonner";
import { useAuth } from "@/auth/AuthContext";
import { addRecentImport, listRecentImports } from "@/lib/recentImports";

interface ImportRecipeDialogProps {
  onRecipeImported?: (recipeData: AIRecipeResponse) => void;
  /** Se informado, mostra "Importar e salvar": salva direto, sem revisar no formulário */
  onQuickSave?: (recipeData: AIRecipeResponse) => Promise<void> | void;
  /** Conteúdo vindo do "Compartilhar para o app": abre a janela já preenchida */
  shared?: SharedContent | null;
}

type Mode = "text" | "url" | "photo";

export function ImportRecipeDialog({ onRecipeImported, onQuickSave, shared }: ImportRecipeDialogProps) {
  const [open, setOpen] = useState(!!shared);
  const [mode, setMode] = useState<Mode>(shared?.text ? "text" : "url");
  const [recipeText, setRecipeText] = useState(shared?.text ?? "");
  const [recipeUrl, setRecipeUrl] = useState(shared?.url ?? "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [fresh, setFresh] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const recent = open && onRecipeImported ? listRecentImports(user?.id) : [];

  const reuse = (recipe: AIRecipeResponse) => {
    setOpen(false);
    onRecipeImported?.(recipe);
  };

  const handleImport = async (quickSave = false) => {
    // Link de receita do próprio app: abre direto, sem passar pela IA.
    const shareId = mode === "url" ? shareIdFromUrl(recipeUrl.trim()) : null;
    if (shareId) {
      setOpen(false);
      navigate(`/compartilhar/${shareId}`);
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    const toastId = toast.loading("Processando receita com IA...");

    try {
      let parsedRecipe: AIRecipeResponse;

      if (mode === "url") {
        if (!recipeUrl.trim()) {
          toast.error("Cole a URL da receita");
          return;
        }
        parsedRecipe = await parseRecipeFromUrl(recipeUrl.trim(), fresh || undefined);
      } else if (mode === "photo") {
        if (!photo) {
          toast.error("Escolha uma foto");
          return;
        }
        parsedRecipe = await parseRecipeFromPhoto(await preparePhoto(photo), fresh || undefined);
      } else {
        if (!recipeText.trim()) {
          toast.error("Cole o texto da receita");
          return;
        }
        parsedRecipe = await parseRecipeWithAI(recipeText, fresh || undefined);
      }

      // Guarda antes de salvar ou revisar: a cota já foi gasta.
      addRecentImport(user?.id, parsedRecipe);

      if (quickSave && onQuickSave) {
        await onQuickSave(parsedRecipe);
      } else {
        toast.success("Receita processada com sucesso!");
        onRecipeImported?.(parsedRecipe);
      }
      setRecipeText("");
      setRecipeUrl("");
      setPhoto(null);
      setFresh(false);
      setOpen(false);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erro ao importar receita. Tente novamente.";
      setErrorMessage(message);
      toast.error(
        message,
        error instanceof QuotaError
          ? { action: { label: "Ver plano", onClick: () => navigate("/perfil") } }
          : undefined,
      );
    } finally {
      toast.dismiss(toastId);
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setOpen(false);
      setErrorMessage(null);
    }
  };

  const isValid =
    mode === "url"
      ? recipeUrl.trim().length > 0
      : mode === "photo"
        ? !!photo
        : recipeText.trim().length >= 50;

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!loading) { setOpen(next); if (!next) setErrorMessage(null); } }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Wand2 className="h-4 w-4" />
          <span className="hidden sm:inline">Importar com IA</span>
          <span className="sm:hidden">IA</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            Importar Receita com IA
          </DialogTitle>
          <DialogDescription>
            Cole o link, o texto ou envie uma foto da receita.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Tabs */}
          <div className="flex gap-1 rounded-lg bg-secondary p-1">
            <button
              onClick={() => { setMode("url"); setErrorMessage(null); }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-all ${
                mode === "url"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Link className="h-4 w-4" />
              URL do site
            </button>
            <button
              onClick={() => { setMode("text"); setErrorMessage(null); }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-all ${
                mode === "text"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <FileText className="h-4 w-4" />
              Colar texto
            </button>
            <button
              onClick={() => { setMode("photo"); setErrorMessage(null); }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-all ${
                mode === "photo"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Camera className="h-4 w-4" />
              Foto
            </button>
          </div>

          {/* Input */}
          {mode === "url" ? (
            <div className="space-y-2">
              <Label htmlFor="recipe-url">URL da receita</Label>
              <Input
                id="recipe-url"
                type="url"
                placeholder="https://www.exemplo.com/receita-de-bolo"
                value={recipeUrl}
                onChange={(e) => setRecipeUrl(e.target.value)}
                disabled={loading}
                onKeyDown={(e) => e.key === "Enter" && !loading && isValid && handleImport(false)}
              />
              <p className="text-xs text-muted-foreground">
                Funciona com a maioria dos sites de receitas.
              </p>
            </div>
          ) : mode === "photo" ? (
            <div className="space-y-2">
              <Label htmlFor="recipe-photo">Foto ou print da receita</Label>
              <Input
                id="recipe-photo"
                type="file"
                accept="image/*"
                disabled={loading}
                onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-muted-foreground">
                Livro, caderno ou print de vídeo. Deixe o texto inteiro visível e bem iluminado.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="recipe-text">Texto da receita</Label>
              <Textarea
                id="recipe-text"
                placeholder="Cole a receita aqui... Pode ser de um blog, PDF, ou qualquer formato."
                value={recipeText}
                onChange={(e) => setRecipeText(e.target.value)}
                rows={8}
                disabled={loading}
              />
              <p className="text-xs text-muted-foreground">
                Mínimo de 50 caracteres. Quanto mais detalhes, melhor o resultado.
              </p>
            </div>
          )}

          {errorMessage && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
              {errorMessage}
            </div>
          )}

          {!loading && (
            <p className="text-sm">
              <RouterLink className="text-primary underline" to="/importar-lote">
                Importar várias de uma vez
              </RouterLink>
            </p>
          )}

          <label className="flex items-start gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={fresh}
              disabled={loading}
              onChange={(e) => setFresh(e.target.checked)}
            />
            <span>Gerar de novo. Sem marcar, um conteúdo já importado volta na hora e não gasta sua cota.</span>
          </label>

          {recent.length > 0 && !loading && (
            <div className="space-y-1">
              <p className="text-sm font-medium">Importações recentes</p>
              <p className="text-xs text-muted-foreground">Abrir de novo não gasta sua cota de IA.</p>
              <ul className="max-h-32 overflow-y-auto">
                {recent.map((item) => (
                  <li key={item.at}>
                    <button
                      type="button"
                      className="w-full truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-secondary"
                      onClick={() => reuse(item.recipe)}
                    >
                      {item.recipe.title || "Receita sem título"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={handleClose} disabled={loading}>
              Cancelar
            </Button>
            {onQuickSave && (
              <Button
                variant="secondary"
                onClick={() => handleImport(true)}
                disabled={loading || !isValid}
              >
                Importar e salvar
              </Button>
            )}
            <Button onClick={() => handleImport(false)} disabled={loading || !isValid}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? "Processando..." : onQuickSave ? "Revisar antes" : "Importar com IA"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRecipes } from "@/contexts/RecipeContext";
import { useAuth } from "@/auth/AuthContext";
import { BatchResult, MAX_BATCH, runBatch, splitLinks, splitTexts } from "@/lib/batchImport";
import { parseRecipeFromPhoto, parseRecipeFromUrl, parseRecipeWithAI } from "@/lib/recipeAI";
import { preparePhoto } from "@/lib/photo";
import { addRecentImport } from "@/lib/recentImports";
import { saveImported } from "@/lib/saveImported";
import { shareIdFromUrl } from "@/lib/recipeSharing";

type Mode = "url" | "text" | "photo";

const MODES: Record<Mode, string> = { url: "Links", text: "Textos", photo: "Fotos" };

interface Item {
  label: string;
  load: () => ReturnType<typeof parseRecipeWithAI>;
}

function itemsFor(mode: Mode, links: string, texts: string, photos: File[]): Item[] {
  if (mode === "url") {
    return splitLinks(links).map((url) => ({
      label: url,
      load: async () => {
        if (shareIdFromUrl(url)) throw new Error("Link do próprio app: abra o link para salvar.");
        return parseRecipeFromUrl(url);
      },
    }));
  }
  if (mode === "text") {
    return splitTexts(texts).map((text) => ({
      label: text.split("\n")[0].slice(0, 80),
      load: () => parseRecipeWithAI(text),
    }));
  }
  return photos.map((photo) => ({
    label: photo.name,
    load: async () => parseRecipeFromPhoto(await preparePhoto(photo)),
  }));
}

const STATUS = {
  waiting: "Na fila",
  working: "Importando...",
  paused: "Aguardando um minuto (limite do servidor)...",
  saved: "Salva",
  failed: "Falhou",
};

export default function BatchImport() {
  const { addRecipe } = useRecipes();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("url");
  const [links, setLinks] = useState("");
  const [texts, setTexts] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [results, setResults] = useState<BatchResult[]>([]);
  const [running, setRunning] = useState(false);
  const cancelled = useRef(false);

  // Sair da tela interrompe o lote depois da receita atual.
  useEffect(() => {
    cancelled.current = false;
    return () => {
      cancelled.current = true;
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  const found = itemsFor(mode, links, texts, photos);

  const start = async (list: Item[], indexes: number[]) => {
    cancelled.current = false;
    setRunning(true);
    const { quotaError } = await runBatch({
      indexes,
      isCancelled: () => cancelled.current,
      onUpdate: (index, result) =>
        setResults((current) => current.map((old, i) => (i === index ? result : old))),
      importOne: async (index) => {
        const parsed = await list[index].load();
        addRecentImport(user?.id, parsed);
        // O modo de preparo é montado ao cozinhar, para não gastar o dobro de cota agora.
        return saveImported(parsed, addRecipe, { skipCookMode: true });
      },
    });
    if (quotaError) toast.error(quotaError);
    setRunning(false);
  };

  const begin = () => {
    setItems(found);
    setResults(found.map(() => ({ status: "waiting" })));
    void start(found, [...found.keys()]);
  };

  const pending = results.flatMap((r, i) => (r.status === "saved" ? [] : [i]));
  const saved = results.length - pending.length;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-2xl space-y-4 py-8">
        <div>
          <h1 className="font-display text-2xl font-semibold">Importar várias receitas</h1>
          <p className="text-sm text-muted-foreground">
            Cada receita gasta uma importação da sua cota de IA. Até {MAX_BATCH} por vez; deixe esta tela aberta.
          </p>
        </div>

        {items.length === 0 ? (
          <>
            <div className="flex gap-2">
              {(Object.keys(MODES) as Mode[]).map((key) => (
                <Button
                  key={key}
                  size="sm"
                  variant={mode === key ? "default" : "outline"}
                  aria-pressed={mode === key}
                  onClick={() => setMode(key)}
                >
                  {MODES[key]}
                </Button>
              ))}
            </div>

            {mode === "url" ? (
              <div className="space-y-2">
                <Label htmlFor="batch-links">Links, um por linha</Label>
                <Textarea id="batch-links" rows={10} value={links} onChange={(e) => setLinks(e.target.value)} />
              </div>
            ) : mode === "text" ? (
              <div className="space-y-2">
                <Label htmlFor="batch-texts">Receitas, separadas por uma linha com ---</Label>
                <Textarea id="batch-texts" rows={14} value={texts} onChange={(e) => setTexts(e.target.value)} />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="batch-photos">Fotos, uma receita em cada</Label>
                <Input
                  id="batch-photos"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setPhotos([...(e.target.files ?? [])])}
                />
              </div>
            )}

            {found.length > MAX_BATCH && (
              <p className="text-sm text-destructive">
                São {found.length} receitas; o máximo por vez é {MAX_BATCH}.
              </p>
            )}
            <Button disabled={found.length === 0 || found.length > MAX_BATCH} onClick={begin}>
              Importar {found.length || ""} {found.length === 1 ? "receita" : "receitas"}
            </Button>
          </>
        ) : (
          <>
            <p role="status">
              {saved} de {items.length} salvas
            </p>
            <ul className="space-y-2">
              {items.map((item, index) => {
                const result = results[index];
                return (
                  <li key={index} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3">
                    {result.status === "working" && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{result.title ?? item.label}</p>
                      <p
                        className={`text-sm ${result.status === "failed" ? "text-destructive" : "text-muted-foreground"}`}
                      >
                        {result.error ?? STATUS[result.status]}
                      </p>
                    </div>
                    {result.recipeId && (
                      <Link className="text-sm text-primary underline" to={`/receita/${result.recipeId}`}>
                        Abrir
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap gap-2">
              {running ? (
                <Button variant="outline" onClick={() => (cancelled.current = true)}>
                  Parar depois desta
                </Button>
              ) : (
                <>
                  {pending.length > 0 && (
                    <Button onClick={() => void start(items, pending)}>Tentar as que faltam</Button>
                  )}
                  <Button variant="outline" onClick={() => setItems([])}>
                    Novo lote
                  </Button>
                </>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

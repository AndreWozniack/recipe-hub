import { useCallback, useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, Copy, Loader2, MessageCircle, QrCode, Send, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Recipe } from "@/types/recipe";
import { getRepository } from "@/data/repositories";
import {
  copyShareLinkToClipboard,
  createShareLink,
  generateShareQRCode,
  shareViaWhatsApp,
  ShareMode,
} from "@/lib/recipeSharing";

interface ShareableRepository {
  shareRecipe(recipeId: string, mode: ShareMode): Promise<string>;
  unshareRecipe(recipeId: string): Promise<void>;
}

const MODES: { id: ShareMode; label: string; hint: string }[] = [
  { id: "save", label: "Para salvar", hint: "Quem receber vê e pode guardar uma cópia no próprio livro." },
  { id: "view", label: "Só para ver", hint: "Página pública para ler a receita, sem botão de salvar." },
];

const repository = () => getRepository() as unknown as ShareableRepository;

interface Props {
  recipe: Recipe;
  /** Sem estas duas, a janela tem o próprio botão; com elas, quem chama controla. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ShareRecipeDialog({ recipe, open: controlled, onOpenChange }: Props) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlled ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const [mode, setMode] = useState<ShareMode>("save");
  const [link, setLink] = useState("");
  // Resposta atrasada de um tipo não pode sobrescrever o outro.
  const request = useRef(0);
  const [failed, setFailed] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const canSendNatively = typeof navigator.share === "function";

  // Abrir a janela já deixa o link pronto, com a versão atual da receita.
  const prepareLink = useCallback(async () => {
    const current = ++request.current;
    setLink("");
    setQrCodeUrl("");
    setFailed(false);
    try {
      const shareId = await repository().shareRecipe(recipe.id, mode);
      if (current === request.current) setLink(createShareLink(shareId));
    } catch (error) {
      if (current !== request.current) return;
      setFailed(true);
      toast.error(error instanceof Error ? error.message : "Erro ao gerar link");
    }
  }, [recipe.id, mode]);

  useEffect(() => {
    if (open) void prepareLink();
  }, [open, prepareLink]);

  const handleSend = async () => {
    try {
      await navigator.share({ title: recipe.title, url: link });
    } catch (error) {
      // AbortError: a pessoa fechou a folha de compartilhamento.
      if ((error as Error).name !== "AbortError") toast.error("Não foi possível enviar");
    }
  };

  const handleCopy = async () => {
    try {
      await copyShareLinkToClipboard(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Erro ao copiar link");
    }
  };

  const handleDisable = async () => {
    try {
      await repository().unshareRecipe(recipe.id);
      setOpen(false);
      toast.success("Links desativados");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao desativar link");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlled === undefined && (
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2" aria-label="Compartilhar">
            <Share2 className="h-4 w-4" />
            <span className="hidden sm:inline">Compartilhar</span>
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Compartilhar "{recipe.title}"</DialogTitle>
          <DialogDescription>{MODES.find((item) => item.id === mode)!.hint}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo de link">
          {MODES.map((item) => (
            <Button
              key={item.id}
              variant={mode === item.id ? "default" : "outline"}
              aria-pressed={mode === item.id}
              onClick={() => setMode(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>

        {failed ? (
          <Button onClick={() => void prepareLink()}>Tentar de novo</Button>
        ) : !link ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input value={link} readOnly aria-label="Link da receita" className="text-sm" />
              <Button variant="outline" className="shrink-0 gap-2" onClick={() => void handleCopy()}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copiado!" : "Copiar"}
              </Button>
            </div>

            {canSendNatively ? (
              <Button className="w-full gap-2" onClick={() => void handleSend()}>
                <Send className="h-4 w-4" />
                Enviar
              </Button>
            ) : (
              <Button className="w-full gap-2" onClick={() => shareViaWhatsApp(recipe.title, link)}>
                <MessageCircle className="h-4 w-4" />
                Enviar pelo WhatsApp
              </Button>
            )}

            {qrCodeUrl ? (
              <div className="flex justify-center rounded-2xl bg-white p-4">
                <img src={qrCodeUrl} alt={`QR code de ${recipe.title}`} className="h-48 w-48" />
              </div>
            ) : (
              <Button
                variant="ghost"
                className="w-full gap-2"
                onClick={async () => setQrCodeUrl(await generateShareQRCode(link))}
              >
                <QrCode className="h-4 w-4" />
                Mostrar QR code
              </Button>
            )}
          </div>
        )}

        {link && (
          <Button
            variant="link"
            size="sm"
            className="text-muted-foreground"
            onClick={() => void handleDisable()}
          >
            Desativar links desta receita
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}

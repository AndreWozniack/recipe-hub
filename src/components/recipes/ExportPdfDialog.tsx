import { ReactNode, useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { exportRecipesToPDF } from "@/lib/exportPDF";
import { DEFAULT_PDF_OPTIONS, PdfOptions } from "@/lib/pdf/options";
import { Recipe } from "@/types/recipe";

const LABELS: Record<keyof PdfOptions, string> = {
  cover: "Capa e índice",
  photo: "Fotos",
  notes: "Minhas notas e tags",
  largeText: "Letra grande (para ler na cozinha)",
};

interface Props {
  recipes: Recipe[];
  title: string;
  /** Botão que abre a janela; dispensável quando `open` é controlado. */
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ExportPdfDialog({ recipes, title, trigger, open, onOpenChange }: Props) {
  const [ownOpen, setOwnOpen] = useState(false);
  const [options, setOptions] = useState(DEFAULT_PDF_OPTIONS);
  const [busy, setBusy] = useState(false);
  const setOpen = onOpenChange ?? setOwnOpen;

  const keys = (Object.keys(LABELS) as (keyof PdfOptions)[]).filter((key) => key !== "cover" || recipes.length > 1);

  const handleExport = async () => {
    setBusy(true);
    try {
      const { missingPhotos } = await exportRecipesToPDF(recipes, title, options);
      if (missingPhotos) {
        toast.warning(
          missingPhotos === 1
            ? "PDF gerado, mas uma foto ficou de fora: o site de origem não permite copiar."
            : `PDF gerado, mas ${missingPhotos} fotos ficaram de fora: os sites de origem não permitem copiar.`,
        );
      } else {
        toast.success("PDF gerado!");
      }
      setOpen(false);
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open ?? ownOpen} onOpenChange={(next) => !busy && setOpen(next)}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Exportar em PDF</DialogTitle>
          <DialogDescription>
            {recipes.length === 1 ? recipes[0].title : `${recipes.length} receitas`}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {keys.map((key) => (
            <label key={key} className="flex cursor-pointer items-center gap-3 text-sm">
              <Checkbox
                checked={options[key]}
                onCheckedChange={(checked) => setOptions((current) => ({ ...current, [key]: checked === true }))}
              />
              {LABELS[key]}
            </label>
          ))}
        </div>
        <Button className="gap-2" disabled={busy || recipes.length === 0} onClick={handleExport}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
          {busy ? "Gerando..." : "Baixar PDF"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

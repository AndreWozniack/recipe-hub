import { useEffect, useRef, useState } from "react";
import { RecipeImage } from "@/components/recipes/RecipeImage";
import { Camera, ImagePlus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { compressImage } from "@/lib/recipeImages";
import { toast } from "sonner";

export interface RecipeImageValue {
  /** URL já salva ou importada */
  url?: string;
  /** Foto nova, já comprimida, ainda não enviada */
  blob?: Blob;
}

interface Props {
  value: RecipeImageValue;
  onChange: (value: RecipeImageValue) => void;
  disabled?: boolean;
}

export function RecipeImageField({ value, onChange, disabled }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>();
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    if (!value.blob) {
      setPreviewUrl(undefined);
      return;
    }
    const objectUrl = URL.createObjectURL(value.blob);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [value.blob]);

  useEffect(() => setBroken(false), [value.url]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    try {
      onChange({ blob: await compressImage(file) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao processar a foto.");
    } finally {
      setProcessing(false);
    }
  };

  const shown = previewUrl ?? (broken ? undefined : value.url);

  return (
    <div className="space-y-3 rounded-2xl bg-card p-6 shadow-card">
      <Label>Foto da receita</Label>

      {shown ? (
        <div className="relative overflow-hidden rounded-xl bg-secondary">
          <RecipeImage
            src={shown}
            alt="Foto da receita"
            className="h-56 w-full object-cover"
            onError={() => setBroken(true)}
          />
          <button
            type="button"
            onClick={() => onChange({})}
            disabled={disabled}
            aria-label="Remover foto"
            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-background/90 backdrop-blur-sm hover:bg-destructive hover:text-destructive-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {broken
            ? "Não foi possível carregar a foto importada. Envie uma foto sua."
            : "Adicione uma foto para reconhecer a receita mais rápido."}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={disabled || processing}
          onClick={() => cameraRef.current?.click()}
        >
          {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          Tirar foto
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={disabled || processing}
          onClick={() => galleryRef.current?.click()}
        >
          <ImagePlus className="h-4 w-4" />
          {shown ? "Trocar foto" : "Escolher da galeria"}
        </Button>
      </div>

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

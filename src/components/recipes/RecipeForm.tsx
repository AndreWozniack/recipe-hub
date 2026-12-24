import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Trash2, ArrowLeft, Sparkles, Save, Loader2, GripVertical, AlignLeft, ListOrdered } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SectionBlocks } from "./SectionBlocks";
import { Block, fromBlocks, toBlocks } from "@/lib/sections";
import { CategoryFilter } from "./CategoryFilter";
import { RecipeImageField, RecipeImageValue } from "./RecipeImageField";
import {
  mirrorRemoteImage,
  uploadRecipeImage,
} from "@/lib/recipeImages";
import { ImportRecipeDialog } from "./ImportRecipeDialog";
import {
  Category,
  Difficulty,
  Ingredient,
  Recipe,
  DIFFICULTY_LABELS,
} from "@/types/recipe";
import { convertTextToSteps } from "@/lib/recipeAI";
import { parseTags } from "@/lib/recipeSearch";
import { toast } from "sonner";

type RecipeDraft = Omit<Recipe, "id" | "createdAt">;

interface ImportedRecipe {
  title?: string;
  description?: string;
  categories?: Category[];
  ingredients?: Ingredient[];
  steps?: string[];
  stepSections?: string[];
  instructions?: string;
  prepTime?: number | string;
  servings?: number | string;
  difficulty?: Difficulty;
  imageUrl?: string;
}

interface RecipeFormProps {
  mode?: "create" | "edit";
  initialRecipe?: Partial<RecipeDraft>;
  onSubmit: (recipe: RecipeDraft) => Promise<void> | void;
  onCancel?: () => void;
  submittingLabel?: string;
}

const emptyIngredient = (): Ingredient => ({
  id: crypto.randomUUID(),
  name: "",
  quantity: "",
  unit: "",
});

interface StepDraft {
  id: string;
  text: string;
}

const stepDraft = (text = ""): StepDraft => ({ id: crypto.randomUUID(), text });

const ingredientBlocks = (ingredients: Ingredient[] = []) =>
  toBlocks(
    ingredients.map((ingredient) => ({ ...ingredient, id: ingredient.id || crypto.randomUUID() })),
    (ingredient) => ingredient.section,
    emptyIngredient,
  );

const stepBlocks = (steps: string[], sections?: string[]) =>
  toBlocks(steps.map(stepDraft), (_, i) => sections?.[i], stepDraft);

function splitInstructionsToSteps(instructions: string): string[] {
  const lines = instructions.split("\n").map((l) => l.trim()).filter(Boolean);
  const numbered = lines.filter((l) => /^\d+[.)]\s/.test(l));
  if (numbered.length >= 2) {
    return numbered.map((l) => l.replace(/^\d+[.)]\s+/, ""));
  }
  if (lines.length >= 2) return lines;
  // Split by sentence boundary as last resort
  const sentences = instructions.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú])/);
  return sentences.map((s) => s.trim()).filter(Boolean);
}

export function RecipeForm({
  mode = "create",
  initialRecipe,
  onSubmit,
  onCancel,
  submittingLabel,
}: RecipeFormProps) {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [ingredients, setIngredients] = useState<Block<Ingredient>[]>(() => ingredientBlocks());
  const [steps, setSteps] = useState<Block<StepDraft>[]>(() => stepBlocks([]));
  const [textMode, setTextMode] = useState(false);
  const [rawText, setRawText] = useState("");
  const [convertingToSteps, setConvertingToSteps] = useState(false);
  const [prepTime, setPrepTime] = useState("");
  const [servings, setServings] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [tagsText, setTagsText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [image, setImage] = useState<RecipeImageValue>({});

  useEffect(() => {
    setTitle(initialRecipe?.title || "");
    setDescription(initialRecipe?.description || "");
    setCategories(initialRecipe?.categories || []);
    setPrepTime(initialRecipe?.prepTime?.toString() || "");
    setServings(initialRecipe?.servings?.toString() || "");
    setDifficulty(initialRecipe?.difficulty || "");
    setIsFavorite(initialRecipe?.isFavorite || false);
    setTagsText((initialRecipe?.tags ?? []).join(", "));
    setImage({ url: initialRecipe?.imageUrl });
    setIngredients(ingredientBlocks(initialRecipe?.ingredients));
    setSteps(
      initialRecipe?.steps?.length
        ? stepBlocks(initialRecipe.steps, initialRecipe.stepSections)
        : stepBlocks(splitInstructionsToSteps(initialRecipe?.instructions ?? "")),
    );
  }, [initialRecipe]);

  const handleToggleCategory = (category: Category) => {
    setCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category],
    );
  };

  const handleRecipeImported = (importedRecipe: ImportedRecipe) => {
    setTitle(importedRecipe.title || "");
    setDescription(importedRecipe.description || "");
    setCategories(importedRecipe.categories || []);
    setPrepTime(importedRecipe.prepTime?.toString() || "");
    setServings(importedRecipe.servings?.toString() || "");
    setDifficulty(importedRecipe.difficulty || "");
    setImage((prev) => (prev.blob ? prev : { url: importedRecipe.imageUrl }));

    if (importedRecipe.steps?.length) {
      setSteps(stepBlocks(importedRecipe.steps, importedRecipe.stepSections));
    } else if (importedRecipe.instructions) {
      setSteps(stepBlocks(splitInstructionsToSteps(importedRecipe.instructions)));
    }

    if (importedRecipe.ingredients?.length) {
      setIngredients(ingredientBlocks(importedRecipe.ingredients));
    }

    toast.success("Receita importada com sucesso!");
  };

  const allSteps = () => steps.flatMap((block) => block.items.map((step) => step.text));
  const hasStepDivisions = steps.length > 1 || steps[0].name !== "";

  const handleSwitchToTextMode = () => {
    const filled = allSteps().filter((s) => s.trim());
    if (filled.length > 0) {
      setRawText(filled.map((s, i) => `${i + 1}. ${s}`).join("\n"));
    }
    setTextMode(true);
  };

  const handleSwitchToStepsMode = () => {
    if (rawText.trim() && allSteps().every((s) => !s.trim())) {
      setSteps(stepBlocks(splitInstructionsToSteps(rawText)));
    }
    setTextMode(false);
  };

  const handleConvertToSteps = async () => {
    if (!rawText.trim()) {
      toast.error("Digite o modo de preparo antes de converter.");
      return;
    }
    setConvertingToSteps(true);
    try {
      const converted = await convertTextToSteps(rawText);
      if (converted.length === 0) {
        toast.error("A IA não conseguiu identificar os passos. Tente novamente.");
        return;
      }
      setSteps(stepBlocks(converted));
      setTextMode(false);
      toast.success(`${converted.length} passos identificados!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao converter. Tente novamente.");
    } finally {
      setConvertingToSteps(false);
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
      return;
    }
    navigate(-1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validIngredients = fromBlocks(ingredients, (i) => Boolean(i.name.trim())).map(
      ({ item: { section: _, ...ingredient }, section }) => ({
        ...ingredient,
        name: ingredient.name.trim(),
        quantity: ingredient.quantity.trim(),
        unit: ingredient.unit.trim(),
        // Sem chave vazia: o banco não aceita undefined dentro de listas.
        ...(section && { section }),
      }),
    );

    if (!title.trim()) {
      toast.error("Por favor, adicione um título para a receita.");
      return;
    }

    if (validIngredients.length === 0) {
      toast.error("Por favor, adicione pelo menos um ingrediente.");
      return;
    }

    const filledSteps = fromBlocks(steps, (step) => Boolean(step.text.trim()));
    const validSteps = filledSteps.map(({ item }) => item.text.trim());
    if (validSteps.length === 0) {
      toast.error("Por favor, adicione o modo de preparo.");
      return;
    }

    setIsSubmitting(true);

    try {
      let imageUrl = image.url;
      if (image.blob) {
        imageUrl = await uploadRecipeImage(image.blob);
      } else if (imageUrl) {
        imageUrl = await mirrorRemoteImage(imageUrl);
      }

      await onSubmit({
        title: title.trim(),
        description: description.trim() || undefined,
        categories,
        ingredients: validIngredients,
        steps: validSteps,
        // Lista vazia apaga as divisões que a receita tinha.
        stepSections: filledSteps.some((step) => step.section)
          ? filledSteps.map((step) => step.section)
          : [],
        instructions: validSteps.join("\n"),
        prepTime: prepTime ? Number.parseInt(prepTime, 10) : undefined,
        servings: servings ? Number.parseInt(servings, 10) : undefined,
        difficulty: difficulty || undefined,
        isFavorite,
        imageUrl,
        tags: parseTags(tagsText),
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar receita. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEditMode = mode === "edit";
  const pageTitle = isEditMode ? "Editar Receita" : "Nova Receita";
  const pageDescription = isEditMode
    ? "Atualize os detalhes da receita"
    : "Adicione os detalhes da sua receita";
  const submitText = submittingLabel
    ? submittingLabel
    : isSubmitting
      ? isEditMode
        ? "Salvando..."
        : "Criando..."
      : isEditMode
        ? "Salvar Alterações"
        : "Salvar Receita";

  return (
    <motion.form
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      onSubmit={handleSubmit}
      className="mx-auto max-w-3xl space-y-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleCancel}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">
              {pageTitle}
            </h1>
            <p className="text-muted-foreground">{pageDescription}</p>
          </div>
        </div>
        {!isEditMode && <ImportRecipeDialog onRecipeImported={handleRecipeImported} />}
      </div>

      <RecipeImageField value={image} onChange={setImage} disabled={isSubmitting} />

      <div className="space-y-4 rounded-2xl bg-card p-6 shadow-card">
        <div className="space-y-2">
          <Label htmlFor="title">Título *</Label>
          <Input
            id="title"
            placeholder="Ex: Risoto de Cogumelos"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Descrição</Label>
          <Textarea
            id="description"
            placeholder="Uma breve descrição da receita..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
          />
        </div>
      </div>

      <div className="space-y-4 rounded-2xl bg-card p-6 shadow-card">
        <Label>Categorias</Label>
        <CategoryFilter
          selectedCategories={categories}
          onToggleCategory={handleToggleCategory}
        />
      </div>

      <div className="space-y-4 rounded-2xl bg-card p-6 shadow-card">
        <Label>Ingredientes *</Label>
        <SectionBlocks
          blocks={ingredients}
          onChange={setIngredients}
          empty={emptyIngredient}
          addLabel="Adicionar ingrediente"
          namePlaceholder="Nome da divisão (ex: Para a farofa)"
          renderRow={(ingredient, _, { update, remove, canRemove }) => (
            <div className="grid gap-2 sm:grid-cols-[1fr_90px_120px_48px]">
              <Input
                placeholder="Ingrediente"
                value={ingredient.name}
                onChange={(e) => {
                  // Outro nome, talvez outro item de compra.
                  const { item: _, ...rest } = ingredient;
                  update({ ...rest, name: e.target.value });
                }}
              />
              <Input
                placeholder="Qtd"
                value={ingredient.quantity}
                onChange={(e) => update({ ...ingredient, quantity: e.target.value })}
              />
              <Input
                placeholder="Unidade"
                value={ingredient.unit}
                onChange={(e) => update({ ...ingredient, unit: e.target.value })}
              />
              <Button type="button" variant="ghost" size="icon" onClick={remove} disabled={!canRemove}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        />
      </div>

      {/* Instructions / Steps section */}
      <div className="space-y-4 rounded-2xl bg-card p-6 shadow-card">
        <div className="flex items-center justify-between">
          <Label>Modo de Preparo *</Label>
          {!hasStepDivisions && (
            <button
              type="button"
              onClick={textMode ? handleSwitchToStepsMode : handleSwitchToTextMode}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {textMode ? (
                <>
                  <ListOrdered className="h-3.5 w-3.5" />
                  Modo por passos
                </>
              ) : (
                <>
                  <AlignLeft className="h-3.5 w-3.5" />
                  Escrever como texto
                </>
              )}
            </button>
          )}
        </div>

        {textMode ? (
          <div className="space-y-3">
            <Textarea
              placeholder="Descreva o modo de preparo em texto livre..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={8}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleConvertToSteps}
              disabled={convertingToSteps || !rawText.trim()}
              className="gap-2"
            >
              {convertingToSteps ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {convertingToSteps ? "Convertendo..." : "Converter em passos com IA"}
            </Button>
          </div>
        ) : (
          <SectionBlocks
            blocks={steps}
            onChange={setSteps}
            empty={stepDraft}
            addLabel="Adicionar passo"
            namePlaceholder="Nome da etapa (ex: Primeira etapa do forno)"
            renderRow={(step, index, { update, remove, canRemove }) => (
              <div className="flex gap-2 items-start">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-semibold mt-1">
                  {index + 1}
                </div>
                <Textarea
                  placeholder={`Passo ${index + 1}...`}
                  value={step.text}
                  onChange={(e) => update({ ...step, text: e.target.value })}
                  rows={2}
                  className="flex-1 resize-none"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={remove}
                  disabled={!canRemove}
                  className="mt-1 shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )}
          />
        )}
      </div>

      <div className="grid gap-4 rounded-2xl bg-card p-6 shadow-card sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="prepTime">Tempo de Preparo (min)</Label>
          <Input
            id="prepTime"
            type="number"
            placeholder="45"
            value={prepTime}
            onChange={(e) => setPrepTime(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="servings">Porções</Label>
          <Input
            id="servings"
            type="number"
            placeholder="4"
            value={servings}
            onChange={(e) => setServings(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="difficulty">Dificuldade</Label>
          <Select
            value={difficulty}
            onValueChange={(value) => setDifficulty(value as Difficulty)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(DIFFICULTY_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2 rounded-2xl bg-card p-6 shadow-card">
        <Label htmlFor="tags">Tags</Label>
        <Input
          id="tags"
          placeholder="natal, sem glúten, marmita"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Separe por vírgula.</p>
      </div>

      <div className="flex items-center justify-between rounded-2xl bg-card p-6 shadow-card">
        <div className="flex items-center gap-3">
          <Sparkles className="h-5 w-5 text-primary" />
          <div>
            <p className="font-medium text-foreground">Receita Favorita</p>
            <p className="text-sm text-muted-foreground">
              Marque para destacar esta receita
            </p>
          </div>
        </div>
        <Switch checked={isFavorite} onCheckedChange={setIsFavorite} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          variant="secondary"
          className="flex-1"
          onClick={handleCancel}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" className="flex-1 gap-2" disabled={isSubmitting}>
          {isEditMode ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {submitText}
        </Button>
      </div>
    </motion.form>
  );
}

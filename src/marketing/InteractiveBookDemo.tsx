import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Minus,
  Plus,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { scaleIngredientQuantity } from "@/lib/recipeCooking";
import { cn } from "@/lib/utils";
import type { Ingredient } from "@/types/recipe";
import { DEMO_RECIPES } from "./demoRecipes";

const MIN_SERVINGS = 1;
const MAX_SERVINGS = 30;
const FAMILY_MEMBERS = ["VL", "MA", "AW"];
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

function groupBySection(ingredients: Ingredient[]) {
  const groups: Array<{ section: string; items: Ingredient[] }> = [];
  for (const ingredient of ingredients) {
    const label = ingredient.section || "Ingredientes";
    const last = groups[groups.length - 1];
    if (last && last.section === label) {
      last.items.push(ingredient);
    } else {
      groups.push({ section: label, items: [ingredient] });
    }
  }
  return groups;
}

export function InteractiveBookDemo() {
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [customServings, setCustomServings] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const recipe = DEMO_RECIPES[activeIndex];
  const servings = customServings ?? recipe.servings;
  const multiplier = servings / recipe.servings;
  const isScaled = servings !== recipe.servings;
  const ingredientGroups = groupBySection(recipe.ingredients);

  const selectRecipe = (index: number, forcedDirection?: number) => {
    if (index === activeIndex) return;
    setDirection(forcedDirection ?? (index > activeIndex ? 1 : -1));
    setActiveIndex(index);
    setCustomServings(null);
    setCopied(false);
  };

  const changeServings = (delta: number) => {
    const next = Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, servings + delta));
    setCustomServings(next === recipe.servings ? null : next);
  };

  const handleCopyExample = () => {
    const exampleUrl = `https://receitas.wozniack.com.br/compartilhar/exemplo-${recipe.id}`;
    try {
      const write = navigator.clipboard?.writeText;
      if (typeof write === "function") {
        void Promise.resolve(write.call(navigator.clipboard, exampleUrl)).catch(() => {});
      }
    } catch {
      // Clipboard indisponível; o feedback local continua mostrando o comportamento de exemplo.
    }
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 2600);
  };

  return (
    <div
      className="book-settle min-w-0 rounded-2xl bg-desk p-3 shadow-card sm:p-5"
      aria-label="Prévia interativa do livro de receitas da família"
    >
      {/* Topo do livro colaborativo */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background text-primary shadow-sm">
            <BookOpen className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-foreground sm:text-base">
              Receitas da Família
            </p>
            <div className="flex items-center gap-2">
              <div className="flex -space-x-1" aria-hidden>
                {FAMILY_MEMBERS.map((initials) => (
                  <span
                    key={initials}
                    className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-desk bg-card text-[10px] font-semibold leading-none text-foreground"
                  >
                    {initials}
                  </span>
                ))}
                <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-desk bg-primary text-[10px] font-semibold leading-none text-primary-foreground">
                  +3
                </span>
              </div>
              <span className="text-xs text-muted-foreground">6 membros</span>
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant={shareOpen ? "default" : "outline"}
          size="sm"
          className={cn(
            "press-scale shrink-0 gap-1.5 rounded-full bg-background hover:bg-card",
            shareOpen && "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
          )}
          aria-expanded={shareOpen}
          onClick={() => {
            setShareOpen((open) => !open);
            setCopied(false);
          }}
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden />
          Compartilhar
        </Button>
      </div>

      {/* Prévia ilustrativa de compartilhamento */}
      <AnimatePresence initial={false}>
        {shareOpen && (
          <motion.div
            key="share-panel"
            style={{ transformOrigin: "top right" }}
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: "translateY(-4px) scale(0.97)" }
            }
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: "translateY(-4px) scale(0.97)" }
            }
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="mb-3 rounded-xl bg-card p-4 shadow-sm"
          >
            <p className="text-sm font-medium text-foreground">
              Envie para a família sem complicação
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Quando você manda uma receita por link no WhatsApp, qualquer pessoa abre a página completa sem precisar de conta. Para editar e adicionar pratos juntos, é só convidar para o livro.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-background px-3 py-2 ring-1 ring-border">
              <span className="min-w-0 flex-1 truncate text-xs text-foreground">
                receitas.wozniack.com.br/compartilhar/exemplo-{recipe.id}
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="press-scale h-7 shrink-0 gap-1.5 px-2.5 text-xs"
                onClick={handleCopyExample}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-accent" aria-hidden />
                    Link de exemplo copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden />
                    Copiar exemplo
                  </>
                )}
              </Button>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">Prévia ilustrativa</span>
              <Link
                to="/auth"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Criar meu livro para compartilhar
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Marcadores de receita com pílula deslizante */}
      <div
        role="tablist"
        aria-label="Receitas de exemplo"
        className="flex flex-wrap gap-1.5 px-1 pb-2.5"
      >
        {DEMO_RECIPES.map((item, index) => {
          const active = index === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectRecipe(index)}
              className={cn(
                "press-scale relative rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:bg-background/50 hover:text-foreground",
              )}
            >
              {active && (
                <motion.span
                  layoutId="demo-book-tab"
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", duration: 0.35, bounce: 0.15 }
                  }
                  className="absolute inset-0 rounded-full bg-background shadow-sm"
                  aria-hidden
                />
              )}
              <span className="relative z-10">{item.tabLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Folha do livro */}
      <article className="reader-sheet relative min-w-0 overflow-hidden px-4 pb-5 pt-5 sm:px-7 sm:pt-7">
        {/* Fita marcadora discreta no topo direito da folha */}
        <span
          aria-hidden
          className="pointer-events-none absolute right-6 top-0 h-5 w-3 rounded-b-[2px] bg-primary/85 shadow-sm"
        />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={recipe.id}
            style={{ transformOrigin: "left center" }}
            initial={
              reduceMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    transform: `perspective(1600px) rotateY(${direction * 10}deg)`,
                  }
            }
            animate={{
              opacity: 1,
              transform: "perspective(1600px) rotateY(0deg)",
            }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    transform: `perspective(1600px) rotateY(${direction * -8}deg)`,
                  }
            }
            transition={{ duration: 0.23, ease: EASE_OUT }}
          >
            <div className="pr-6">
              <h3 className="font-display text-2xl font-bold leading-tight text-foreground">
                {recipe.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {recipe.note}
              </p>
            </div>

            {/* Barra de tempo e ajuste de porções */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-border/70 pb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground">
                <Clock className="h-3.5 w-3.5" aria-hidden />
                {recipe.prepTime} min
              </span>

              <div className="inline-flex items-center gap-1 rounded-full bg-secondary p-1 text-xs font-medium text-foreground">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="press-scale h-6 w-6 rounded-full"
                  aria-label="Diminuir porções"
                  disabled={servings <= MIN_SERVINGS}
                  onClick={() => changeServings(-1)}
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden />
                </Button>
                <span className="min-w-[4.75rem] text-center tabular-nums">
                  {servings} {servings === 1 ? "porção" : "porções"}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="press-scale h-6 w-6 rounded-full"
                  aria-label="Aumentar porções"
                  disabled={servings >= MAX_SERVINGS}
                  onClick={() => changeServings(1)}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </div>

              <button
                type="button"
                onClick={() => setCustomServings(servings === 12 ? null : 12)}
                className={cn(
                  "press-scale rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  servings === 12
                    ? "bg-primary/10 text-primary ring-primary/35"
                    : "bg-card text-foreground ring-border hover:bg-secondary",
                )}
              >
                {servings === 12
                  ? `Voltar para ${recipe.servings} porções`
                  : "Testar para 12 pessoas"}
              </button>

              {isScaled && (
                <motion.span
                  key={servings}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: "scale(0.96)" }}
                  animate={{ opacity: 1, transform: "scale(1)" }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  className="text-xs font-medium text-accent"
                >
                  Ajustada ao vivo
                </motion.span>
              )}
            </div>

            {/* Ingredientes e preparo */}
            <div className="mt-5 grid gap-5 sm:grid-cols-[0.95fr_1.05fr]">
              <div className="min-w-0">
                <h4 className="font-display text-base font-semibold text-foreground">
                  Ingredientes
                </h4>
                <div className="mt-3 space-y-3">
                  {ingredientGroups.map((group) => (
                    <div key={group.section}>
                      <p className="text-xs font-semibold text-primary">{group.section}</p>
                      <ul className="mt-1.5 space-y-1.5 text-sm text-foreground">
                        {group.items.map((ingredient) => {
                          const scaledQty = scaleIngredientQuantity(ingredient.quantity, multiplier);
                          const measure = [scaledQty, ingredient.unit].filter(Boolean).join(" ");
                          return (
                            <li key={ingredient.id} className="flex items-start gap-2 leading-snug">
                              <span
                                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                                aria-hidden
                              />
                              <span>
                                <strong
                                  className={cn(
                                    "inline-block tabular-nums transition-colors duration-150",
                                    isScaled ? "font-semibold text-primary" : "font-semibold",
                                  )}
                                >
                                  {measure}
                                </strong>{" "}
                                {ingredient.name}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              <div className="min-w-0">
                <h4 className="font-display text-base font-semibold text-foreground">
                  Modo de preparo
                </h4>
                <ol className="mt-3 space-y-3">
                  {recipe.steps.map((step, index) => (
                    <li key={step} className="flex gap-2.5 text-sm leading-relaxed text-foreground">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Rodapé estilo livro */}
        <div className="mt-6 flex items-center justify-between border-t border-border/70 pt-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="press-scale h-8 w-8"
            aria-label="Receita anterior"
            onClick={() =>
              selectRecipe((activeIndex - 1 + DEMO_RECIPES.length) % DEMO_RECIPES.length, -1)
            }
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </Button>
          <p className="font-display text-xs text-muted-foreground tabular-nums">
            – Página {activeIndex + 1} de {DEMO_RECIPES.length} –
          </p>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="press-scale h-8 w-8"
            aria-label="Próxima receita"
            onClick={() => selectRecipe((activeIndex + 1) % DEMO_RECIPES.length, 1)}
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </article>
    </div>
  );
}

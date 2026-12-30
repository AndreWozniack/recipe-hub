import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Home, ShoppingCart, Users } from "lucide-react";
import { scaleIngredientQuantity } from "@/lib/recipeCooking";
import { aggregateIngredients, groupByAisle } from "@/lib/shoppingAggregate";
import { cn } from "@/lib/utils";
import { DEMO_RECIPES, PANTRY_SAMPLE } from "./demoRecipes";

const GUEST_OPTIONS = [6, 12, 20] as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function FamilyMealDemo() {
  const reduceMotion = useReducedMotion();
  const [guests, setGuests] = useState<number>(12);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    DEMO_RECIPES.map((recipe) => recipe.id),
  );
  const [checkedRows, setCheckedRows] = useState<Set<string>>(() => new Set());

  const { groups, totalItems } = useMemo(() => {
    const selectedRecipes = DEMO_RECIPES.filter((recipe) => selectedIds.includes(recipe.id));
    const scaledIngredients = selectedRecipes.flatMap((recipe) => {
      const multiplier = guests / recipe.servings;
      return recipe.ingredients.map((ingredient) => ({
        ...ingredient,
        quantity: scaleIngredientQuantity(ingredient.quantity, multiplier),
      }));
    });
    const aggregated = aggregateIngredients(scaledIngredients);
    return {
      groups: groupByAisle(aggregated),
      totalItems: aggregated.length,
    };
  }, [guests, selectedIds]);

  const toggleRecipe = (id: string) => {
    setSelectedIds((current) => {
      if (current.includes(id)) {
        if (current.length === 1) return current;
        return current.filter((item) => item !== id);
      }
      return [...current, id];
    });
  };

  const toggleItem = (id: string) => {
    setCheckedRows((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
      {/* Seleção das receitas e convidados */}
      <div className="min-w-0 space-y-5 rounded-2xl bg-desk/55 p-5 sm:p-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Users className="h-4 w-4 text-primary" aria-hidden />
            Quantas pessoas na mesa?
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Quantidade de pessoas">
            {GUEST_OPTIONS.map((count) => {
              const active = guests === count;
              return (
                <button
                  key={count}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setGuests(count)}
                  className={cn(
                    "press-scale relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "text-primary-foreground"
                      : "bg-background text-foreground hover:bg-secondary",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="meal-guests-pill"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: "spring", duration: 0.32, bounce: 0.15 }
                      }
                      className="absolute inset-0 rounded-full bg-primary shadow-sm"
                      aria-hidden
                    />
                  )}
                  <span className="relative z-10">{count} pessoas</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-medium text-foreground">
            Receitas incluídas no almoço
          </p>
          <div className="space-y-2">
            {DEMO_RECIPES.map((recipe) => {
              const selected = selectedIds.includes(recipe.id);
              const isLastSelected = selected && selectedIds.length === 1;
              return (
                <button
                  key={recipe.id}
                  type="button"
                  aria-pressed={selected}
                  disabled={isLastSelected}
                  onClick={() => toggleRecipe(recipe.id)}
                  className={cn(
                    "press-scale flex w-full items-center gap-3 rounded-xl p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "bg-background shadow-sm ring-1 ring-primary/35"
                      : "bg-background/50 text-muted-foreground hover:bg-background/80",
                    isLastSelected && "cursor-not-allowed opacity-90",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card",
                    )}
                    aria-hidden
                  >
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-base font-semibold text-foreground">
                      {recipe.title}
                    </span>
                    <span className="block text-xs text-muted-foreground tabular-nums">
                      {recipe.author} · ajustada de {recipe.servings} para {guests} porções
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {selectedIds.length === 1 && (
            <p className="text-xs text-muted-foreground">
              Pelo menos uma receita fica marcada para montar a lista.
            </p>
          )}
        </div>

        <div className="flex items-start gap-2.5 border-t border-border/80 pt-4 text-xs leading-relaxed text-muted-foreground">
          <Home className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
          <p>
            Ficam de fora porque já têm na despensa:{" "}
            <span className="font-medium text-foreground">
              {PANTRY_SAMPLE.join(", ")}
            </span>
            .
          </p>
        </div>
      </div>

      {/* Lista única agrupada por corredor */}
      <div className="min-w-0 rounded-2xl bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <ShoppingCart className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h3 className="font-display text-xl font-semibold text-foreground">
                Lista única do mercado
              </h3>
              <p className="text-xs text-muted-foreground tabular-nums">
                {totalItems} {totalItems === 1 ? "item" : "itens"} somados para {guests} pessoas
              </p>
            </div>
          </div>
          <span className="text-xs text-muted-foreground">Toque para riscar</span>
        </div>

        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {groups.map((group) => (
              <motion.section
                key={group.aisle}
                aria-label={group.aisle}
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, transform: "translateY(6px)" }
                }
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: "scale(0.98)" }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="min-w-0 space-y-2"
              >
                <h4 className="border-b border-border/70 pb-1 text-xs font-semibold text-primary">
                  {group.aisle}
                </h4>
                <ul className="space-y-1">
                  <AnimatePresence initial={false}>
                    {group.items.map((row) => {
                      const checked = checkedRows.has(row.id);
                      const isMerged = !!row.details && row.details.length > 1;
                      const measure = [row.quantity, row.unit].filter(Boolean).join(" ");
                      return (
                        <motion.li
                          key={row.id}
                          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, transform: "translateY(4px)" }}
                          animate={{ opacity: 1, transform: "translateY(0px)" }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.16, ease: EASE_OUT }}
                        >
                          <button
                            type="button"
                            aria-pressed={checked}
                            onClick={() => toggleItem(row.id)}
                            className="press-scale flex w-full items-start gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span
                              className={cn(
                                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                                checked
                                  ? "border-accent bg-accent text-accent-foreground"
                                  : "border-input bg-background",
                              )}
                              aria-hidden
                            >
                              {checked && <Check className="h-3 w-3" />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                <span
                                  className={cn(
                                    "inline-flex flex-wrap items-center gap-1.5 text-sm font-medium",
                                    checked
                                      ? "text-muted-foreground line-through"
                                      : "text-foreground",
                                  )}
                                >
                                  <span>{row.name}</span>
                                  {isMerged && !checked && (
                                    <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[11px] font-medium leading-none text-accent">
                                      Somado
                                    </span>
                                  )}
                                </span>
                                <span
                                  className={cn(
                                    "text-xs font-semibold tabular-nums",
                                    checked ? "text-muted-foreground line-through" : "text-foreground",
                                  )}
                                >
                                  {measure}
                                </span>
                              </span>
                              {row.details && row.details.length > 0 && (
                                <span className="block truncate text-xs text-muted-foreground">
                                  {row.details.join(" + ")}
                                </span>
                              )}
                            </span>
                          </button>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              </motion.section>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

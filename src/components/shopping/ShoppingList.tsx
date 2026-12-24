import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Trash2,
  Copy,
  Check,
  ArrowLeft,
  X,
  Plus,
  MessageCircle,
  Home,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { groupByAisle } from "@/lib/shoppingAggregate";
import { needsOrganizing } from "@/lib/organizeIngredients";
import { splitByPantry } from "@/lib/mealPlan";
import { Checkbox } from "@/components/ui/checkbox";
import { useRecipes } from "@/contexts/RecipeContext";
import { toast } from "sonner";

export function ShoppingList() {
  const navigate = useNavigate();
  const {
    loading,
    error,
    shoppingList,
    removeFromShoppingList,
    clearShoppingList,
    getShoppingListIngredients,
    extraItems,
    addExtraItem,
    removeExtraItem,
    pantry,
    addPantryItem,
    removePantryItem,
    recipes,
    organizeSavedIngredients,
  } = useRecipes();
  const [organizing, setOrganizing] = useState(false);
  const unorganized = needsOrganizing(recipes).length;

  const handleOrganize = async () => {
    setOrganizing(true);
    try {
      const count = await organizeSavedIngredients();
      toast.success(count === 1 ? "1 receita organizada" : `${count} receitas organizadas`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao organizar ingredientes");
    } finally {
      setOrganizing(false);
    }
  };
  const [newItem, setNewItem] = useState("");

  const [checkedItems, setCheckedItems] = useState<Set<string>>(() => {
    const storedItems = localStorage.getItem("shopping-list-checked-items");
    if (!storedItems) {
      return new Set();
    }

    try {
      return new Set(JSON.parse(storedItems) as string[]);
    } catch {
      return new Set();
    }
  });
  const ingredients = useMemo(
    () => splitByPantry(getShoppingListIngredients(), pantry).needed,
    [getShoppingListIngredients, pantry],
  );

  const groups = useMemo(() => groupByAisle(ingredients), [ingredients]);
  const totalItems = ingredients.length + extraItems.length;

  const handleAddExtra = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const text = newItem.trim();
    if (!text) return;
    setNewItem("");
    try {
      await addExtraItem(text);
    } catch (err) {
      setNewItem(text);
      toast.error(err instanceof Error ? err.message : "Erro ao adicionar item");
    }
  };

  const addItemForm = (
    <form onSubmit={handleAddExtra} className="flex gap-2">
      <Input
        value={newItem}
        onChange={(e) => setNewItem(e.target.value)}
        placeholder="Adicionar item avulso (ex: papel toalha)"
        aria-label="Adicionar item avulso"
      />
      <Button type="submit" size="icon" disabled={!newItem.trim()} aria-label="Adicionar">
        <Plus className="h-4 w-4" />
      </Button>
    </form>
  );

  useEffect(() => {
    localStorage.setItem(
      "shopping-list-checked-items",
      JSON.stringify(Array.from(checkedItems)),
    );
  }, [checkedItems]);

  useEffect(() => {
    const validIds = new Set([
      ...ingredients.map((ingredient) => ingredient.id),
      ...extraItems.map((item) => `extra-${item.id}`),
    ]);
    setCheckedItems((current) => {
      const next = new Set(
        Array.from(current).filter((itemId) => validIds.has(itemId)),
      );
      return next.size === current.size ? current : next;
    });
  }, [ingredients, extraItems]);

  const handleToggleItem = (id: string) => {
    setCheckedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const buildListText = () =>
    [
      ...groups.flatMap(({ aisle, items }) => [
        `${aisle}:`,
        ...items.map(
          (ing) =>
            `- ${[ing.quantity, ing.unit, ing.name].filter(Boolean).join(" ").trim()}`,
        ),
      ]),
      ...(extraItems.length ? ["Outros itens:", ...extraItems.map((i) => `- ${i.text}`)] : []),
    ].join("\n");

  const handleWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildListText())}`, "_blank", "noopener");
  };

  const handleCopyList = async () => {
    await navigator.clipboard.writeText(buildListText());
    toast.success("Lista copiada para a área de transferência!");
  };

  const handleClearList = async () => {
    if (confirm("Tem certeza que deseja limpar toda a lista de compras?")) {
      await clearShoppingList();
      setCheckedItems(new Set());
      toast.success("Lista de compras limpa!");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center">
        <h2 className="font-display text-2xl font-semibold text-foreground">
          Falha ao carregar a lista
        </h2>
        <p className="mt-2 text-muted-foreground">{error.message}</p>
      </div>
    );
  }

  if (shoppingList.length === 0 && extraItems.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center"
      >
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary">
          <ShoppingCart className="h-10 w-10 text-muted-foreground" />
        </div>
        <h2 className="mt-6 font-display text-2xl font-semibold text-foreground">
          Lista de Compras Vazia
        </h2>
        <p className="mt-2 max-w-sm text-muted-foreground">
          Adicione receitas à sua lista de compras para gerar uma lista
          unificada de ingredientes.
        </p>
        <Button className="mt-6 gap-2" onClick={() => navigate("/")}>
          <Plus className="h-4 w-4" />
          Explorar Receitas
        </Button>
        <div className="mt-6 w-full max-w-sm">{addItemForm}</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="mx-auto max-w-2xl space-y-6"
    >
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="font-display text-3xl font-bold text-foreground">
            Lista de Compras
          </h1>
          <p className="text-muted-foreground">
            {shoppingList.length} receita{shoppingList.length !== 1 && "s"} •{" "}
            {totalItems} ite{totalItems !== 1 ? "ns" : "m"}
          </p>
        </div>
      </div>

      {/* Selected Recipes */}
      <div className="rounded-2xl bg-card p-6 shadow-card">
        <h2 className="font-display text-lg font-semibold text-foreground">
          Receitas Selecionadas
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <AnimatePresence mode="popLayout">
            {shoppingList.map((item) => (
              <motion.div
                key={item.recipeId}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm"
              >
                <span>
                  {item.recipeName}
                  {(item.times ?? 1) > 1 && ` ×${item.times}`}
                </span>
                <button
                  onClick={() => void removeFromShoppingList(item.recipeId)}
                  className="rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Ingredients List */}
      <div className="rounded-2xl bg-card p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Lista Unificada
          </h2>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopyList}
              className="gap-2"
            >
              <Copy className="h-4 w-4" />
              Copiar
            </Button>
            <Button variant="ghost" size="sm" onClick={handleWhatsApp} className="gap-2">
              <MessageCircle className="h-4 w-4" />
              <span className="hidden sm:inline">WhatsApp</span>
              <span className="sr-only sm:hidden">WhatsApp</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearList}
              className="gap-2 text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              Limpar
            </Button>
          </div>
        </div>

        {unorganized > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted px-4 py-3 text-sm">
            <span>
              {unorganized === 1 ? "1 receita ainda pode repetir" : `${unorganized} receitas ainda podem repetir`}{" "}
              itens na lista.
            </span>
            <Button size="sm" variant="outline" onClick={handleOrganize} disabled={organizing}>
              {organizing ? "Organizando..." : "Organizar ingredientes"}
            </Button>
          </div>
        )}

        <div className="mt-4 space-y-6">
          {groups.map(({ aisle, items }) => (
            <section key={aisle}>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {aisle}
              </h3>
              <div className="divide-y divide-border">
                <AnimatePresence>
                  {items.map((ingredient) => {
                    const isChecked = checkedItems.has(ingredient.id);
                    return (
                      <motion.div
                        key={ingredient.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3 py-3"
                      >
                        <Checkbox
                          id={ingredient.id}
                          checked={isChecked}
                          onCheckedChange={() => handleToggleItem(ingredient.id)}
                        />
                        <label
                          htmlFor={ingredient.id}
                          className={`flex-1 cursor-pointer transition-all ${
                            isChecked ? "text-muted-foreground line-through" : "text-foreground"
                          }`}
                        >
                          {(ingredient.quantity || ingredient.unit) && (
                            <>
                              <span className="font-medium">
                                {[ingredient.quantity, ingredient.unit].filter(Boolean).join(" ")}
                              </span>
                              {" - "}
                            </>
                          )}
                          {ingredient.name}
                          {ingredient.details && (
                            <span className="block text-xs text-muted-foreground">
                              {ingredient.details.join(" · ")}
                            </span>
                          )}
                        </label>
                        {isChecked && <Check className="h-4 w-4 text-accent" />}
                        <button
                          onClick={() =>
                            void addPantryItem(ingredient.name).catch(() => toast.error("Erro ao salvar na despensa"))
                          }
                          aria-label={`Já tenho ${ingredient.name} em casa`}
                          title="Já tenho em casa"
                          className="rounded-full p-1 text-muted-foreground hover:bg-muted"
                        >
                          <Home className="h-3.5 w-3.5" />
                        </button>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </section>
          ))}

          {extraItems.length > 0 && (
            <section>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Itens avulsos
              </h3>
              <div className="divide-y divide-border">
                {extraItems.map((item) => {
                  const id = `extra-${item.id}`;
                  const isChecked = checkedItems.has(id);
                  return (
                    <div key={id} className="flex items-center gap-3 py-3">
                      <Checkbox id={id} checked={isChecked} onCheckedChange={() => handleToggleItem(id)} />
                      <label
                        htmlFor={id}
                        className={`flex-1 cursor-pointer ${
                          isChecked ? "text-muted-foreground line-through" : "text-foreground"
                        }`}
                      >
                        {item.text}
                      </label>
                      <button
                        onClick={() => void removeExtraItem(item.id)}
                        aria-label={`Remover ${item.text}`}
                        className="rounded-full p-1 text-muted-foreground hover:bg-muted"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <div className="mt-4 border-t border-border pt-4">{addItemForm}</div>
      </div>

      {pantry.length > 0 && (
        <div className="rounded-2xl bg-card p-6 shadow-card">
          <h2 className="font-display text-lg font-semibold text-foreground">Já tenho em casa</h2>
          <p className="text-sm text-muted-foreground">Não entram na lista. Toque para voltar a comprar.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {pantry.map((item) => (
              <button
                key={item.id}
                onClick={() => void removePantryItem(item.id)}
                className="flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm"
              >
                {item.name}
                <X className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Progress */}
      <div className="rounded-2xl bg-card p-6 shadow-card">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Progresso</span>
          <span className="font-medium text-foreground">
            {checkedItems.size} de {totalItems}
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
          <motion.div
            className="h-full bg-accent"
            initial={{ width: 0 }}
            animate={{
              width: `${totalItems ? (checkedItems.size / totalItems) * 100 : 0}%`,
            }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>
    </motion.div>
  );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { useRecipes } from "@/contexts/RecipeContext";
import { countRecipes, MEAL_SLOTS, mealKey, weekDays } from "@/lib/mealPlan";

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
  });

export default function MealPlanPage() {
  const navigate = useNavigate();
  const { recipes, loading, mealPlan, setMeal, setShoppingRecipes } = useRecipes();
  const [offset, setOffset] = useState(0);
  const days = weekDays(new Date(), offset);
  const counts = countRecipes(mealPlan, days);
  const sorted = [...recipes].sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));

  const fail = (error: unknown) =>
    toast.error(error instanceof Error ? error.message : "Não foi possível salvar");

  const handleGenerate = async () => {
    const entries = recipes
      .filter((recipe) => counts[recipe.id])
      .map((recipe) => ({ recipeId: recipe.id, recipeName: recipe.title, times: counts[recipe.id]! }));
    try {
      await setShoppingRecipes(entries);
      toast.success("Lista de compras da semana pronta!");
      navigate("/lista-de-compras");
    } catch (error) {
      fail(error);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto max-w-2xl space-y-4 px-4 py-8">
        <h1 className="font-display text-3xl font-bold text-foreground">Plano da semana</h1>
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" aria-label="Semana anterior" onClick={() => setOffset(offset - 1)}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <button className="text-sm text-muted-foreground" onClick={() => setOffset(0)}>
            {offset === 0 ? "Esta semana" : "Voltar para esta semana"}
          </button>
          <Button variant="ghost" size="icon" aria-label="Próxima semana" onClick={() => setOffset(offset + 1)}>
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        {!loading && recipes.length === 0 && (
          <p className="text-muted-foreground">Salve uma receita para começar a planejar.</p>
        )}

        {days.map((day) => (
          <section key={day} className="rounded-2xl bg-card p-4 shadow-card">
            <h2 className="font-semibold capitalize text-foreground">{dayLabel(day)}</h2>
            {MEAL_SLOTS.map((slot) => {
              const selected = mealPlan[mealKey(day, slot.id)] ?? "";
              return (
                <label key={slot.id} className="mt-2 flex items-center gap-3 text-sm">
                  <span className="w-16 text-muted-foreground">{slot.label}</span>
                  <select
                    className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2"
                    aria-label={`${slot.label} de ${dayLabel(day)}`}
                    value={recipes.some((r) => r.id === selected) ? selected : ""}
                    onChange={(e) => void setMeal(mealKey(day, slot.id), e.target.value || null).catch(fail)}
                  >
                    <option value="">—</option>
                    {sorted.map((recipe) => (
                      <option key={recipe.id} value={recipe.id}>
                        {recipe.title}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
          </section>
        ))}

        <Button className="w-full gap-2" disabled={!Object.keys(counts).length} onClick={handleGenerate}>
          <ShoppingCart className="h-4 w-4" />
          Gerar lista de compras da semana
        </Button>
      </main>
    </div>
  );
}

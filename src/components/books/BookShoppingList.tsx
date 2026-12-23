import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { addShoppingItems, removeShoppingItem, setShoppingDone, watchShopping } from "@/data/bookExtras";
import type { BookShoppingItem } from "@/types/book";

const fail = () => toast.error("Não foi possível salvar na lista do livro");

export function BookShoppingList({ bookId, canEdit }: { bookId: string; canEdit: boolean }) {
  const [items, setItems] = useState<BookShoppingItem[]>([]);
  const [text, setText] = useState("");
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => watchShopping(bookId, setItems, () => setUnavailable(true)), [bookId]);

  if (unavailable) return null;

  return (
    <section className="space-y-3 rounded-2xl bg-card p-6 shadow-card">
      <h2 className="font-display text-lg font-semibold">Lista de compras do livro</h2>
      {items.length === 0 && <p className="text-sm text-muted-foreground">Nada para comprar ainda.</p>}
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-2">
            <Checkbox
              id={`book-item-${item.id}`}
              checked={item.done}
              disabled={!canEdit}
              onCheckedChange={(done) => void setShoppingDone(bookId, item.id, done === true).catch(fail)}
            />
            <label
              htmlFor={`book-item-${item.id}`}
              className={`flex-1 text-sm ${item.done ? "text-muted-foreground line-through" : ""}`}
            >
              {item.text}
              <span className="ml-2 text-xs text-muted-foreground">{item.name}</span>
            </label>
            {canEdit && (
              <button
                aria-label={`Remover ${item.text}`}
                className="rounded-full p-1 text-muted-foreground hover:bg-muted"
                onClick={() => void removeShoppingItem(bookId, item.id).catch(fail)}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setText("");
            void addShoppingItems(bookId, [text]).catch(fail);
          }}
        >
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Adicionar item"
            aria-label="Adicionar item à lista do livro"
          />
          <Button type="submit" size="icon" disabled={!text.trim()} aria-label="Adicionar">
            <Plus className="h-4 w-4" />
          </Button>
        </form>
      )}
    </section>
  );
}

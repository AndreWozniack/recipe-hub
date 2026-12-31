import { useEffect, useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Recipe } from "@/types/recipe";
import { BookSummary } from "@/types/book";
import { listMyBooks } from "@/data/books";
import { sendToBook, sentMessage } from "@/lib/sendToBook";
import { canEditRecipes } from "@/lib/bookPermissions";
import { Link } from "react-router-dom";
import { toast } from "sonner";

interface Props {
  recipes: Recipe[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSent?: () => void;
}

/** Copia receitas da biblioteca pessoal para um livro compartilhado. */
export function AddToBookDialog({ recipes, open, onOpenChange, onSent }: Props) {
  const [books, setBooks] = useState<BookSummary[] | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [done, setDone] = useState(0);
  const single = recipes.length === 1 ? recipes[0] : null;

  useEffect(() => {
    if (!open) return;
    setBooks(null);
    listMyBooks()
      .then((all) => setBooks(all.filter((b) => canEditRecipes(b.role))))
      .catch(() => {
        setBooks([]);
        toast.error("Não foi possível carregar seus livros.");
      });
  }, [open]);

  const handleAdd = async (book: BookSummary) => {
    setSavingId(book.id);
    try {
      setDone(0);
      toast.success(sentMessage(await sendToBook(book.id, recipes, setDone), `"${book.name}"`));
      onOpenChange(false);
      onSent?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao adicionar ao livro");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => savingId === null && onOpenChange(next)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar a um livro</DialogTitle>
          <DialogDescription>
            {single ? `Uma cópia de "${single.title}" fica` : `Cópias de ${recipes.length} receitas ficam`} no livro.
            Suas originais não mudam.
          </DialogDescription>
        </DialogHeader>

        {books === null ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : books.length === 0 ? (
          <div className="space-y-3 py-2 text-sm text-muted-foreground">
            <p>Você ainda não tem um livro onde possa adicionar receitas.</p>
            <Button asChild size="sm">
              <Link to="/livros">Criar ou entrar em um livro</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-2">
            {books.map((book) => (
              <li key={book.id}>
                <Button
                  variant="secondary"
                  className="w-full justify-start gap-2"
                  disabled={savingId !== null}
                  onClick={() => void handleAdd(book)}
                >
                  {savingId === book.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <BookOpen className="h-4 w-4" />
                  )}
                  {book.name}
                  {savingId === book.id && !single && ` (${done} de ${recipes.length})`}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

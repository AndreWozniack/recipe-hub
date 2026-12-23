import { useEffect, useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Recipe } from "@/types/recipe";
import { BookSummary } from "@/types/book";
import { addRecipeToBook, listMyBooks } from "@/data/books";
import { canEditRecipes } from "@/lib/bookPermissions";
import { Link } from "react-router-dom";
import { toast } from "sonner";

/** Compartilha uma receita da biblioteca pessoal em um livro compartilhado (cópia). */
export function AddToBookDialog({ recipe }: { recipe: Recipe }) {
  const [open, setOpen] = useState(false);
  const [books, setBooks] = useState<BookSummary[] | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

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
      await addRecipeToBook(book.id, recipe);
      toast.success(`"${recipe.title}" adicionada a "${book.name}"`);
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao adicionar ao livro");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <BookOpen className="h-4 w-4" />
          Livro compartilhado
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar a um livro</DialogTitle>
          <DialogDescription>
            Uma cópia de "{recipe.title}" fica no livro. Sua receita original não muda.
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
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

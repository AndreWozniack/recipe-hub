import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { RecipeForm } from "@/components/recipes/RecipeForm";
import { addRecipeToBook, getBook, getBookRecipe, updateBookRecipe } from "@/data/books";
import { canEditRecipes } from "@/lib/bookPermissions";
import { BookRecipe } from "@/types/book";
import { toast } from "sonner";

/** Nova receita no livro (/livros/:id/nova) ou edição (/livros/:id/receita/:rid/editar). */
const BookRecipeEdit = () => {
  const { bookId = "", recipeId } = useParams<{ bookId: string; recipeId?: string }>();
  const navigate = useNavigate();
  const [state, setState] = useState<"loading" | "denied" | "ready">("loading");
  const [recipe, setRecipe] = useState<BookRecipe | null>(null);
  const [bookName, setBookName] = useState("");

  useEffect(() => {
    Promise.all([getBook(bookId), recipeId ? getBookRecipe(bookId, recipeId) : Promise.resolve(null)])
      .then(([book, found]) => {
        if (!book || !canEditRecipes(book.role) || (recipeId && !found)) {
          setState("denied");
          return;
        }
        setBookName(book.name);
        setRecipe(found);
        setState("ready");
      })
      .catch(() => setState("denied"));
  }, [bookId, recipeId]);

  const back = () => navigate(recipeId ? `/livros/${bookId}/receita/${recipeId}` : `/livros/${bookId}`);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {state === "loading" && (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
        {state === "denied" && (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <p className="text-muted-foreground">Você não tem permissão para editar este livro.</p>
            <Button onClick={() => navigate(`/livros/${bookId}`)}>Voltar</Button>
          </div>
        )}
        {state === "ready" && (
          <>
            <p className="mx-auto mb-4 max-w-3xl text-sm text-muted-foreground">
              {recipeId ? "Editando no livro" : "Nova receita no livro"} <strong>{bookName}</strong>. As mudanças ficam visíveis para todos os membros.
            </p>
            <RecipeForm
              mode={recipeId ? "edit" : "create"}
              initialRecipe={recipe ?? undefined}
              onCancel={back}
              submittingLabel={undefined}
              onSubmit={async (draft) => {
                if (recipeId) {
                  await updateBookRecipe(bookId, recipeId, draft);
                  toast.success("Receita atualizada!");
                  navigate(`/livros/${bookId}/receita/${recipeId}`);
                } else {
                  const id = await addRecipeToBook(bookId, draft);
                  toast.success("Receita adicionada ao livro!");
                  navigate(`/livros/${bookId}/receita/${id}`);
                }
              }}
            />
          </>
        )}
      </main>
    </div>
  );
};

export default BookRecipeEdit;

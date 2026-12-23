import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/auth/AuthContext";
import { addComment, getComments, removeComment } from "@/data/bookExtras";
import type { BookComment } from "@/types/book";

interface Props {
  bookId: string;
  recipeId: string;
  isOwner: boolean;
}

export function RecipeComments({ bookId, recipeId, isOwner }: Props) {
  const { user } = useAuth();
  const [comments, setComments] = useState<BookComment[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => getComments(bookId, recipeId).then(setComments).catch(() => setComments([])),
    [bookId, recipeId],
  );
  useEffect(() => void load(), [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      await load();
    } catch {
      toast.error("Não foi possível salvar o comentário");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-2xl bg-card p-6 shadow-card">
      <h2 className="font-display text-xl font-semibold">Comentários</h2>
      <ul className="space-y-3">
        {comments.map((comment) => (
          <li key={comment.id} className="flex gap-2">
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">
                {comment.name} · {new Date(comment.createdAt).toLocaleDateString("pt-BR")}
              </p>
              <p className="whitespace-pre-line text-sm">{comment.text}</p>
            </div>
            {(isOwner || comment.uid === user?.id) && (
              <button
                aria-label="Apagar comentário"
                className="self-start rounded-full p-1 text-muted-foreground hover:bg-muted"
                onClick={() => void run(() => removeComment(bookId, recipeId, comment.id))}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <Textarea
        aria-label="Novo comentário"
        placeholder="Deixe uma dica para a família"
        maxLength={1000}
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <Button
        size="sm"
        disabled={busy || !text.trim()}
        onClick={() =>
          void run(async () => {
            await addComment(bookId, recipeId, text);
            setText("");
          })
        }
      >
        Comentar
      </Button>
    </section>
  );
}

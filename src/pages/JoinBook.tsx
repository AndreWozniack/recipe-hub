import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookOpen, Loader2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/auth/AuthContext";
import { getInvite, joinBook } from "@/data/books";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/bookPermissions";
import { BookInvite } from "@/types/book";
import { toast } from "sonner";

export const PENDING_INVITE_KEY = "pending-book-invite";

const JoinBook = () => {
  const { code = "" } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [invite, setInvite] = useState<BookInvite | null | undefined>(undefined);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      localStorage.setItem(PENDING_INVITE_KEY, code);
      return;
    }
    localStorage.removeItem(PENDING_INVITE_KEY);
    getInvite(code)
      .then(setInvite)
      .catch(() => setInvite(null));
  }, [authLoading, isAuthenticated, code]);

  const handleJoin = async () => {
    setJoining(true);
    try {
      const bookId = await joinBook(code);
      toast.success("Você entrou no livro!");
      navigate(`/livros/${bookId}`, { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao entrar no livro");
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
          <BookOpen className="h-8 w-8 text-primary" />
        </div>

        {!authLoading && !isAuthenticated ? (
          <>
            <h1 className="font-display text-2xl font-bold">Você foi convidado para um livro de receitas</h1>
            <p className="text-muted-foreground">Entre ou crie sua conta para aceitar o convite.</p>
            <Button asChild>
              <Link to="/auth">Entrar ou criar conta</Link>
            </Button>
          </>
        ) : invite === undefined ? (
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        ) : invite === null ? (
          <>
            <h1 className="font-display text-2xl font-bold">Convite inválido ou expirado</h1>
            <p className="text-muted-foreground">Peça um novo link para quem convidou você.</p>
            <Button asChild variant="secondary">
              <Link to="/livros">Meus livros</Link>
            </Button>
          </>
        ) : (
          <>
            <h1 className="font-display text-2xl font-bold">Entrar em "{invite.bookName}"</h1>
            <p className="text-muted-foreground">
              Você entrará como <strong>{ROLE_LABELS[invite.role]}</strong>: {ROLE_DESCRIPTIONS[invite.role].toLowerCase()}.
            </p>
            <Button onClick={() => void handleJoin()} disabled={joining} className="gap-2">
              {joining && <Loader2 className="h-4 w-4 animate-spin" />}
              Aceitar convite
            </Button>
          </>
        )}
      </main>
    </div>
  );
};

export default JoinBook;

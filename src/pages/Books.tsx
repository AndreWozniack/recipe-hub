import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Loader2, Plus, Users } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createBook, listMyBooks } from "@/data/books";
import { ROLE_LABELS } from "@/lib/bookPermissions";
import { BookSummary } from "@/types/book";
import { toast } from "sonner";

const Books = () => {
  const navigate = useNavigate();
  const [books, setBooks] = useState<BookSummary[] | null>(null);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState("");

  useEffect(() => {
    listMyBooks()
      .then(setBooks)
      .catch((error) => {
        setBooks([]);
        toast.error(error instanceof Error ? error.message : "Erro ao carregar livros");
      });
  }, []);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreating(true);
    try {
      const book = await createBook(name);
      toast.success("Livro criado!");
      navigate(`/livros/${book.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao criar livro");
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = (event: React.FormEvent) => {
    event.preventDefault();
    const value = code.trim();
    const parsed = value.includes("/convite/") ? value.split("/convite/")[1] : value;
    if (parsed) navigate(`/convite/${parsed.split(/[?#]/)[0]}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto max-w-3xl space-y-6 px-4 py-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Livros compartilhados</h1>
          <p className="text-muted-foreground">
            Monte um livro de receitas com a família ou os amigos. Todos contribuem e cada um pode levar as receitas para o próprio livro.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex gap-2 rounded-2xl bg-card p-4 shadow-card">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder='Nome do novo livro (ex: "Receitas da Família")'
          />
          <Button type="submit" disabled={creating || !name.trim()} className="gap-2">
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Criar
          </Button>
        </form>

        {books === null ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : books.length === 0 ? (
          <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground shadow-card">
            Você ainda não participa de nenhum livro.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {books.map((book) => (
              <li key={book.id}>
                <Link
                  to={`/livros/${book.id}`}
                  className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-card transition-shadow hover:shadow-card-hover"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <BookOpen className="h-6 w-6 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-semibold">{book.name}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Users className="h-3 w-3" />
                      {ROLE_LABELS[book.role]}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleJoin} className="flex gap-2 rounded-2xl bg-card p-4 shadow-card">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Colar link ou código de convite"
          />
          <Button type="submit" variant="secondary" disabled={!code.trim()}>
            Entrar
          </Button>
        </form>
      </main>
    </div>
  );
};

export default Books;

import { ReactNode, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ChevronLeft, ChevronRight, PanelLeft } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { ReaderIndex } from "@/components/reader/ReaderIndex";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { Recipe } from "@/types/recipe";

const INDEX_KEY = "reader-index-hidden";

function readIndexHidden() {
  try {
    return localStorage.getItem(INDEX_KEY) === "1";
  } catch {
    return false;
  }
}

/** Setas do teclado não viram a página enquanto a pessoa digita ou usa um menu. */
function isBusyElsewhere(target: EventTarget | null) {
  return (
    (target instanceof HTMLElement &&
      (target.isContentEditable || !!target.closest("input, textarea, select"))) ||
    !!document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')
  );
}

interface Props {
  title: string;
  backTo: string;
  /** Receitas na ordem das páginas. */
  pages: Recipe[];
  currentId: string;
  pathFor: (recipeId: string) => string;
  actions?: ReactNode;
  /** Conteúdo solto na mesa, abaixo da folha. */
  after?: ReactNode;
  children: ReactNode;
}

/** Leitor em forma de livro: índice à esquerda, barra de páginas e a receita como folha. */
export function BookReader({ title, backTo, pages, currentId, pathFor, actions, after, children }: Props) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [indexHidden, setIndexHidden] = useState(readIndexHidden);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const index = pages.findIndex((page) => page.id === currentId);
  const previousId = pages[index - 1]?.id;
  const nextId = index >= 0 ? pages[index + 1]?.id : undefined;
  const goTo = (id?: string) => id && id !== currentId && navigate(pathFor(id));

  // Sentido da virada: 0 na primeira folha aberta, depois 1 (avança) ou -1 (volta).
  const [turn, setTurn] = useState({ id: currentId, index, direction: 0 });
  if (turn.id !== currentId) {
    setTurn({ id: currentId, index, direction: index >= turn.index ? 1 : -1 });
  }

  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [currentId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const id = event.key === "ArrowLeft" ? previousId : event.key === "ArrowRight" ? nextId : undefined;
      if (!id || isBusyElsewhere(event.target)) return;
      event.preventDefault();
      navigate(pathFor(id));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate, nextId, pathFor, previousId]);

  const toggleIndex = () => {
    setIndexHidden(!indexHidden);
    try {
      localStorage.setItem(INDEX_KEY, indexHidden ? "0" : "1");
    } catch {
      // Sem armazenamento, a escolha só vale para esta visita.
    }
  };

  return (
    <div className="min-h-screen bg-desk">
      <Header />

      <div className="sticky top-16 z-40 flex h-14 items-center gap-1 border-b border-border bg-card px-2 sm:gap-2 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 lg:hidden"
            aria-label="Abrir índice"
            onClick={() => setDrawerOpen(true)}
          >
            <PanelLeft className="h-5 w-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="hidden shrink-0 lg:inline-flex"
            aria-label={indexHidden ? "Mostrar índice" : "Ocultar índice"}
            aria-expanded={!indexHidden}
            onClick={toggleIndex}
          >
            <PanelLeft className="h-5 w-5" />
          </Button>
          <Button
            variant="ghost"
            className="min-w-0 gap-2 px-2"
            aria-label={`Voltar para ${title}`}
            onClick={() => navigate(backTo)}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="hidden truncate font-display font-semibold md:inline">{title}</span>
          </Button>
        </div>

        <nav aria-label="Páginas" className="flex shrink-0 items-center">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            aria-label="Página anterior"
            disabled={!previousId}
            onClick={() => goTo(previousId)}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <PageField
            key={currentId}
            page={index + 1}
            total={pages.length}
            onGo={(page) => goTo(pages[page - 1]?.id)}
          />
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            aria-label="Próxima página"
            disabled={!nextId}
            onClick={() => goTo(nextId)}
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </nav>

        <div className="flex flex-1 items-center justify-end gap-2">{actions}</div>
      </div>

      <div className="flex items-start">
        {!indexHidden && (
          <aside className="sticky top-[7.5rem] hidden h-[calc(100dvh-7.5rem)] w-72 shrink-0 border-r border-border bg-sidebar lg:block">
            <ReaderIndex pages={pages} currentId={currentId} pathFor={pathFor} />
          </aside>
        )}

        <main className="flex min-w-0 flex-1 justify-center gap-3 px-2 py-4 sm:px-6 sm:py-8">
          <SideArrow label="Virar para a página anterior" disabled={!previousId} onClick={() => goTo(previousId)}>
            <ChevronLeft className="h-6 w-6" />
          </SideArrow>

          <div className="min-w-0 max-w-4xl flex-1 space-y-8">
            <motion.article
              key={currentId}
              initial={
                turn.direction === 0 || reduceMotion
                  ? false
                  : { opacity: 0, rotateY: turn.direction * 14, transformPerspective: 1800 }
              }
              animate={{ opacity: 1, rotateY: 0 }}
              transition={{ duration: 0.32, ease: "easeOut" }}
              style={{ transformOrigin: "left center" }}
              className="reader-sheet px-4 pb-6 pt-4 sm:px-10 sm:pt-10"
            >
              {children}
              <p className="mt-8 text-center font-display text-sm text-muted-foreground">– {index + 1} –</p>
            </motion.article>
            {after}
          </div>

          <SideArrow label="Virar para a próxima página" disabled={!nextId} onClick={() => goTo(nextId)}>
            <ChevronRight className="h-6 w-6" />
          </SideArrow>
        </main>
      </div>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="left"
          aria-describedby={undefined}
          className="max-w-[85vw] bg-sidebar pt-2"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <SheetTitle className="sr-only">Índice de {title}</SheetTitle>
          <ReaderIndex
            pages={pages}
            currentId={currentId}
            pathFor={pathFor}
            onPick={() => setDrawerOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </div>
  );
}

function SideArrow({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn("sticky top-1/2 hidden h-12 w-12 shrink-0 rounded-full md:inline-flex", disabled && "invisible")}
    >
      {children}
    </Button>
  );
}

function PageField({ page, total, onGo }: { page: number; total: number; onGo: (page: number) => void }) {
  const [draft, setDraft] = useState(String(page));
  const input = useRef<HTMLInputElement>(null);

  const submit = () => {
    const wanted = parseInt(draft, 10);
    if (Number.isNaN(wanted)) return setDraft(String(page));
    const valid = Math.min(Math.max(wanted, 1), total);
    setDraft(String(valid));
    onGo(valid);
  };

  return (
    <form
      className="flex items-center gap-1 whitespace-nowrap text-sm text-muted-foreground"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <input
        ref={input}
        aria-label="Ir para a página"
        inputMode="numeric"
        value={draft}
        onChange={(event) => setDraft(event.target.value.replace(/\D/g, ""))}
        onFocus={() => input.current?.select()}
        onBlur={() => setDraft(String(page))}
        className="h-8 w-10 rounded-md border border-input bg-background text-center text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
      />
      / {total}
    </form>
  );
}

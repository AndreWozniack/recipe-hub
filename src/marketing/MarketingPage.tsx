import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ChefHat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGES, MarketingPageData } from "./pages";
import { LegalLinks } from "@/components/LegalLinks";

const EXTRAS = [
  ["Livros em família", "Monte um livro em conjunto e convide quem cozinha com você."],
  ["Compartilhar por link", "Quem recebe vê a receita mesmo sem ter conta."],
  ["Modo cozinha", "Um passo por vez, com timers e a tela sempre acesa."],
  ["Cardápio da semana", "Planeje as refeições e leve tudo para a lista."],
  ["PDF", "Exporte suas receitas como um livro para imprimir."],
  ["Sem internet", "As receitas do aparelho continuam à mão."],
];

const heading = "font-display text-2xl font-semibold text-foreground sm:text-3xl";

function DemoCard({ label, lines }: { label: string; lines: string[] }) {
  return (
    <div className="rounded-2xl bg-card p-5 shadow-card">
      <p className="text-sm font-medium text-primary">{label}</p>
      {lines.map((line) => (
        <p key={line} className="mt-2 break-words text-foreground">
          {line}
        </p>
      ))}
    </div>
  );
}

export function MarketingPage({ page }: { page: MarketingPageData }) {
  const home = page.path === "/";
  const others = PAGES.filter((other) => other.path !== page.path && other.path !== "/");

  useEffect(() => {
    document.title = page.title;
    return () => {
      document.title = "Hub Receitas";
    };
  }, [page.title]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary">
              <ChefHat className="h-5 w-5 text-primary-foreground" aria-hidden />
            </span>
            <span className="font-display text-xl font-semibold text-foreground">Hub Receitas</span>
          </Link>
          <Button variant="ghost" asChild>
            <Link to="/auth">Entrar</Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl flex-1 space-y-16 px-4 py-12 sm:py-20">
        <section>
          <h1 className="font-display text-4xl font-bold text-foreground sm:text-5xl">{page.h1}</h1>
          <p className="mt-4 text-lg text-muted-foreground">{page.intro}</p>
          <Button size="lg" className="mt-8" asChild>
            <Link to="/auth">{page.cta}</Link>
          </Button>
        </section>

        <figure aria-label={`${page.demo.from}. ${page.demo.to}.`} className="space-y-3">
          <DemoCard label={page.demo.from} lines={page.demo.input} />
          <ArrowDown className="mx-auto h-6 w-6 text-primary" aria-hidden />
          <DemoCard label={page.demo.to} lines={page.demo.output} />
        </figure>

        {home && (
          <section>
            <h2 className={heading}>Para que serve</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-3">
              {others.map((other) => (
                <li key={other.path} className="rounded-2xl bg-card p-5 shadow-card">
                  <h3 className="font-display text-lg font-semibold">
                    <Link to={other.path} className="text-foreground underline-offset-4 hover:underline">
                      {other.label}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">{other.description}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className={heading}>{page.stepsTitle}</h2>
          <ol className="mt-6 space-y-5">
            {page.steps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full gradient-primary font-semibold text-primary-foreground">
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-foreground">{step.title}</h3>
                  <p className="text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {home && (
          <section>
            <h2 className={heading}>E mais</h2>
            <dl className="mt-6 grid gap-5 sm:grid-cols-2">
              {EXTRAS.map(([title, text]) => (
                <div key={title}>
                  <dt className="font-semibold text-foreground">{title}</dt>
                  <dd className="text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section>
          <h2 className={heading}>Perguntas frequentes</h2>
          <div className="mt-6 space-y-5">
            {page.faq.map(({ question, answer }) => (
              <div key={question}>
                <h3 className="font-display text-lg font-semibold text-foreground">{question}</h3>
                <p className="text-muted-foreground">{answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="text-center">
          <h2 className={heading}>Comece seu livro hoje</h2>
          <Button size="lg" className="mt-6" asChild>
            <Link to="/auth">Criar minha conta</Link>
          </Button>
        </section>
      </main>

      <footer className="border-t border-border">
        <nav aria-label="Páginas" className="container mx-auto flex flex-wrap justify-center gap-x-6 gap-y-2 px-4 py-6 text-sm">
          {PAGES.filter((other) => other.path !== page.path).map((other) => (
            <Link key={other.path} to={other.path} className="text-muted-foreground hover:text-foreground">
              {other.label}
            </Link>
          ))}
        </nav>
        <LegalLinks className="pb-6" />
      </footer>
    </div>
  );
}

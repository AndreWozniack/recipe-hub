import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ChefHat,
  FileDown,
  Plus,
  Timer,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { LegalLinks } from "@/components/LegalLinks";
import { PAGES, type MarketingPageData } from "./pages";
import { InteractiveBookDemo } from "./InteractiveBookDemo";
import { CaptureShowcase } from "./CaptureShowcase";
import { FamilyMealDemo } from "./FamilyMealDemo";

const sectionHeading =
  "font-display text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl";

function SiteHeader({ home }: { home: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link to="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl gradient-primary sm:h-10 sm:w-10">
            <ChefHat className="h-5 w-5 text-primary-foreground" aria-hidden />
          </span>
          <span className="truncate font-display text-lg font-semibold text-foreground sm:text-xl">
            Hub Receitas
          </span>
        </Link>

        {home && (
          <nav
            aria-label="Seções da página"
            className="hidden items-center gap-6 text-sm text-muted-foreground lg:flex"
          >
            <a href="#livro" className="transition-colors hover:text-foreground">
              Livro
            </a>
            <a href="#salvar-rapido" className="transition-colors hover:text-foreground">
              Salvar rápido
            </a>
            <a href="#almoco-em-familia" className="transition-colors hover:text-foreground">
              Refeição em família
            </a>
            <a href="#perguntas" className="transition-colors hover:text-foreground">
              Perguntas
            </a>
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle className="press-scale hover:bg-secondary hover:text-foreground" />
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="press-scale hidden hover:bg-secondary hover:text-foreground sm:inline-flex"
          >
            <Link to="/auth">Entrar</Link>
          </Button>
          <Button size="sm" asChild className="press-scale">
            <Link to="/auth">Criar conta</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

function SiteFooter({ currentPath }: { currentPath: string }) {
  return (
    <footer className="border-t border-border">
      <nav
        aria-label="Páginas"
        className="container mx-auto flex max-w-6xl flex-wrap justify-center gap-x-6 gap-y-2 px-4 py-6 text-sm"
      >
        {PAGES.filter((other) => other.path !== currentPath).map((other) => (
          <Link
            key={other.path}
            to={other.path}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            {other.label}
          </Link>
        ))}
      </nav>
      <LegalLinks className="pb-6" />
    </footer>
  );
}

function KitchenPreviews() {
  return (
    <dl className="mt-10 grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border">
      {/* Modo cozinha */}
      <div className="flex flex-col md:pr-8">
        <div className="mb-5 rounded-2xl bg-background p-4 shadow-card">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Passo 2 de 3</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary tabular-nums">
              <Timer className="h-3 w-3" aria-hidden />
              15:00
            </span>
          </div>
          <p className="mt-3 font-display text-base font-semibold leading-snug text-foreground">
            Deixe o molho apurar em fogo baixo até encorpar.
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full w-2/3 rounded-full bg-primary" />
          </div>
        </div>
        <dt className="font-display text-xl font-semibold text-foreground">
          Modo cozinha passo a passo
        </dt>
        <dd className="mt-2 text-base leading-relaxed text-muted-foreground">
          Um passo por vez em letras legíveis, com timers ligados na etapa e a tela acesa enquanto você prepara.
        </dd>
      </div>

      {/* Livro em PDF */}
      <div className="flex flex-col md:px-8">
        <div className="mb-5 rounded-2xl bg-desk/55 p-4">
          <div className="reader-sheet px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-semibold text-foreground">
                Receitas da Família.pdf
              </span>
              <FileDown className="h-4 w-4 text-primary" aria-hidden />
            </div>
            <div className="mt-2.5 space-y-1 text-xs text-muted-foreground tabular-nums">
              <div className="flex justify-between">
                <span>Lasanha de domingo</span>
                <span>p. 1</span>
              </div>
              <div className="flex justify-between">
                <span>Frango com alecrim</span>
                <span>p. 2</span>
              </div>
              <div className="flex justify-between">
                <span>Pudim sem furinhos</span>
                <span>p. 3</span>
              </div>
            </div>
          </div>
        </div>
        <dt className="font-display text-xl font-semibold text-foreground">
          Livro em PDF para imprimir
        </dt>
        <dd className="mt-2 text-base leading-relaxed text-muted-foreground">
          Gere um livro diagramado com índice a partir das suas receitas ou do livro inteiro da família.
        </dd>
      </div>

      {/* Offline */}
      <div className="flex flex-col md:pl-8">
        <div className="mb-5 rounded-2xl bg-background p-4 shadow-card">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
              <WifiOff className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                Salva no aparelho
              </p>
              <p className="text-xs text-muted-foreground">
                Aberta mesmo sem sinal
              </p>
            </div>
          </div>
          <p className="mt-3 rounded-lg bg-secondary/60 px-3 py-2 text-xs text-foreground">
            Adicione à tela inicial do celular como um aplicativo leve.
          </p>
        </div>
        <dt className="font-display text-xl font-semibold text-foreground">
          Sempre à mão, até sem sinal
        </dt>
        <dd className="mt-2 text-base leading-relaxed text-muted-foreground">
          As receitas já abertas no aparelho continuam disponíveis quando a conexão cai no mercado ou no sítio.
        </dd>
      </div>
    </dl>
  );
}

function HomeContent({ page }: { page: MarketingPageData }) {
  return (
    <main className="flex-1">
      {/* Hero com livro aberto interativo */}
      <section
        id="livro"
        className="container mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 pt-10 sm:pb-24 sm:pt-16"
      >
        <div className="grid gap-10 lg:grid-cols-[0.86fr_1.14fr] lg:items-center lg:gap-12">
          <div className="max-w-xl">
            <h1 className="hero-stagger-1 font-display text-4xl font-bold leading-[1.08] tracking-tight text-balance text-foreground sm:text-5xl">
              {page.h1}
            </h1>
            <p className="hero-stagger-2 mt-5 text-lg leading-relaxed text-muted-foreground">
              {page.intro}
            </p>
            <div className="hero-stagger-3 mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" asChild className="press-scale">
                <Link to="/auth">{page.cta}</Link>
              </Button>
              <Button variant="outline" size="lg" asChild className="press-scale">
                <a href="#almoco-em-familia">Ver almoço para 12 pessoas</a>
              </Button>
            </div>
            <ul className="hero-stagger-4 mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
              <li>Abre link sem precisar de conta</li>
              <li>Lê link, texto e foto do caderno</li>
              <li>Funciona no celular e no computador</li>
            </ul>
          </div>

          <InteractiveBookDemo />
        </div>
      </section>

      {/* Salvar rápido, venha de onde vier */}
      <section
        id="salvar-rapido"
        className="scroll-mt-20 border-y border-border/70 bg-card/50 py-16 sm:py-24"
      >
        <div className="container mx-auto max-w-6xl px-4">
          <div className="mb-10 max-w-2xl">
            <h2 className={sectionHeading}>Salve rápido, venha de onde vier</h2>
            <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
              Em vez de espalhar favoritos, prints e conversas antigas, tudo entra no mesmo livro com ingredientes e modo de preparo organizados.
            </p>
          </div>

          <CaptureShowcase />
        </div>
      </section>

      {/* Refeição inteira e lista somada */}
      <section
        id="almoco-em-familia"
        className="container mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:py-24"
      >
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 className={sectionHeading}>
              Vai receber gente? Monte a refeição inteira e tire uma lista só
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
              Escolha os pratos do almoço de domingo, ajuste o número de pessoas e leve os ingredientes já somados por corredor, sem comprar o dobro nem esquecer o alho.
            </p>
          </div>
          <Link
            to="/lista-de-compras-de-receitas"
            className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Saiba mais sobre a lista
          </Link>
        </div>

        <FamilyMealDemo />
      </section>

      {/* Recursos para a bancada */}
      <section className="border-y border-border/70 bg-card/40 py-16 sm:py-20">
        <div className="container mx-auto max-w-6xl px-4">
          <h2 className={sectionHeading}>
            Pensado para a hora em que a mão está na massa
          </h2>
          <KitchenPreviews />
        </div>
      </section>

      {/* Perguntas frequentes */}
      <section
        id="perguntas"
        className="container mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:py-24"
      >
        <h2 className={sectionHeading}>Perguntas frequentes</h2>
        <div className="mt-8 divide-y divide-border border-y border-border">
          {page.faq.map(({ question, answer }, index) => (
            <details
              key={question}
              open={index === 0}
              className="group py-5"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                <span>{question}</span>
                <Plus
                  className="h-5 w-5 shrink-0 text-primary transition-transform duration-200 ease-out group-open:rotate-45"
                  aria-hidden
                />
              </summary>
              <p className="mt-2.5 pr-8 text-base leading-relaxed text-muted-foreground">
                {answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Chamada final */}
      <section className="container mx-auto max-w-4xl px-4 pb-20">
        <div className="rounded-2xl bg-desk/55 px-6 py-12 text-center shadow-card sm:px-12 sm:py-16">
          <h2 className="font-display text-3xl font-bold text-balance text-foreground sm:text-4xl">
            Comece o livro da sua casa hoje
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
            Crie sua conta gratuita, guarde a primeira receita em segundos e compartilhe com quem divide a cozinha com você.
          </p>
          <Button size="lg" className="press-scale mt-8" asChild>
            <Link to="/auth">Criar minha conta</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}

function SubpageContent({ page }: { page: MarketingPageData }) {
  return (
    <main className="container mx-auto max-w-3xl flex-1 space-y-16 px-4 py-12 sm:py-20">
      <section>
        <h1 className="hero-stagger-1 font-display text-4xl font-bold leading-tight text-balance text-foreground sm:text-5xl">
          {page.h1}
        </h1>
        <p className="hero-stagger-2 mt-4 text-lg leading-relaxed text-muted-foreground">
          {page.intro}
        </p>
        <Button size="lg" className="hero-stagger-3 press-scale mt-8" asChild>
          <Link to="/auth">{page.cta}</Link>
        </Button>
      </section>

      <figure
        aria-label={`${page.demo.from}. ${page.demo.to}.`}
        className="book-settle rounded-2xl bg-desk p-4 shadow-card sm:p-6"
      >
        <div className="rounded-xl bg-card p-5 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">{page.demo.from}</p>
          {page.demo.input.map((line) => (
            <p key={line} className="mt-2 break-words text-foreground">
              {line}
            </p>
          ))}
        </div>
        <ArrowDown className="mx-auto my-3 h-5 w-5 text-primary" aria-hidden />
        <div className="reader-sheet px-5 py-6 sm:px-7">
          <p className="text-sm font-semibold text-primary">{page.demo.to}</p>
          <div className="mt-2 space-y-1.5">
            {page.demo.output.map((line, index) => (
              <p
                key={line}
                className={
                  index === 0
                    ? "font-display text-xl font-semibold text-foreground"
                    : "break-words text-foreground"
                }
              >
                {line}
              </p>
            ))}
          </div>
        </div>
      </figure>

      <section>
        <h2 className="font-display text-2xl font-semibold text-foreground sm:text-3xl">
          {page.stepsTitle}
        </h2>
        <ol className="mt-6 space-y-5">
          {page.steps.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full gradient-primary font-semibold text-primary-foreground">
                {index + 1}
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="font-display text-2xl font-semibold text-foreground sm:text-3xl">
          Perguntas frequentes
        </h2>
        <div className="mt-6 divide-y divide-border border-y border-border">
          {page.faq.map(({ question, answer }, index) => (
            <details key={question} open={index === 0} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                <span>{question}</span>
                <Plus
                  className="h-5 w-5 shrink-0 text-primary transition-transform duration-200 ease-out group-open:rotate-45"
                  aria-hidden
                />
              </summary>
              <p className="mt-2 pr-8 text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-desk/55 px-6 py-10 text-center shadow-card">
        <h2 className="font-display text-2xl font-semibold text-foreground sm:text-3xl">
          Comece seu livro hoje
        </h2>
        <Button size="lg" className="press-scale mt-6" asChild>
          <Link to="/auth">Criar minha conta</Link>
        </Button>
      </section>
    </main>
  );
}

export function MarketingPage({ page }: { page: MarketingPageData }) {
  const home = page.path === "/";

  useEffect(() => {
    document.title = page.title;
    return () => {
      document.title = "Hub Receitas";
    };
  }, [page.title]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader home={home} />
      {home ? <HomeContent page={page} /> : <SubpageContent page={page} />}
      <SiteFooter currentPath={page.path} />
    </div>
  );
}

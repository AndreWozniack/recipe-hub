import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Camera,
  Clock,
  Link2,
  MessageSquareText,
  Users,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const AUTO_ADVANCE_MS = 4800;

interface CaptureSource {
  id: "link" | "photo" | "whatsapp";
  icon: typeof Link2;
  title: string;
  description: string;
  to: string | null;
  linkLabel: string | null;
  inputLabel: string;
  result: {
    title: string;
    time: string;
    servings: string;
    ingredients: string[];
    firstStep: string;
  };
}

const SOURCES: CaptureSource[] = [
  {
    id: "link",
    icon: Link2,
    title: "Link da internet ou rede social",
    description:
      "Cole o endereço de um site de receitas e fique só com ingredientes e preparo, sem anúncios nem rolagem infinita.",
    to: "/importar-receita-da-internet",
    linkLabel: "Ver como importar por link",
    inputLabel: "Página cheia de distrações",
    result: {
      title: "Bolo de cenoura com calda",
      time: "40 min",
      servings: "8 fatias",
      ingredients: ["3 cenouras médias", "4 ovos inteiros", "2 xícaras de farinha"],
      firstStep: "Bata as cenouras, ovos e óleo no liquidificador até ficar liso.",
    },
  },
  {
    id: "photo",
    icon: Camera,
    title: "Foto do caderno manuscrito",
    description:
      "Fotografe a página da família, o livro antigo ou um print para transformar em receita digital editável.",
    to: "/digitalizar-caderno-de-receitas",
    linkLabel: "Ver como digitalizar por foto",
    inputLabel: "Caderno da família",
    result: {
      title: "Pudim da Vó Lúcia",
      time: "60 min",
      servings: "8 fatias",
      ingredients: ["1 lata de leite condensado", "2 medidas de leite", "3 ovos inteiros"],
      firstStep: "Derreta o açúcar em fogo baixo e espalhe pela forma com furo.",
    },
  },
  {
    id: "whatsapp",
    icon: MessageSquareText,
    title: "Texto colado do WhatsApp",
    description:
      "Recebeu aquela receita mandada em mensagem? Cole e salve direto no seu livro em poucos segundos.",
    to: null,
    linkLabel: null,
    inputLabel: "Mensagem no grupo da família",
    result: {
      title: "Panqueca de domingo",
      time: "20 min",
      servings: "4 porções",
      ingredients: ["2 xícaras de leite", "2 ovos", "1 e 1/2 xícara de farinha"],
      firstStep: "Bata tudo até a massa ficar homogênea e doure em frigideira untada.",
    },
  },
];

function SourcePreview({ id }: { id: CaptureSource["id"] }) {
  if (id === "link") {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-1.5 text-xs text-muted-foreground">
          <Link2 className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
          <span className="truncate">receitas-exemplo.com/bolo-de-cenoura-super-fofinho</span>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-lg bg-secondary/60 px-3 py-2 text-xs text-muted-foreground line-through">
            <span>Banner e anúncio em tela cheia</span>
            <span>Ignorado</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-secondary/60 px-3 py-2 text-xs text-muted-foreground line-through">
            <span>História longa antes da receita</span>
            <span>Ignorado</span>
          </div>
          <p className="pt-0.5 text-sm font-medium text-foreground">
            Bolo de cenoura: 3 cenouras, 4 ovos, 2 xícaras de farinha…
          </p>
        </div>
      </div>
    );
  }

  if (id === "photo") {
    return (
      <div className="relative rounded-xl bg-secondary/50 p-4">
        <span className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 border-l-2 border-t-2 border-primary" aria-hidden />
        <span className="pointer-events-none absolute right-2 top-2 h-3.5 w-3.5 border-r-2 border-t-2 border-primary" aria-hidden />
        <span className="pointer-events-none absolute bottom-2 left-2 h-3.5 w-3.5 border-b-2 border-l-2 border-primary" aria-hidden />
        <span className="pointer-events-none absolute bottom-2 right-2 h-3.5 w-3.5 border-b-2 border-r-2 border-primary" aria-hidden />
        <div className="space-y-2 px-1 font-display italic text-foreground">
          <p className="text-base font-medium">Pudim da Vó Lúcia</p>
          <p className="border-b border-border/70 pb-1 text-sm text-muted-foreground">
            1 lata de leite condensado
          </p>
          <p className="border-b border-border/70 pb-1 text-sm text-muted-foreground">
            2 medidas de leite, 3 ovos…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-accent/10 p-3.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-foreground">Tia Helena</span>
        <span className="text-muted-foreground tabular-nums">11:42</span>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-foreground">
        Anota a massa da panqueca de domingo: 2 xícaras de leite, 2 ovos, 1 e 1/2 xícara de farinha, bate tudo e vai virando na frigideira!
      </p>
    </div>
  );
}

export function CaptureShowcase() {
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manualLock, setManualLock] = useState(false);
  const [inView, setInView] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shouldCycle = !reduceMotion && !paused && !manualLock && inView;

  useEffect(() => {
    if (!shouldCycle) return;
    const id = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % SOURCES.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [shouldCycle]);

  const active = SOURCES[activeIndex];

  const handleSelect = (index: number) => {
    setActiveIndex(index);
    setManualLock(true);
  };

  return (
    <div
      ref={containerRef}
      className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Seletor das 3 origens */}
      <div className="min-w-0 space-y-5">
        <div
          role="tablist"
          aria-label="Origens de receita"
          className="space-y-2.5"
        >
          {SOURCES.map((source, index) => {
            const Icon = source.icon;
            const isActive = index === activeIndex;
            return (
              <div
                key={source.id}
                className="relative overflow-hidden rounded-2xl"
              >
                {isActive && (
                  <motion.span
                    layoutId="capture-source-bg"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", duration: 0.36, bounce: 0.14 }
                    }
                    className="absolute inset-0 rounded-2xl bg-background shadow-card"
                    aria-hidden
                  />
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelect(index)}
                  className={cn(
                    "press-scale relative flex w-full items-start gap-4 rounded-2xl p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5",
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground hover:bg-background/50 hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-primary/10 text-primary",
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-xl font-semibold text-foreground">
                      {source.title}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                      {source.description}
                    </span>
                  </span>
                </button>
                {isActive && shouldCycle && (
                  <span
                    key={`${source.id}-${activeIndex}`}
                    className="source-progress pointer-events-none absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-primary/50"
                    aria-hidden
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 px-1 text-sm">
          {SOURCES.filter((s) => s.to && s.linkLabel).map((source) => (
            <Link
              key={source.id}
              to={source.to!}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {source.linkLabel}
            </Link>
          ))}
        </div>
      </div>

      {/* Palco de transformação */}
      <div className="min-w-0 rounded-2xl bg-desk/65 p-4 sm:p-6">
        <div className="rounded-xl bg-card p-4 shadow-sm sm:p-5">
          <p className="mb-3 text-xs font-semibold text-muted-foreground">
            {active.inputLabel}
          </p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active.id}
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateY(6px) scale(0.985)" }
              }
              animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateY(-6px) scale(0.985)" }
              }
              transition={{ duration: 0.2, ease: EASE_OUT }}
            >
              <SourcePreview id={active.id} />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="my-3.5 flex items-center justify-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-background px-3.5 py-1.5 text-xs font-medium text-primary shadow-sm">
            <Wand2 className="h-3.5 w-3.5" aria-hidden />
            Ingredientes e preparo separados automaticamente
          </span>
        </div>

        <div className="reader-sheet min-w-0 px-5 py-5 sm:px-6 sm:py-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active.id}
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateY(8px) scale(0.985)" }
              }
              animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateY(-4px) scale(0.985)" }
              }
              transition={{ duration: 0.22, ease: EASE_OUT }}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-primary">
                    No seu livro
                  </p>
                  <h4 className="mt-0.5 font-display text-2xl font-bold text-foreground">
                    {active.result.title}
                  </h4>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs text-secondary-foreground">
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1">
                    <Clock className="h-3 w-3" aria-hidden />
                    {active.result.time}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1">
                    <Users className="h-3 w-3" aria-hidden />
                    {active.result.servings}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-4 border-t border-border/70 pt-4 sm:grid-cols-2">
                <ul className="space-y-1.5 text-sm text-foreground">
                  {active.result.ingredients.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                        aria-hidden
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                    1
                  </span>
                  <span>{active.result.firstStep}</span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

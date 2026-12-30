import { describe, expect, it, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { MarketingPage } from "./MarketingPage";
import { PAGES } from "./pages";

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("dark");
  try {
    localStorage.removeItem("theme");
  } catch {
    // ignore storage errors
  }
});

describe("marketing pages", () => {
  it("cobre os quatro endereços com títulos e descrições únicos", () => {
    expect(PAGES.map((p) => p.path)).toEqual([
      "/",
      "/importar-receita-da-internet",
      "/digitalizar-caderno-de-receitas",
      "/lista-de-compras-de-receitas",
    ]);
    expect(new Set(PAGES.map((p) => p.title)).size).toBe(4);
    expect(new Set(PAGES.map((p) => p.description)).size).toBe(4);
  });

  it.each(PAGES)("$path tem um h1, cadastro e links para as outras páginas", (page) => {
    const { container } = render(
      <MemoryRouter>
        <MarketingPage page={page} />
      </MemoryRouter>,
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/auth");
    for (const other of PAGES.filter((p) => p.path !== page.path)) expect(hrefs).toContain(other.path);
  });

  it("permite interagir com o livro aberto e compartilhamento direto na landing", () => {
    render(
      <MemoryRouter>
        <MarketingPage page={PAGES[0]} />
      </MemoryRouter>,
    );

    const book = screen.getByLabelText("Prévia interativa do livro de receitas da família");
    expect(within(book).getByRole("heading", { level: 3, name: "Lasanha de domingo da Vó Lúcia" })).toBeInTheDocument();

    fireEvent.click(within(book).getByRole("button", { name: "Testar para 12 pessoas" }));
    expect(within(book).getByText(/1500 g/)).toBeInTheDocument();

    fireEvent.click(within(book).getByRole("button", { name: "Compartilhar" }));
    expect(within(book).getByText(/sem precisar de conta/i)).toBeInTheDocument();
  });

  it("exibe a seção de refeição inteira com a lista somada por corredor", () => {
    render(
      <MemoryRouter>
        <MarketingPage page={PAGES[0]} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("region", { name: "Hortifruti" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Laticínios e ovos" })).toBeInTheDocument();
  });

  it("inicia em modo claro mesmo com sistema em escuro e permite alternar pelo cabeçalho", () => {
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: (query: string) => ({
        matches: query.includes("prefers-color-scheme: dark"),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });

    try {
      render(
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <MemoryRouter>
            <MarketingPage page={PAGES[0]} />
          </MemoryRouter>
        </ThemeProvider>,
      );

      expect(document.documentElement.classList.contains("dark")).toBe(false);

      const toDark = screen.getByRole("button", { name: "Usar tema escuro" });
      fireEvent.click(toDark);
      expect(document.documentElement.classList.contains("dark")).toBe(true);

      const toLight = screen.getByRole("button", { name: "Usar tema claro" });
      fireEvent.click(toLight);
      expect(document.documentElement.classList.contains("dark")).toBe(false);
    } finally {
      Object.defineProperty(window, "matchMedia", {
        writable: true,
        configurable: true,
        value: originalMatchMedia,
      });
    }
  });

  it("acompanha o título da aba e o devolve ao sair", () => {
    const { unmount } = render(
      <MemoryRouter>
        <MarketingPage page={PAGES[1]} />
      </MemoryRouter>,
    );
    expect(document.title).toBe(PAGES[1].title);
    unmount();
    expect(document.title).toBe("Hub Receitas");
  });
});

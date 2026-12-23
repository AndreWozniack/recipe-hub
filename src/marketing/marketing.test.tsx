import { describe, expect, it } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MarketingPage } from "./MarketingPage";
import { PAGES } from "./pages";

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
    cleanup();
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

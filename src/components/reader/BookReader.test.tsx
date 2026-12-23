import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useParams } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Recipe } from "@/types/recipe";

vi.mock("@/components/layout/Header", () => ({ Header: () => null }));

import { BookReader } from "@/components/reader/BookReader";

const pages = ["Bolo", "Feijão", "Lasanha"].map(
  (title, i): Recipe => ({
    id: `r${i + 1}`,
    title,
    categories: [],
    ingredients: [],
    instructions: "",
    isFavorite: false,
    createdAt: new Date(),
  }),
);
const pathFor = (id: string) => `/receita/${id}`;

function Page() {
  const { id = "" } = useParams();
  return (
    <BookReader title="Livro" backTo="/" pages={pages} currentId={id} pathFor={pathFor}>
      <h1>{pages.find((page) => page.id === id)?.title}</h1>
      <textarea aria-label="Notas" />
    </BookReader>
  );
}

const heading = () => screen.getByRole("heading", { level: 1 }).textContent;

describe("leitor de receitas", () => {
  beforeEach(() => {
    render(
      <MemoryRouter initialEntries={["/receita/r1"]}>
        <Routes>
          <Route path="/receita/:id" element={<Page />} />
        </Routes>
      </MemoryRouter>,
    );
  });

  it("vira a página com as setas do teclado e para no fim", () => {
    fireEvent.keyDown(document.body, { key: "ArrowLeft" });
    expect(heading()).toBe("Bolo");
    for (let i = 0; i < 4; i++) fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(heading()).toBe("Lasanha");
  });

  it("não vira a página enquanto se digita", () => {
    fireEvent.keyDown(screen.getByLabelText("Notas"), { key: "ArrowRight" });
    expect(heading()).toBe("Bolo");
  });

  it("vai para a página digitada, limitada ao total", () => {
    const field = screen.getByLabelText("Ir para a página");
    fireEvent.change(field, { target: { value: "99" } });
    fireEvent.submit(field);
    expect(heading()).toBe("Lasanha");
  });

  it("busca no índice sem mudar o número da página e abre a receita", () => {
    const index = within(screen.getByRole("navigation", { name: "Índice" }));
    fireEvent.change(index.getByLabelText("Buscar no índice"), { target: { value: "feijao" } });
    const links = index.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0].textContent).toBe("Feijão2");

    fireEvent.click(links[0]);
    expect(heading()).toBe("Feijão");
    expect(links[0].getAttribute("aria-current")).toBe("page");
  });
});

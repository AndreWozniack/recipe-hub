import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { InteractiveBookDemo } from "./InteractiveBookDemo";

afterEach(cleanup);

function renderBook() {
  return render(
    <MemoryRouter>
      <InteractiveBookDemo />
    </MemoryRouter>,
  );
}

describe("InteractiveBookDemo", () => {
  it("exibe a primeira receita, divisões, rodapé de livro e nenhum h1", () => {
    renderBook();

    expect(screen.getByText("Receitas da Família")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Lasanha de domingo da Vó Lúcia" })).toBeInTheDocument();
    expect(screen.getByText("4 porções")).toBeInTheDocument();
    expect(screen.getByText("Molho")).toBeInTheDocument();
    expect(screen.getByText("Montagem")).toBeInTheDocument();
    expect(screen.getByText(/500 g/)).toBeInTheDocument();
    expect(screen.queryByText(/dentes\s+dentes/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Página 1 de 3/)).toBeInTheDocument();
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
  });

  it("recalcula quantidades ao testar para 12 pessoas e volta à base", () => {
    renderBook();

    fireEvent.click(screen.getByRole("button", { name: "Testar para 12 pessoas" }));

    expect(screen.getByText("12 porções")).toBeInTheDocument();
    expect(screen.getByText(/1500 g/)).toBeInTheDocument();
    expect(screen.getByText(/9 dentes/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Voltar para 4 porções" }));

    expect(screen.getByText("4 porções")).toBeInTheDocument();
    expect(screen.getByText(/500 g/)).toBeInTheDocument();
  });

  it("respeita limite mínimo de 1 porção nos controles", () => {
    renderBook();

    const decrease = screen.getByRole("button", { name: "Diminuir porções" });
    fireEvent.click(decrease);
    fireEvent.click(decrease);
    fireEvent.click(decrease);

    expect(screen.getByText("1 porção")).toBeInTheDocument();
    expect(decrease).toBeDisabled();
    expect(screen.getByText(/125 g/)).toBeInTheDocument();
  });

  it("reseta as porções para a base ao trocar de receita", async () => {
    renderBook();

    fireEvent.click(screen.getByRole("button", { name: "Testar para 12 pessoas" }));
    expect(screen.getByText("12 porções")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Pudim" }));

    expect(await screen.findByRole("heading", { level: 3, name: "Pudim de leite condensado" })).toBeInTheDocument();
    expect(screen.getByText("6 porções")).toBeInTheDocument();
    expect(screen.getByText(/Página 3 de 3/)).toBeInTheDocument();
  });

  it("abre prévia de compartilhamento ilustrativa sem links mortos e copia exemplo mesmo sem clipboard", () => {
    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });

    try {
      const { container } = renderBook();

      fireEvent.click(screen.getByRole("button", { name: "Compartilhar" }));

      expect(screen.getByText(/sem precisar de conta/i)).toBeInTheDocument();
      const authLink = screen.getByRole("link", { name: "Criar meu livro para compartilhar" });
      expect(authLink).toHaveAttribute("href", "/auth");

      const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href") ?? "");
      expect(hrefs.some((href) => href.includes("/compartilhar/"))).toBe(false);
      expect(hrefs.some((href) => href.includes("wa.me"))).toBe(false);

      fireEvent.click(screen.getByRole("button", { name: "Copiar exemplo" }));
      expect(screen.getByText("Link de exemplo copiado")).toBeInTheDocument();
    } finally {
      Object.defineProperty(navigator, "clipboard", { value: originalClipboard, configurable: true });
    }
  });
});

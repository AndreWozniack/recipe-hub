import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CaptureShowcase } from "./CaptureShowcase";

afterEach(cleanup);

function renderShowcase() {
  return render(
    <MemoryRouter>
      <CaptureShowcase />
    </MemoryRouter>,
  );
}

describe("CaptureShowcase", () => {
  it("renderiza as 3 origens clicáveis, nenhum h1 e links para as páginas de uso", () => {
    const { container } = renderShowcase();

    expect(screen.getByRole("tab", { name: /Link da internet ou rede social/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Foto do caderno manuscrito/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Texto colado do WhatsApp/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 4, name: "Bolo de cenoura com calda" })).toBeInTheDocument();
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);

    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/importar-receita-da-internet");
    expect(hrefs).toContain("/digitalizar-caderno-de-receitas");
  });

  it("troca o palco para a foto do caderno manuscrito", async () => {
    renderShowcase();

    fireEvent.click(screen.getByRole("tab", { name: /Foto do caderno manuscrito/i }));

    expect(await screen.findByText(/Caderno da família/i)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { level: 4, name: "Pudim da Vó Lúcia" })).toBeInTheDocument();
  });

  it("troca o palco para o texto colado do WhatsApp", async () => {
    renderShowcase();

    fireEvent.click(screen.getByRole("tab", { name: /Texto colado do WhatsApp/i }));

    expect(await screen.findByText(/Tia Helena/i)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { level: 4, name: "Panqueca de domingo" })).toBeInTheDocument();
  });
});

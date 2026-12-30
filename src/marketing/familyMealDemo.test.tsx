import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { FamilyMealDemo } from "./FamilyMealDemo";

afterEach(cleanup);

describe("FamilyMealDemo", () => {
  it("soma as 3 receitas para 12 pessoas nos corredores reais do app", () => {
    render(<FamilyMealDemo />);

    const hortifruti = screen.getByRole("region", { name: "Hortifruti" });
    expect(within(hortifruti).getByText("Alho")).toBeInTheDocument();
    expect(within(hortifruti).getByText(/21\s*dentes/)).toBeInTheDocument();

    const laticinios = screen.getByRole("region", { name: "Laticínios e ovos" });
    expect(within(laticinios).getByText("Leite")).toBeInTheDocument();
    expect(within(laticinios).getByText(/1,7\s*l/)).toBeInTheDocument();
    expect(within(laticinios).getByText("Ovo")).toBeInTheDocument();
    expect(within(laticinios).getByText(/12\s*un/)).toBeInTheDocument();

    const carnes = screen.getByRole("region", { name: "Carnes e peixes" });
    expect(within(carnes).getByText("Carne moída")).toBeInTheDocument();
    expect(within(carnes).getByText(/1,5\s*kg/)).toBeInTheDocument();
    expect(within(carnes).getByText("Frango")).toBeInTheDocument();
    expect(within(carnes).getByText(/2,4\s*kg/)).toBeInTheDocument();
  });

  it("recalcula a lista somada ao mudar para 6 pessoas", () => {
    render(<FamilyMealDemo />);

    fireEvent.click(screen.getByRole("button", { name: "6 pessoas" }));

    const laticinios = screen.getByRole("region", { name: "Laticínios e ovos" });
    expect(within(laticinios).getByText(/6\s*un/)).toBeInTheDocument();
    expect(within(laticinios).getByText(/850\s*ml/)).toBeInTheDocument();
  });

  it("permite desmarcar receitas e impede deixar a lista vazia", () => {
    render(<FamilyMealDemo />);

    const pudimBtn = screen.getByRole("button", { name: /Pudim de leite condensado/ });
    const frangoBtn = screen.getByRole("button", { name: /Frango assado com batatas e alecrim/ });
    const lasanhaBtn = screen.getByRole("button", { name: /Lasanha de domingo da Vó Lúcia/ });

    fireEvent.click(pudimBtn);
    const laticinios = screen.getByRole("region", { name: "Laticínios e ovos" });
    expect(within(laticinios).getByText(/6\s*un/)).toBeInTheDocument();

    fireEvent.click(frangoBtn);
    expect(lasanhaBtn).toBeDisabled();
    expect(screen.queryByRole("region", { name: "Carnes e peixes" })).toBeInTheDocument();
  });

  it("marca e desmarca itens da lista de compras ao clicar", () => {
    render(<FamilyMealDemo />);

    const garlicItem = screen.getByRole("button", { name: /Alho/ });
    expect(garlicItem).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(garlicItem);
    expect(garlicItem).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(garlicItem);
    expect(garlicItem).toHaveAttribute("aria-pressed", "false");
  });
});

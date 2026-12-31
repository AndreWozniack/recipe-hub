import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  fetchOverview: vi.fn(),
  fetchAccount: vi.fn(),
  fetchCatalogQueue: vi.fn(),
  reviewCatalogItem: vi.fn(),
}));

vi.mock("@/lib/adminApi", async (original) => ({
  ...(await original<typeof import("@/lib/adminApi")>()),
  ...api,
}));
vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/pages/NotFound", () => ({ default: () => <p>não encontrada</p> }));

import Admin from "@/pages/Admin";
import { AdminError } from "@/lib/adminApi";

const row = (uid: string, extra = {}) => ({
  uid, email: `${uid}@x.com`, name: null, createdAt: null, lastAccessAt: null, providers: ["google.com"],
  disabled: false, subscriptionStatus: "free", premium: false, aiUsage: 2, aiQuota: 30, ...extra,
});

const overview = {
  totals: { accounts: 2, active30d: 1, subscribers: 1, aiUsesThisMonth: 66 },
  accounts: [row("ana", { premium: true, aiUsage: 64, aiQuota: 150 }), row("semmail", { email: null })],
};

const open = () => render(<MemoryRouter><Admin /></MemoryRouter>);

describe("painel", () => {
  beforeEach(() => {
    api.fetchOverview.mockReset().mockResolvedValue(overview);
    api.fetchAccount.mockReset().mockResolvedValue({
      account: overview.accounts[0], usageByKind: { parseRecipe: 64 }, recipes: 41, publicLinks: 2,
      stripeCustomerId: "cus_1",
    });
    api.reviewCatalogItem.mockReset().mockResolvedValue(undefined);
    api.fetchCatalogQueue.mockReset().mockResolvedValue({
      pending: [{ id: "p1", name: "alho roxo", aliases: [] }],
      approved: [{ id: "a1", name: "alho", aliases: [] }],
    });
  });

  it("mostra totais e contas, usando o id quando não há e-mail", async () => {
    open();
    expect(await screen.findByText("ana@x.com")).toBeTruthy();
    expect(screen.getByText("66")).toBeTruthy();
    expect(screen.getByText("semmail")).toBeTruthy();
    expect(screen.getByText("64 / 150")).toBeTruthy();
  });

  it("busca e avisa quando não acha nada", async () => {
    open();
    await screen.findByText("ana@x.com");
    fireEvent.change(screen.getByLabelText("Buscar usuário"), { target: { value: "ANA" } });
    expect(screen.queryByText("semmail")).toBeNull();
    fireEvent.change(screen.getByLabelText("Buscar usuário"), { target: { value: "zzz" } });
    expect(screen.getByText(/nenhuma conta encontrada/i)).toBeTruthy();
  });

  it("abre o detalhe com link para o Stripe", async () => {
    open();
    fireEvent.click(await screen.findByRole("button", { name: /ana@x\.com/ }));
    expect(await screen.findByText("41")).toBeTruthy();
    expect(screen.getByRole("link", { name: /abrir no stripe/i }).getAttribute("href")).toBe(
      "https://dashboard.stripe.com/customers/cus_1",
    );
    expect(api.fetchAccount).toHaveBeenCalledWith("ana");
  });

  it("quem não é administrador vê página não encontrada", async () => {
    api.fetchOverview.mockRejectedValue(new AdminError(404, "Not found"));
    open();
    expect(await screen.findByText("não encontrada")).toBeTruthy();
  });

  it("aprova um item pendente e o tira da fila", async () => {
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Aprovar alho roxo" }));
    expect(await screen.findByText(/nada para aprovar/i)).toBeTruthy();
    expect(api.reviewCatalogItem).toHaveBeenCalledWith({ action: "approve", id: "p1", name: "alho roxo" });
  });

  it("junta um pendente a um item existente", async () => {
    open();
    fireEvent.change(await screen.findByLabelText("Juntar alho roxo com"), { target: { value: "Alho" } });
    fireEvent.click(screen.getByRole("button", { name: "Juntar alho roxo" }));
    expect(await screen.findByText(/nada para aprovar/i)).toBeTruthy();
    expect(api.reviewCatalogItem).toHaveBeenCalledWith({ action: "merge", id: "p1", into: "a1" });
  });

  it("em falha, permite tentar de novo", async () => {
    api.fetchOverview.mockRejectedValueOnce(new AdminError(503, "Painel ainda não configurado no servidor."));
    open();
    expect(await screen.findByText(/ainda não configurado/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /tentar de novo/i }));
    expect(await screen.findByText("ana@x.com")).toBeTruthy();
  });
});

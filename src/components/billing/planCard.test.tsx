import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ fetchBillingStatus: vi.fn(), startCheckout: vi.fn(), openPortal: vi.fn() }));
vi.mock("@/lib/billingApi", () => api);

import { PlanCard } from "@/components/billing/PlanCard";

const status = (extra = {}) => ({
  status: "free", isPremium: false, aiUsageCount: 30, aiMonthlyQuota: 30, configured: true,
  price: { amount: 990, currency: "brl", interval: "month" }, ...extra,
});
const go = vi.fn();
const open = (path = "/perfil") =>
  render(<MemoryRouter initialEntries={[path]}><PlanCard redirect={go} /></MemoryRouter>);
const button = (name: RegExp) => screen.queryByRole("button", { name });
const flush = () => act(async () => {});

describe("PlanCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchBillingStatus.mockResolvedValue(status());
    api.startCheckout.mockResolvedValue("https://checkout");
    api.openPortal.mockResolvedValue("https://portal");
  });
  afterEach(() => vi.useRealTimers());

  it("grátis: mostra uso, preço e leva ao checkout", async () => {
    open();
    expect(await screen.findByText("IA no mês: 30 de 30")).toBeTruthy();
    expect(screen.getByText(/R\$\s9,90/)).toBeTruthy();
    fireEvent.click(button(/assinar premium/i)!);
    await flush();
    expect(go).toHaveBeenCalledWith("https://checkout");
  });

  it.each(["active", "trialing"])("%s: gerencia pelo portal", async (value) => {
    api.fetchBillingStatus.mockResolvedValue(status({ status: value, isPremium: true }));
    open();
    fireEvent.click(await screen.findByRole("button", { name: /gerenciar assinatura/i }));
    await flush();
    expect(go).toHaveBeenCalledWith("https://portal");
    expect(button(/assinar premium/i)).toBeNull();
  });

  it.each(["past_due", "unpaid", "incomplete"])("%s: pede para atualizar o pagamento", async (value) => {
    api.fetchBillingStatus.mockResolvedValue(status({ status: value }));
    open();
    expect(await screen.findByRole("button", { name: /atualizar pagamento/i })).toBeTruthy();
    expect(button(/assinar premium/i)).toBeNull();
  });

  it.each([{ configured: false, price: null }, { price: null }])("sem venda disponível, só o uso", async (extra) => {
    api.fetchBillingStatus.mockResolvedValue(status(extra));
    open();
    await screen.findByText("IA no mês: 30 de 30");
    expect(button(/assinar premium/i)).toBeNull();
  });

  it("falha na consulta permite tentar de novo", async () => {
    api.fetchBillingStatus.mockRejectedValueOnce(new Error("fora do ar"));
    open();
    fireEvent.click(await screen.findByRole("button", { name: /tentar de novo/i }));
    expect(await screen.findByText("IA no mês: 30 de 30")).toBeTruthy();
  });

  it("volta do pagamento: consulta até o Premium valer", async () => {
    vi.useFakeTimers();
    api.fetchBillingStatus
      .mockResolvedValueOnce(status())
      .mockResolvedValue(status({ status: "active", isPremium: true }));
    open("/perfil?session_id=cs_1");
    await flush();
    expect(screen.getByText(/confirmando assinatura/i)).toBeTruthy();
    expect(button(/assinar premium/i)).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(button(/gerenciar assinatura/i)).toBeTruthy();
  });

  it("volta do pagamento sem confirmação: não oferece assinar de novo", async () => {
    vi.useFakeTimers();
    open("/perfil?session_id=cs_1");
    await act(() => vi.advanceTimersByTimeAsync(31000));
    expect(screen.getByText(/alguns minutos/i)).toBeTruthy();
    expect(button(/assinar premium/i)).toBeNull();
    expect(button(/^atualizar$/i)).toBeTruthy();
    expect(api.fetchBillingStatus.mock.calls.length).toBeLessThanOrEqual(11);
  });
});

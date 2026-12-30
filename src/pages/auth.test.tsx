import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const mocks = vi.hoisted(() => ({ reset: vi.fn(), toast: vi.fn() }));

vi.mock("@/auth/AuthContext", () => ({
  useAuth: () => ({ resetPassword: mocks.reset, loading: false, isAuthenticated: false }),
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));

import Auth from "@/pages/Auth";

const forgot = (email: string) => {
  render(
    <MemoryRouter>
      <Auth />
    </MemoryRouter>,
  );
  if (email) fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.click(screen.getByRole("button", { name: "Esqueci minha senha" }));
};
const title = async () => {
  await waitFor(() => expect(mocks.toast).toHaveBeenCalled());
  return mocks.toast.mock.calls[0][0].title;
};

describe("esqueci minha senha", () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("pede o e-mail antes de enviar", async () => {
    forgot("");
    expect(await title()).toBe("Digite seu e-mail");
    expect(mocks.reset).not.toHaveBeenCalled();
  });

  it("envia o link para o e-mail digitado", async () => {
    forgot("a@b.com");
    expect(await title()).toBe("Confira seu e-mail");
    expect(mocks.reset).toHaveBeenCalledWith("a@b.com");
  });

  it("não revela se a conta existe", async () => {
    mocks.reset.mockRejectedValue(Object.assign(new Error("x"), { code: "auth/user-not-found" }));
    forgot("a@b.com");
    expect(await title()).toBe("Confira seu e-mail");
  });

  it("avisa quando o envio falha", async () => {
    mocks.reset.mockRejectedValue(Object.assign(new Error("x"), { code: "auth/too-many-requests" }));
    forgot("a@b.com");
    expect(await title()).toBe("Não foi possível enviar");
  });
});

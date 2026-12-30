import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  user: null as null | { email: string; emailVerified?: boolean },
  currentUser: { emailVerified: false, reload: vi.fn(), getIdToken: vi.fn() },
  send: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/auth/AuthContext", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock("firebase/app", () => ({ getApp: () => ({}) }));
vi.mock("firebase/auth", () => ({
  getAuth: () => ({ currentUser: mocks.currentUser }),
  sendEmailVerification: mocks.send,
}));

import { VerifyEmailBanner } from "@/components/auth/VerifyEmailBanner";

const unverified = () => (mocks.user = { email: "a@b.com", emailVerified: false });

describe("VerifyEmailBanner", () => {
  afterEach(() => {
    cleanup();
    mocks.currentUser.emailVerified = false;
    vi.resetAllMocks();
  });

  it("não aparece para quem já confirmou nem sem a informação", () => {
    mocks.user = { email: "a@b.com", emailVerified: true };
    const first = render(<VerifyEmailBanner />);
    expect(first.container.innerHTML).toBe("");
    mocks.user = { email: "a@b.com" };
    expect(render(<VerifyEmailBanner />).container.innerHTML).toBe("");
  });

  it("envia o e-mail de confirmação", async () => {
    unverified();
    render(<VerifyEmailBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Enviar e-mail" }));
    await waitFor(() => expect(mocks.send).toHaveBeenCalledWith(mocks.currentUser));
  });

  it("depois de confirmar, renova o token e some", async () => {
    unverified();
    mocks.currentUser.reload.mockImplementation(async () => {
      mocks.currentUser.emailVerified = true;
    });
    const view = render(<VerifyEmailBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Já confirmei" }));
    await waitFor(() => expect(view.container.innerHTML).toBe(""));
    expect(mocks.currentUser.getIdToken).toHaveBeenCalledWith(true);
  });

  it("continua na tela enquanto não confirmar", async () => {
    unverified();
    render(<VerifyEmailBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Já confirmei" }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Já confirmei" })).toBeTruthy();
  });
});

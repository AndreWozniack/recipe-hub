import { afterEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  currentUser: null as null | { getIdToken: () => Promise<string> },
}));

vi.mock("firebase/app", () => ({ getApp: () => ({}) }));
vi.mock("firebase/auth", () => ({ getAuth: () => auth }));
const appCheck = vi.hoisted(() => ({ init: vi.fn(() => ({})), getToken: vi.fn() }));
vi.mock("firebase/app-check", () => ({
  initializeAppCheck: appCheck.init,
  getToken: appCheck.getToken,
  ReCaptchaEnterpriseProvider: class {},
}));

import { convertTextToSteps, parseRecipeFromPhoto, parseRecipeFromUrl, parseRecipeWithAI } from "@/lib/recipeAI";
import { generateStructuredCookMode } from "@/lib/recipeCookAI";
import { aiHeaders } from "@/lib/aiAuth";

const calls = [
  ["parseRecipeFromPhoto", () => parseRecipeFromPhoto({ image: "abc", mediaType: "image/jpeg" })],
  ["parseRecipeWithAI", () => parseRecipeWithAI("x".repeat(60))],
  ["parseRecipeFromUrl", () => parseRecipeFromUrl("https://example.com/bolo")],
  ["convertTextToSteps", () => convertTextToSteps("Misture tudo e asse.")],
  [
    "generateStructuredCookMode",
    () => generateStructuredCookMode({ title: "Bolo", ingredients: [], steps: ["Asse"] } as never),
  ],
] as const;

function stubFetch() {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("App Check", () => {
  afterEach(() => {
    auth.currentUser = null;
    vi.resetModules();
    appCheck.getToken.mockReset();
  });

  // Módulo novo a cada caso: o App Check é iniciado uma vez por página.
  const headers = async (siteKey: string) => {
    auth.currentUser = { getIdToken: async () => "tok" };
    const { initAppCheck } = await import("@/lib/appCheck");
    initAppCheck({} as never, siteKey);
    return (await import("@/lib/aiAuth")).aiHeaders();
  };

  it("sem chave cadastrada não envia o cabeçalho", async () => {
    expect(await headers("")).not.toHaveProperty("X-Firebase-AppCheck");
    expect(appCheck.getToken).not.toHaveBeenCalled();
  });

  it("visitante não carrega o reCAPTCHA: só o primeiro pedido à API", async () => {
    appCheck.init.mockClear();
    const { appCheckHeader, initAppCheck } = await import("@/lib/appCheck");
    initAppCheck({} as never, "chave");
    expect(appCheck.init).not.toHaveBeenCalled();
    appCheck.getToken.mockResolvedValue({ token: "t" });
    await appCheckHeader();
    await appCheckHeader();
    expect(appCheck.init).toHaveBeenCalledTimes(1);
  });

  it("com chave envia o token do app", async () => {
    appCheck.getToken.mockResolvedValue({ token: "app-tok" });
    expect((await headers("chave"))["X-Firebase-AppCheck"]).toBe("app-tok");
  });

  it("falha do reCAPTCHA não impede o pedido: quem decide é a API", async () => {
    appCheck.getToken.mockRejectedValue(new Error("bloqueado"));
    expect(await headers("chave")).not.toHaveProperty("X-Firebase-AppCheck");
  });
});

describe("token depois de confirmar o e-mail", () => {
  afterEach(() => {
    auth.currentUser = null;
  });

  it.each([
    [false, "novo"],
    [true, "velho"],
  ])("claim email_verified=%s usa o token %s", async (claim, expected) => {
    auth.currentUser = {
      emailVerified: true,
      getIdTokenResult: async () => ({ claims: { email_verified: claim } }),
      getIdToken: async (force?: boolean) => (force ? "novo" : "velho"),
    } as never;

    expect((await aiHeaders()).Authorization).toBe(`Bearer ${expected}`);
  });
});

describe("chamadas de IA autenticadas", () => {
  afterEach(() => {
    auth.currentUser = null;
    vi.unstubAllGlobals();
  });

  it.each(calls)("%s envia o token do Firebase", async (_name, call) => {
    auth.currentUser = { getIdToken: async () => "tok-123" };
    const fetchMock = stubFetch();

    await call();

    expect(fetchMock.mock.calls[0]?.[1].headers.Authorization).toBe("Bearer tok-123");
  });

  it.each(calls)("%s não chama a API sem usuário logado", async (_name, call) => {
    const fetchMock = stubFetch();

    await expect(call()).rejects.toThrow("Entre na sua conta para usar a IA.");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

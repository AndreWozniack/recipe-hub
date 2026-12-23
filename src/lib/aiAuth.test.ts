import { afterEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  currentUser: null as null | { getIdToken: () => Promise<string> },
}));

vi.mock("firebase/app", () => ({ getApp: () => ({}) }));
vi.mock("firebase/auth", () => ({ getAuth: () => auth }));

import { convertTextToSteps, parseRecipeFromPhoto, parseRecipeFromUrl, parseRecipeWithAI } from "@/lib/recipeAI";
import { generateStructuredCookMode } from "@/lib/recipeCookAI";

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

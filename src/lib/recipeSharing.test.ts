import { describe, expect, it } from "vitest";
import { shareIdFromUrl } from "@/lib/recipeSharing";

describe("shareIdFromUrl", () => {
  it("acha o id em um link de receita compartilhada", () => {
    expect(shareIdFromUrl("https://site.com/compartilhar/abc123")).toBe("abc123");
    expect(shareIdFromUrl("https://site.com/compartilhar/abc123/?utm=1")).toBe("abc123");
  });

  it("ignora links de outras páginas", () => {
    expect(shareIdFromUrl("https://site.com/bolo")).toBeNull();
    expect(shareIdFromUrl("2 ovos")).toBeNull();
  });
});

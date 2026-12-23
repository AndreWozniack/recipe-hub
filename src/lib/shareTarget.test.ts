import { describe, expect, it } from "vitest";
import { parseShared } from "@/lib/shareTarget";

const parse = (query: string) => parseShared(new URLSearchParams(query));

describe("parseShared", () => {
  it("usa o parâmetro url", () => {
    expect(parse("url=https%3A%2F%2Fsite.com%2Fbolo")).toEqual({ url: "https://site.com/bolo" });
  });

  it("acha o link dentro do texto, como o Android envia", () => {
    expect(parse("text=Olha+essa%3A+https%3A%2F%2Finstagram.com%2Fp%2Fabc")).toEqual({
      url: "https://instagram.com/p/abc",
    });
  });

  it("sem link, devolve o texto", () => {
    expect(parse("title=Bolo&text=2+ovos")).toEqual({ text: "Bolo\n2 ovos" });
  });

  it("vazio devolve null", () => {
    expect(parse("")).toBeNull();
  });
});

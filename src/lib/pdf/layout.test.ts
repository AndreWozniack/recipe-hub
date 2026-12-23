import { describe, expect, it } from "vitest";
import { fitsOnePage, splitColumns } from "@/lib/pdf/layout";

describe("fitsOnePage", () => {
  it("uma divisão curta fica inteira", () => {
    expect(fitsOnePage(["Refogue a cebola.", "Junte a farinha."], 11, 1)).toBe(true);
  });

  it("uma divisão maior que a página pode ser quebrada", () => {
    expect(fitsOnePage(Array(30).fill("x".repeat(200)), 11, 1)).toBe(false);
  });

  it("letra grande ocupa mais", () => {
    const rows = Array(13).fill("x".repeat(160));
    expect(fitsOnePage(rows, 11, 1)).toBe(true);
    expect(fitsOnePage(rows, 13, 1)).toBe(false);
  });
});

describe("splitColumns", () => {
  it("preenche a coluna da esquerda primeiro, para ler de cima para baixo", () => {
    expect(splitColumns([1, 2, 3, 4, 5])).toEqual([[1, 2, 3], [4, 5]]);
    expect(splitColumns([1])).toEqual([[1], []]);
  });
});

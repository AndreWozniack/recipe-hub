import { describe, expect, it } from "vitest";
import { fitWithin } from "@/lib/photo";

describe("fitWithin", () => {
  it("reduz mantendo a proporção e não amplia imagem pequena", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});

import { describe, expect, it } from "vitest";
import { computeTargetSize, isStorageImageUrl } from "./recipeImages";

describe("recipeImages", () => {
  it("reduz mantendo proporção", () => {
    expect(computeTargetSize(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(computeTargetSize(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  });
  it("não amplia imagens pequenas", () => {
    expect(computeTargetSize(800, 600)).toEqual({ width: 800, height: 600 });
  });
  it("reconhece URLs do Firebase Storage", () => {
    expect(isStorageImageUrl("https://firebasestorage.googleapis.com/v0/b/x/o/y")).toBe(true);
    expect(isStorageImageUrl("https://site.com/a.jpg")).toBe(false);
    expect(isStorageImageUrl(undefined)).toBe(false);
  });
});

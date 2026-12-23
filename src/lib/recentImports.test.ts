import { beforeEach, describe, expect, it, vi } from "vitest";
import { addRecentImport, listRecentImports } from "@/lib/recentImports";

// O jsdom daqui não expõe localStorage (o do Node tem precedência).
const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, value),
  clear: () => store.clear(),
});

const recipe = (title: string) => ({ title }) as never;

describe("recentImports", () => {
  beforeEach(() => localStorage.clear());

  it("guarda o mais novo primeiro, no máximo 10", () => {
    for (let i = 1; i <= 12; i++) addRecentImport("u1", recipe(`R${i}`));
    const titles = listRecentImports("u1").map((item) => item.recipe.title);
    expect(titles).toHaveLength(10);
    expect(titles[0]).toBe("R12");
    expect(titles[9]).toBe("R3");
  });

  it("título repetido não duplica", () => {
    addRecentImport("u1", recipe("Bolo"));
    addRecentImport("u1", recipe("Bolo"));
    expect(listRecentImports("u1")).toHaveLength(1);
  });

  it("separa por conta e ignora sem conta", () => {
    addRecentImport("u1", recipe("Bolo"));
    addRecentImport(undefined, recipe("Pão"));
    expect(listRecentImports("u2")).toEqual([]);
    expect(listRecentImports(undefined)).toEqual([]);
  });

  it("conteúdo corrompido vira lista vazia", () => {
    localStorage.setItem("recentImports:u1", "{x");
    expect(listRecentImports("u1")).toEqual([]);
  });
});

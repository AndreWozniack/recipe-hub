import { afterEach, describe, expect, it, vi } from "vitest";
import { clearOfflineData, loadOfflineData, saveOfflineData } from "@/lib/offlineCache";

const data = {
  recipes: [{ id: "r1", title: "Bolo", createdAt: new Date("2026-01-02") }],
  folders: [{ id: "f1", name: "Doces", createdAt: new Date("2026-01-01") }],
  shoppingList: [{ recipeId: "r1", recipeName: "Bolo" }],
  extraItems: [],
} as never;

// O jsdom daqui não expõe localStorage (o do Node tem precedência).
const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  get length() {
    return store.size;
  },
  key: (i: number) => [...store.keys()][i] ?? null,
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
});

describe("offlineCache", () => {
  afterEach(() => localStorage.clear());

  it("guarda por usuário e devolve datas como Date", () => {
    saveOfflineData("u1", data);
    const loaded = loadOfflineData("u1");
    expect(loaded?.recipes[0]?.createdAt).toBeInstanceOf(Date);
    expect(loaded?.folders[0]?.createdAt).toBeInstanceOf(Date);
    expect(loadOfflineData("u2")).toBeNull();
  });

  it("apaga só os dados do app", () => {
    saveOfflineData("u1", data);
    localStorage.setItem("outra", "1");
    clearOfflineData();
    expect(loadOfflineData("u1")).toBeNull();
    expect(localStorage.getItem("outra")).toBe("1");
  });

  it("ignora conteúdo corrompido", () => {
    localStorage.setItem("hub-offline:u1", "{");
    expect(loadOfflineData("u1")).toBeNull();
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, unknown>();
const get = vi.fn(async (path: string) => ({ val: () => store.get(path) ?? null }));

vi.mock("firebase/app", () => ({ getApp: () => ({}) }));
vi.mock("firebase/auth", () => ({ getAuth: () => ({ currentUser: { uid: "ana" } }) }));
vi.mock("firebase/database", () => ({
  getDatabase: () => ({}),
  ref: (_db: unknown, path: string) => path,
  set: async (path: string, value: unknown) => void store.set(path, value),
  get: (path: string) => get(path),
}));

import {
  MAX_DATA_URL_LENGTH,
  computeTargetSize,
  isStoredImage,
  loadStoredImage,
  uploadRecipeImage,
} from "./recipeImages";

const jpeg = (size = 4) => new Blob([new Uint8Array(size)], { type: "image/jpeg" });

describe("recipeImages", () => {
  beforeEach(() => {
    store.clear();
    get.mockClear();
  });

  it("reduz mantendo proporção", () => {
    expect(computeTargetSize(4000, 3000)).toEqual({ width: 800, height: 600 });
    expect(computeTargetSize(3000, 4000)).toEqual({ width: 600, height: 800 });
  });

  it("não amplia imagens pequenas", () => {
    expect(computeTargetSize(640, 480)).toEqual({ width: 640, height: 480 });
  });

  it("guarda a foto no banco e lê de volta", async () => {
    const url = await uploadRecipeImage(jpeg());
    expect(url).toMatch(/^rtdb:ana\/[\w-]+$/);
    expect(isStoredImage(url)).toBe(true);
    await expect(loadStoredImage(url)).resolves.toBe("data:image/jpeg;base64,AAAAAA==");
  });

  it("recusa foto grande demais", async () => {
    await expect(uploadRecipeImage(jpeg(MAX_DATA_URL_LENGTH))).rejects.toThrow("grande");
    expect(store.size).toBe(0);
  });

  it("não lê caminhos fora da pasta de fotos", async () => {
    await expect(loadStoredImage("rtdb:../users/ana")).resolves.toBeUndefined();
    expect(get).not.toHaveBeenCalled();
  });

  it("ignora conteúdo que não é imagem", async () => {
    store.set("recipeImages/ana/x", "javascript:alert(1)");
    await expect(loadStoredImage("rtdb:ana/x")).resolves.toBeUndefined();
  });
});

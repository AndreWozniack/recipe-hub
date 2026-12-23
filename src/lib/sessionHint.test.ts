import { afterEach, describe, expect, it, vi } from "vitest";
import { hasSessionHint, SESSION_KEY, setSessionHint } from "./sessionHint";

// O Node novo esconde o localStorage do jsdom: usa um falso.
function fakeStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("sessionHint", () => {
  it("grava e remove a marca", () => {
    vi.stubGlobal("localStorage", fakeStorage());
    setSessionHint(true);
    expect(localStorage.getItem(SESSION_KEY)).toBe("1");
    expect(hasSessionHint()).toBe(true);
    setSessionHint(false);
    expect(hasSessionHint()).toBe(false);
  });

  it("não lança com o armazenamento bloqueado", () => {
    const blocked = () => {
      throw new Error("SecurityError");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
    expect(() => setSessionHint(true)).not.toThrow();
    expect(() => setSessionHint(false)).not.toThrow();
    expect(hasSessionHint()).toBe(false);
  });
});

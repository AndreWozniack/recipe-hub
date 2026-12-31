import { describe, expect, it, vi } from "vitest";
import { QuotaError, RateLimitError } from "@/lib/aiError";
import { BatchResult, runBatch, splitLinks, splitTexts } from "./batchImport";

function run(importOne: (index: number) => Promise<{ id: string; title: string }>, count = 3) {
  const results: BatchResult[] = [];
  const sleep = vi.fn(async () => {});
  const done = runBatch({
    indexes: [...Array(count).keys()],
    importOne,
    onUpdate: (index, result) => {
      results[index] = result;
    },
    isCancelled: () => false,
    sleep,
  });
  return { results, sleep, done };
}
const ok = async (i: number) => ({ id: String(i), title: `R${i}` });

describe("separação do lote", () => {
  it("pega os links sem repetir", () => {
    expect(splitLinks("https://a.com/1\n\nveja https://a.com/2 https://a.com/1")).toEqual([
      "https://a.com/1",
      "https://a.com/2",
    ]);
  });

  it("divide os textos nas linhas de traços", () => {
    expect(splitTexts("Bolo\n- ovo\n---\nPão\n -----\n")).toEqual(["Bolo\n- ovo", "Pão"]);
  });
});

describe("runBatch", () => {
  it("segue depois de uma falha", async () => {
    const { results, done } = run(async (i) => {
      if (i === 1) throw new Error("página fora do ar");
      return ok(i);
    });
    await done;
    expect(results.map((r) => r.status)).toEqual(["saved", "failed", "saved"]);
    expect(results[1].error).toBe("página fora do ar");
  });

  it("espera e repete quando bate o limite por minuto", async () => {
    let calls = 0;
    const { results, sleep, done } = run(async (i) => {
      if (calls++ === 0) throw new RateLimitError("calma");
      return ok(i);
    }, 1);
    await done;
    expect(sleep).toHaveBeenCalledWith(60_000);
    expect(results[0].status).toBe("saved");
  });

  it("para tudo quando a cota do mês acaba", async () => {
    const importOne = vi.fn(async () => {
      throw new QuotaError("sem cota");
    });
    const { results, done } = run(importOne);
    await expect(done).resolves.toEqual({ quotaError: "sem cota" });
    expect(importOne).toHaveBeenCalledTimes(1);
    expect(results).toHaveLength(1);
  });
});

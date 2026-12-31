import { QuotaError, RateLimitError } from "@/lib/aiError";

export const MAX_BATCH = 30;
const RETRY_WAIT_MS = 60_000;
const MAX_RETRIES = 3;

export type BatchStatus = "waiting" | "working" | "paused" | "saved" | "failed";

export interface BatchResult {
  status: BatchStatus;
  title?: string;
  recipeId?: string;
  error?: string;
}

/** Um link por linha, sem repetidos. */
export function splitLinks(value: string): string[] {
  return [...new Set(value.split(/\s+/).filter((part) => /^https?:\/\//i.test(part)))];
}

/** Receitas coladas de uma vez, separadas por uma linha só com traços. */
export function splitTexts(value: string): string[] {
  return value
    .split(/^\s*-{3,}\s*$/m)
    .map((part) => part.trim())
    .filter(Boolean);
}

interface RunOptions {
  indexes: number[];
  importOne: (index: number) => Promise<{ id: string; title: string }>;
  onUpdate: (index: number, result: BatchResult) => void;
  isCancelled: () => boolean;
  sleep?: (ms: number) => Promise<void>;
}

/** Uma por vez: o servidor limita pedidos por minuto e por mês. */
export async function runBatch({
  indexes,
  importOne,
  onUpdate,
  isCancelled,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}: RunOptions): Promise<{ quotaError?: string }> {
  for (const index of indexes) {
    if (isCancelled()) return {};
    onUpdate(index, { status: "working" });
    for (let attempt = 0; ; attempt++) {
      try {
        const saved = await importOne(index);
        onUpdate(index, { status: "saved", recipeId: saved.id, title: saved.title });
        break;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Erro ao importar.";
        if (error instanceof RateLimitError && attempt < MAX_RETRIES && !isCancelled()) {
          onUpdate(index, { status: "paused" });
          await sleep(RETRY_WAIT_MS);
          if (isCancelled()) return {};
          onUpdate(index, { status: "working" });
          continue;
        }
        onUpdate(index, { status: "failed", error: message });
        // Sem cota, as próximas falhariam do mesmo jeito.
        if (error instanceof QuotaError) return { quotaError: message };
        break;
      }
    }
  }
  return {};
}

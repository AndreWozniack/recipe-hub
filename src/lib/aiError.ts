/** Cota mensal de IA esgotada: a tela oferece ver o plano. */
export class QuotaError extends Error {}

/** Muitos pedidos em sequência: vale esperar e repetir. */
export class RateLimitError extends Error {}

export async function aiError(response: Response, fallback: string): Promise<Error> {
  const data = (await response.json().catch(() => ({}))) as { error?: string; message?: string; code?: string };
  const message = data.error || data.message || fallback;
  if (data.code === "QUOTA_EXCEEDED") return new QuotaError(message);
  return response.status === 429 ? new RateLimitError(message) : new Error(message);
}

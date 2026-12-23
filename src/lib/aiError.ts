/** Cota mensal de IA esgotada: a tela oferece ver o plano. */
export class QuotaError extends Error {}

export async function aiError(response: Response, fallback: string): Promise<Error> {
  const data = (await response.json().catch(() => ({}))) as { error?: string; message?: string; code?: string };
  const message = data.error || data.message || fallback;
  return data.code === "QUOTA_EXCEEDED" ? new QuotaError(message) : new Error(message);
}

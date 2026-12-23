import { aiHeaders } from "@/lib/aiAuth";

// Variável global definida pelo Vite em tempo de build
declare const __API_ENDPOINT__: string;

export interface BillingStatus {
  status: string;
  isPremium: boolean;
  aiUsageCount: number;
  aiMonthlyQuota: number;
  configured: boolean;
  price: { amount: number; currency: string; interval: string } | null;
}

async function call<T>(path: string, method: "GET" | "POST"): Promise<T> {
  const response = await fetch(__API_ENDPOINT__.replace("/parseRecipe", path), {
    method,
    headers: await aiHeaders(),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? "Não foi possível falar com o servidor.");
  return body as T;
}

export const fetchBillingStatus = () => call<BillingStatus>("/billing/status", "GET");
export const startCheckout = async () => (await call<{ url: string }>("/billing/checkout", "POST")).url;
export const openPortal = async () => (await call<{ url: string }>("/billing/portal", "POST")).url;

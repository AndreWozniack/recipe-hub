import { aiHeaders } from "@/lib/aiAuth";

// Variável global definida pelo Vite em tempo de build
declare const __API_ENDPOINT__: string;

export interface AccountRow {
  uid: string;
  email: string | null;
  name: string | null;
  createdAt: string | null;
  lastAccessAt: string | null;
  providers: string[];
  disabled: boolean;
  subscriptionStatus: string;
  premium: boolean;
  aiUsage: number;
  aiQuota: number;
}

export interface Overview {
  totals: { accounts: number; active30d: number; subscribers: number; aiUsesThisMonth: number };
  accounts: AccountRow[];
}

export interface AccountDetail {
  account: AccountRow;
  usageByKind: Record<string, number>;
  recipes: number;
  publicLinks: number;
  stripeCustomerId: string | null;
}

export class AdminError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function get<T>(path: string): Promise<T> {
  const response = await fetch(__API_ENDPOINT__.replace("/parseRecipe", path), {
    headers: await aiHeaders(),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new AdminError(response.status, body.error ?? "Erro ao consultar o painel.");
  return body as T;
}

export const fetchOverview = () => get<Overview>("/admin/overview");

export const fetchAccount = (uid: string) => get<AccountDetail>(`/admin/user?uid=${encodeURIComponent(uid)}`);

export interface CatalogEntry {
  id: string;
  name: string;
  aliases: string[];
}

export interface CatalogQueue {
  pending: CatalogEntry[];
  approved: CatalogEntry[];
}

export type CatalogReview =
  | { action: "approve"; id: string; name?: string }
  | { action: "reject"; id: string }
  | { action: "merge"; id: string; into: string };

export const fetchCatalogQueue = () => get<CatalogQueue>("/admin/ingredients");

export async function reviewCatalogItem(review: CatalogReview): Promise<void> {
  const response = await fetch(__API_ENDPOINT__.replace("/parseRecipe", "/admin/ingredients"), {
    method: "POST",
    headers: await aiHeaders(),
    body: JSON.stringify(review),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new AdminError(response.status, body.error ?? "Erro ao salvar.");
  }
}

const checks = new Map<string, Promise<boolean>>();

/** Uma consulta por conta e sessão; qualquer falha conta como "não". */
export function isAdmin(uid: string): Promise<boolean> {
  let check = checks.get(uid);
  if (!check) {
    check = get("/admin/me").then(
      () => true,
      (error) => {
        // Falha de rede não é resposta: tenta de novo na próxima abertura.
        if (!(error instanceof AdminError)) checks.delete(uid);
        return false;
      },
    );
    checks.set(uid, check);
  }
  return check;
}

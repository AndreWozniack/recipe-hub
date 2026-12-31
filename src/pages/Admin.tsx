import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { Header } from "@/components/layout/Header";
import NotFound from "@/pages/NotFound";
import { CatalogQueueSection } from "@/components/admin/CatalogQueueSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AccountDetail, AccountRow, AdminError, fetchAccount, fetchOverview, Overview } from "@/lib/adminApi";

const KINDS: Record<string, string> = {
  parseRecipe: "Importar texto",
  parseRecipeFromUrl: "Importar link",
  parseRecipeFromImage: "Importar foto",
  convertToSteps: "Gerar passos",
  generateCookMode: "Modo cozinha",
};

const PROVIDERS: Record<string, string> = { "google.com": "Google", password: "E-mail e senha" };

const date = (value: string | null) => (value ? new Date(value).toLocaleDateString("pt-BR") : "nunca");
const label = (account: AccountRow) => account.email || account.name || account.uid;
const message = (error: unknown) => (error instanceof Error ? error.message : "Erro inesperado.");

function Detail({ uid, onClose }: { uid: string; onClose: () => void }) {
  const [detail, setDetail] = useState<AccountDetail>();
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    fetchAccount(uid).then(setDetail, (reason) => setError(message(reason)));
  }, [uid]);
  useEffect(load, [load]);

  const account = detail?.account;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="break-all">{account ? label(account) : "Conta"}</DialogTitle>
          <DialogDescription className="break-all">ID {uid}</DialogDescription>
        </DialogHeader>
        {error ? (
          <div className="space-y-3 text-sm">
            <p>{error}</p>
            <Button onClick={load}>Tentar de novo</Button>
          </div>
        ) : !detail || !account ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
        ) : (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-2 text-sm">
              {(
                [
                  ["Nome", account.name || "sem nome"],
                  ["Plano", account.premium ? "Premium" : "Grátis"],
                  ["Criada em", date(account.createdAt)],
                  ["Último acesso", date(account.lastAccessAt)],
                  ["Login", account.providers.map((id) => PROVIDERS[id] ?? id).join(", ") || "sem provedor"],
                  ["Situação", account.disabled ? "Desativada" : "Ativa"],
                  ["Receitas", detail.recipes],
                  ["Links públicos", detail.publicLinks],
                  ["IA no mês", `${account.aiUsage} / ${account.aiQuota}`],
                  ...Object.entries(detail.usageByKind).map(([kind, count]) => [KINDS[kind] ?? kind, count]),
                ] as [string, string | number][]
              ).map(([term, value]) => (
                <div key={term}>
                  <dt className="text-muted-foreground">{term}</dt>
                  <dd className="break-words font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            {detail.stripeCustomerId && (
              <Button asChild variant="outline" className="w-full gap-2">
                <a
                  href={`https://dashboard.stripe.com/customers/${detail.stripeCustomerId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink className="h-4 w-4" />
                  Abrir no Stripe
                </a>
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function Admin() {
  const [overview, setOverview] = useState<Overview>();
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(undefined);
    fetchOverview()
      .then(setOverview, setError)
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  if (error instanceof AdminError && (error.status === 404 || error.status === 401)) return <NotFound />;

  const term = search.trim().toLowerCase();
  const accounts = (overview?.accounts ?? []).filter((account) =>
    `${account.email ?? ""} ${account.name ?? ""} ${account.uid}`.toLowerCase().includes(term),
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto max-w-4xl space-y-6 px-4 py-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold">Painel</h1>
          <Button variant="outline" size="sm" className="gap-2" onClick={load} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>

        {error ? (
          <div className="space-y-3 rounded-2xl border border-border p-4">
            <p>{message(error)}</p>
            <Button onClick={load}>Tentar de novo</Button>
          </div>
        ) : !overview ? (
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  ["Contas", overview.totals.accounts],
                  ["Ativas em 30 dias", overview.totals.active30d],
                  ["Assinantes", overview.totals.subscribers],
                  ["Usos de IA no mês", overview.totals.aiUsesThisMonth],
                ] as const
              ).map(([title, value]) => (
                <div key={title} className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-sm text-muted-foreground">{title}</p>
                  <p className="text-2xl font-semibold">{value}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label htmlFor="account-search">Buscar usuário</Label>
              <Input
                id="account-search"
                placeholder="nome, e-mail ou ID"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            {accounts.length === 0 ? (
              <p className="text-muted-foreground">Nenhuma conta encontrada.</p>
            ) : (
              <ul className="space-y-2">
                {accounts.map((account) => (
                  <li key={account.uid}>
                    <button
                      type="button"
                      onClick={() => setSelected(account.uid)}
                      className="grid w-full grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-4 text-left text-sm hover:bg-secondary/60 sm:grid-cols-[1fr_6rem_6rem_7rem]"
                    >
                      <span className="col-span-3 break-all font-medium sm:col-span-1">{label(account)}</span>
                      <span>
                        <Badge variant={account.premium ? "default" : "secondary"}>
                          {account.premium ? "Premium" : "Grátis"}
                        </Badge>
                      </span>
                      <span title="Uso de IA no mês">
                        {account.aiUsage} / {account.aiQuota}
                      </span>
                      <span className="text-muted-foreground" title="Último acesso">
                        {date(account.lastAccessAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <CatalogQueueSection />
          </>
        )}
      </main>
      {selected && <Detail uid={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

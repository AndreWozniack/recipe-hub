import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LegalLinks } from "@/components/LegalLinks";
import { BillingStatus, fetchBillingStatus, openPortal, startCheckout } from "@/lib/billingApi";

const POLL_MS = 3000;
const POLL_TRIES = 10;
const PENDING = new Set(["past_due", "unpaid", "incomplete"]);

const money = (price: NonNullable<BillingStatus["price"]>) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: price.currency.toUpperCase() }).format(
    price.amount / 100,
  ) + (price.interval === "year" ? "/ano" : "/mês");

// A cota vira no dia 1º em UTC, como na API.
const renewal = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  });
};

const message = (error: unknown) => (error instanceof Error ? error.message : "Erro inesperado.");

export function PlanCard({ redirect = (url: string) => window.location.assign(url) }) {
  const [params, setParams] = useSearchParams();
  // Voltou do Checkout: o Premium só vale depois que o webhook chega à API.
  const [returned] = useState(() => params.has("session_id"));
  const [confirming, setConfirming] = useState(returned);
  const [data, setData] = useState<BillingStatus>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const next = await fetchBillingStatus();
      setData(next);
      return next;
    } catch (reason) {
      setError(message(reason));
    }
  }, []);

  useEffect(() => {
    if (!returned) {
      void load();
      return;
    }
    setParams({}, { replace: true });
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    const poll = async (tries: number) => {
      const next = await load();
      if (!active) return;
      if (next?.isPremium || tries >= POLL_TRIES) setConfirming(false);
      else timer = setTimeout(() => void poll(tries + 1), POLL_MS);
    };
    void poll(0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // Roda uma vez: limpar a URL não pode reiniciar a confirmação.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = async (request: () => Promise<string>) => {
    setBusy(true);
    try {
      redirect(await request());
    } catch (reason) {
      toast.error(message(reason));
      void load();
    } finally {
      setBusy(false);
    }
  };

  const usage = data ? `IA no mês: ${data.aiUsageCount} de ${data.aiMonthlyQuota}` : "";

  return (
    <Card id="plano">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Plano {data && (data.isPremium ? "Premium" : PENDING.has(data.status) ? "Premium" : "grátis")}
          {data?.isPremium && <Badge>ativo</Badge>}
          {data && PENDING.has(data.status) && <Badge variant="destructive">pendente</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!data ? (
          error ? (
            <div className="space-y-2 text-sm">
              <p>{error}</p>
              <Button variant="outline" onClick={() => void load()}>
                Tentar de novo
              </Button>
            </div>
          ) : (
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          )
        ) : (
          <>
            <div className="space-y-1">
              <p className="text-sm font-medium">{usage}</p>
              <Progress value={Math.min(100, (data.aiUsageCount / data.aiMonthlyQuota) * 100)} aria-label={usage} />
              <p className="text-xs text-muted-foreground">
                Renova em {renewal()}. Inclui o modo cozinha, gerado automaticamente ao salvar receitas.
              </p>
            </div>

            {data.isPremium ? (
              <Button variant="outline" className="w-full gap-2" disabled={busy} onClick={() => void go(openPortal)}>
                Gerenciar assinatura
                <ExternalLink className="h-4 w-4" />
              </Button>
            ) : PENDING.has(data.status) ? (
              <div className="space-y-2">
                <p className="text-sm">Não conseguimos cobrar seu pagamento. Por enquanto vale o limite grátis.</p>
                <Button className="w-full gap-2" disabled={busy} onClick={() => void go(openPortal)}>
                  Atualizar pagamento
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            ) : confirming ? (
              <p className="flex items-center gap-2 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                Confirmando assinatura...
              </p>
            ) : returned ? (
              <div className="space-y-2 text-sm">
                <p>O pagamento pode levar alguns minutos para ser confirmado.</p>
                <Button variant="outline" onClick={() => void load()}>
                  Atualizar
                </Button>
              </div>
            ) : data.configured && data.price ? (
              <div className="space-y-2">
                <p className="text-sm">
                  Premium: 150 usos de IA por mês por <strong>{money(data.price)}</strong>
                </p>
                <Button className="w-full" disabled={busy} onClick={() => void go(startCheckout)}>
                  Assinar Premium
                </Button>
              </div>
            ) : null}
          </>
        )}
        <LegalLinks />
      </CardContent>
    </Card>
  );
}

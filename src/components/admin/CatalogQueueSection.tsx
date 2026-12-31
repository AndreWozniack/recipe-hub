import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CatalogEntry,
  CatalogQueue,
  CatalogReview,
  fetchCatalogQueue,
  reviewCatalogItem,
} from "@/lib/adminApi";

const PAGE = 20;
const APPROVED_LIST = "catalog-approved";
const message = (error: unknown) => (error instanceof Error ? error.message : "Erro inesperado.");

function PendingItem({
  item,
  approved,
  onReview,
}: {
  item: CatalogEntry;
  approved: CatalogEntry[];
  onReview: (review: CatalogReview) => Promise<void>;
}) {
  const [name, setName] = useState(item.name);
  const [into, setInto] = useState("");
  const [busy, setBusy] = useState(false);
  const target = approved.find((a) => a.name.toLowerCase() === into.trim().toLowerCase());

  const run = async (review: CatalogReview) => {
    setBusy(true);
    try {
      await onReview(review);
    } catch (error) {
      toast.error(message(error));
      setBusy(false);
    }
  };

  return (
    <li className="space-y-2 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap gap-2">
        <Input
          aria-label={`Nome de ${item.name}`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="min-w-40 flex-1"
        />
        <Button
          size="sm"
          aria-label={`Aprovar ${item.name}`}
          disabled={busy || !name.trim()}
          onClick={() => void run({ action: "approve", id: item.id, name })}
        >
          Aprovar
        </Button>
        <Button
          size="sm"
          variant="outline"
          aria-label={`Recusar ${item.name}`}
          disabled={busy}
          onClick={() => void run({ action: "reject", id: item.id })}
        >
          Recusar
        </Button>
      </div>
      <div className="flex gap-2">
        <Input
          aria-label={`Juntar ${item.name} com`}
          placeholder="Ou juntar com um item existente"
          list={APPROVED_LIST}
          value={into}
          onChange={(event) => setInto(event.target.value)}
          className="flex-1"
        />
        <Button
          size="sm"
          variant="secondary"
          aria-label={`Juntar ${item.name}`}
          disabled={busy || !target}
          onClick={() => target && void run({ action: "merge", id: item.id, into: target.id })}
        >
          Juntar
        </Button>
      </div>
    </li>
  );
}

/** Itens que a IA encontrou e ainda não estão no catálogo. */
export function CatalogQueueSection() {
  const [queue, setQueue] = useState<CatalogQueue>();
  const [error, setError] = useState("");
  const [shown, setShown] = useState(PAGE);

  const load = useCallback(() => {
    setError("");
    fetchCatalogQueue().then(setQueue, (reason) => setError(message(reason)));
  }, []);
  useEffect(load, [load]);

  const handleReview = async (review: CatalogReview) => {
    await reviewCatalogItem(review);
    setQueue((current) => {
      if (!current) return current;
      const done = current.pending.find((p) => p.id === review.id);
      return {
        pending: current.pending.filter((p) => p.id !== review.id),
        approved:
          done && review.action === "approve"
            ? [...current.approved, { ...done, name: (review.name ?? done.name).trim().toLowerCase() }]
            : current.approved,
      };
    });
  };

  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-display text-xl font-semibold">
          Itens do catálogo{queue ? ` (${queue.pending.length})` : ""}
        </h2>
        <p className="text-sm text-muted-foreground">
          Aprove os novos ou junte a um que já existe. A lista de compras pode levar até uma hora para usar a mudança.
        </p>
      </div>

      {error ? (
        <div className="space-y-3 rounded-2xl border border-border p-4">
          <p>{error}</p>
          <Button onClick={load}>Recarregar catálogo</Button>
        </div>
      ) : !queue ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
      ) : queue.pending.length === 0 ? (
        <p className="text-muted-foreground">Nada para aprovar.</p>
      ) : (
        <>
          <datalist id={APPROVED_LIST}>
            {queue.approved.map((item) => (
              <option key={item.id} value={item.name} />
            ))}
          </datalist>
          <ul className="space-y-2">
            {queue.pending.slice(0, shown).map((item) => (
              <PendingItem key={item.id} item={item} approved={queue.approved} onReview={handleReview} />
            ))}
          </ul>
          {queue.pending.length > shown && (
            <Button variant="outline" onClick={() => setShown((value) => value + PAGE)}>
              Mostrar mais
            </Button>
          )}
        </>
      )}
    </section>
  );
}

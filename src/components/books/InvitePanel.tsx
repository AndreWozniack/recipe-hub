import { useCallback, useEffect, useState } from "react";
import { cancelInvite, getPendingInvites } from "@/data/bookExtras";
import type { PendingInvite } from "@/types/book";
import { Check, Copy, Link2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createInvite } from "@/data/books";
import { InviteRole } from "@/types/book";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, createInviteLink } from "@/lib/bookPermissions";
import { toast } from "sonner";

export function InvitePanel({ bookId, bookName }: { bookId: string; bookName: string }) {
  const [role, setRole] = useState<InviteRole>("editor");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState<PendingInvite[]>([]);

  const loadPending = useCallback(
    () => getPendingInvites(bookId).then(setPending).catch(() => setPending([])),
    [bookId],
  );
  useEffect(() => void loadPending(), [loadPending]);

  const handleCancel = async (code: string) => {
    try {
      await cancelInvite(bookId, code);
      if (link.endsWith(code)) setLink("");
      toast.success("Convite cancelado");
      await loadPending();
    } catch {
      toast.error("Não foi possível cancelar o convite");
    }
  };

  const handleCreate = async () => {
    setBusy(true);
    try {
      const invite = await createInvite(bookId, bookName, role);
      setLink(createInviteLink(invite.code));
      setCopied(false);
      await loadPending();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao criar convite");
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success("Link copiado!");
  };

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`Entre no nosso livro de receitas "${bookName}": ${link}`)}`;

  return (
    <div className="space-y-3 rounded-2xl bg-card p-6 shadow-card">
      <h2 className="font-display text-lg font-semibold">Convidar pessoas</h2>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={role} onValueChange={(v) => setRole(v as InviteRole)}>
          <SelectTrigger className="sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(["editor", "viewer"] as InviteRole[]).map((r) => (
              <SelectItem key={r} value={r}>
                {ROLE_LABELS[r]} — {ROLE_DESCRIPTIONS[r]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={() => void handleCreate()} disabled={busy} className="gap-2">
          <Link2 className="h-4 w-4" />
          Gerar link
        </Button>
      </div>

      {pending.length > 0 && (
        <ul className="divide-y divide-border text-sm">
          {pending.map((invite) => (
            <li key={invite.id} className="flex items-center justify-between py-2">
              <span>
                Convite de {ROLE_LABELS[invite.role].toLowerCase()}, vale até{" "}
                {new Date(invite.expiresAt).toLocaleDateString("pt-BR")}
              </span>
              <Button variant="ghost" size="sm" onClick={() => void handleCancel(invite.id)}>
                Cancelar
              </Button>
            </li>
          ))}
        </ul>
      )}

      {link && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              readOnly
              value={link}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <Button variant="outline" size="icon" onClick={() => void handleCopy()} aria-label="Copiar link">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
            <Button variant="outline" size="icon" asChild aria-label="Enviar por WhatsApp">
              <a href={whatsapp} target="_blank" rel="noreferrer">
                <MessageCircle className="h-4 w-4" />
              </a>
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            O link vale por 7 dias e funciona para qualquer pessoa que o receber. Compartilhe só com quem você confia.
          </p>
        </div>
      )}
    </div>
  );
}

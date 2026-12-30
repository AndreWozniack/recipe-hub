import { useState } from "react";
import { getApp } from "firebase/app";
import { getAuth, sendEmailVerification } from "firebase/auth";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

/** A IA do plano grátis exige e-mail confirmado; daqui a pessoa resolve sem sair da tela. */
export function VerifyEmailBanner() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [confirmed, setConfirmed] = useState(false);

  if (user?.emailVerified !== false || confirmed) return null;

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch {
      toast({ title: "Não deu certo", description: "Aguarde um minuto e tente de novo.", variant: "destructive" });
    }
  };

  const send = () =>
    run(async () => {
      await sendEmailVerification(getAuth(getApp()).currentUser!);
      toast({ title: "E-mail enviado", description: `Abra o link enviado para ${user.email}. Veja também o spam.` });
    });

  const check = () =>
    run(async () => {
      const current = getAuth(getApp()).currentUser!;
      await current.reload();
      if (!current.emailVerified) {
        toast({ title: "Ainda não confirmado", description: "Abra o link do e-mail e tente de novo." });
        return;
      }
      await current.getIdToken(true);
      setConfirmed(true);
    });

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 border-t border-border bg-secondary px-4 py-2 text-sm">
      <span>Confirme seu e-mail para usar a IA no plano grátis.</span>
      <Button size="sm" variant="outline" onClick={send}>
        Enviar e-mail
      </Button>
      <Button size="sm" variant="ghost" onClick={check}>
        Já confirmei
      </Button>
    </div>
  );
}

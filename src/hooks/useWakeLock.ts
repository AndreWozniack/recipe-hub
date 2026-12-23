import { useEffect } from "react";

/** Mantém a tela acesa enquanto `active`. Sem suporte do navegador, não faz nada. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;

    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (cancelled) void next.release();
        else lock = next;
      } catch {
        // bateria fraca ou permissão negada: segue sem travar a tela
      }
    };

    void request();
    // O navegador solta a trava quando a aba some; pede de novo na volta.
    document.addEventListener("visibilitychange", request);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [active]);
}

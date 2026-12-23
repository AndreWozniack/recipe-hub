import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export interface CookTimer {
  id: string;
  name: string;
  endsAt: number;
}

function beep(context: AudioContext) {
  [0, 0.4, 0.8].forEach((delay) => {
    const oscillator = context.createOscillator();
    oscillator.frequency.value = 880;
    oscillator.connect(context.destination);
    oscillator.start(context.currentTime + delay);
    oscillator.stop(context.currentTime + delay + 0.25);
  });
}

/** Cronômetros simultâneos; usa o horário de término para não atrasar em segundo plano. */
export function useCookTimers() {
  const [timers, setTimers] = useState<CookTimer[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const audio = useRef<AudioContext | null>(null);
  const alerted = useRef(new Set<string>());

  useEffect(() => {
    if (!timers.length) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [timers.length]);

  useEffect(() => {
    timers
      .filter((timer) => timer.endsAt <= now && !alerted.current.has(timer.id))
      .forEach((timer) => {
        alerted.current.add(timer.id);
        if (audio.current) beep(audio.current);
        navigator.vibrate?.([300, 150, 300]);
        toast.success(`Tempo encerrado: ${timer.name}`, { duration: 10000 });
      });
  }, [timers, now]);

  useEffect(() => () => void audio.current?.close(), []);

  const start = useCallback((name: string, seconds: number) => {
    // Criado no clique: navegadores só liberam áudio após um gesto do usuário.
    if (!audio.current && "AudioContext" in window) audio.current = new AudioContext();
    void audio.current?.resume();
    setNow(Date.now());
    setTimers((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name, endsAt: Date.now() + seconds * 1000 },
    ]);
  }, []);

  const remove = useCallback((id: string) => {
    setTimers((prev) => prev.filter((timer) => timer.id !== id));
  }, []);

  return { timers, now, start, remove };
}

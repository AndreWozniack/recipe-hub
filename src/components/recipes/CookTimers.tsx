import { Timer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CookTimer } from "@/hooks/useCookTimers";
import { formatCountdown } from "@/lib/stepTimers";

interface Props {
  timers: CookTimer[];
  now: number;
  onRemove: (id: string) => void;
}

export function CookTimers({ timers, now, onRemove }: Props) {
  if (!timers.length) return null;

  return (
    <div className="sticky top-20 z-30 flex flex-wrap gap-2" aria-label="Cronômetros">
      {timers.map((timer) => {
        const remaining = (timer.endsAt - now) / 1000;
        return (
          <div
            key={timer.id}
            className={`flex items-center gap-2 rounded-full border px-4 py-2 shadow-card ${
              remaining <= 0
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground"
            }`}
          >
            <Timer className="h-4 w-4" />
            <span className="text-sm">{timer.name}</span>
            <span className="font-mono text-lg font-semibold tabular-nums">
              {formatCountdown(remaining)}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              aria-label={`Remover cronômetro ${timer.name}`}
              onClick={() => onRemove(timer.id)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}

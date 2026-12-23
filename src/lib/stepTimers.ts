export interface StepDuration {
  seconds: number;
  label: string;
}

const NUMBER = "\\d+(?:[.,]\\d+)?";
// Faixas ("30 a 40 min") usam o menor valor, para conferir o ponto antes.
const RANGE = `(${NUMBER})(?:\\s*(?:a|até|-|–)\\s*${NUMBER})?`;
const DURATION = new RegExp(
  [
    "(meia hora)",
    `${RANGE}\\s*(?:horas?|hrs?|h)(?:\\s*(?:e\\s*)?(\\d{1,2})(?:\\s*(?:minutos?|min))?(?![\\d\\p{L}])|(?![\\p{L}]))(\\s*e meia)?`,
    `${RANGE}\\s*(?:minutos?|mins?)(?![\\p{L}])`,
    `${RANGE}\\s*(?:segundos?|segs?|seg)(?![\\p{L}])`,
  ].join("|"),
  "giu",
);

const toNumber = (value: string) => Number(value.replace(",", "."));

export function extractDurations(text: string): StepDuration[] {
  return Array.from(text.matchAll(DURATION), (match) => {
    const [label, halfHour, hours, extraMinutes, andHalf, minutes, secs] = match;
    let seconds = 1800;
    if (!halfHour) {
      if (hours) {
        seconds = toNumber(hours) * 3600 + Number(extraMinutes ?? 0) * 60 + (andHalf ? 1800 : 0);
      } else {
        seconds = minutes ? toNumber(minutes) * 60 : toNumber(secs!);
      }
    }
    return { seconds: Math.round(seconds), label: label.trim() };
  }).filter((duration) => duration.seconds > 0);
}

export function stepDurations(instruction: string, estimatedMinutes?: number): StepDuration[] {
  const found = extractDurations(instruction);
  if (found.length || !estimatedMinutes) return found;
  return [{ seconds: estimatedMinutes * 60, label: `${estimatedMinutes} min` }];
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = String(safe % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

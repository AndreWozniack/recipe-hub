import { describe, expect, it } from "vitest";
import { extractDurations, formatCountdown, stepDurations } from "@/lib/stepTimers";

const seconds = (text: string) => extractDurations(text).map((d) => d.seconds);

describe("extractDurations", () => {
  it.each([
    ["Asse por 40 minutos.", [2400]],
    ["Cozinhe 5 min e mexa", [300]],
    ["Deixe 1 hora e 30 minutos na geladeira", [5400]],
    ["Asse por 1h30", [5400]],
    ["Bata por 30 segundos", [30]],
    ["Descanse por meia hora", [1800]],
    ["Cozinhe por 1,5 horas", [5400]],
    ["Asse de 30 a 40 minutos", [1800]],
    ["Deixe 10-15 min", [600]],
    ["Frite 3 minutos de cada lado e asse por 20 minutos", [180, 1200]],
  ])("%s", (text, expected) => {
    expect(seconds(text)).toEqual(expected);
  });

  it.each(["Preaqueça o forno a 180 graus", "Junte 200 g de farinha", "Misture 2 ovos", "Use forma de 20 cm"])(
    "ignora %s",
    (text) => {
      expect(seconds(text)).toEqual([]);
    },
  );
});

describe("stepDurations", () => {
  it("usa o tempo estimado quando o texto não cita tempo", () => {
    expect(stepDurations("Refogue até dourar", 8).map((d) => d.seconds)).toEqual([480]);
    expect(stepDurations("Asse por 40 min", 8).map((d) => d.seconds)).toEqual([2400]);
    expect(stepDurations("Sirva")).toEqual([]);
  });
});

describe("formatCountdown", () => {
  it("formata minutos e horas", () => {
    expect(formatCountdown(65)).toBe("1:05");
    expect(formatCountdown(5400)).toBe("1:30:00");
    expect(formatCountdown(-3)).toBe("0:00");
  });
});

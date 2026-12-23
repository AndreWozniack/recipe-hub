/** Contas para decidir onde a página do PDF pode quebrar. */

const PAGE_WIDTH = 491; // A4 menos as margens, em pontos
const PAGE_HEIGHT = 738;
// Uma divisão maior que isso deixaria um vazio grande demais se fosse empurrada inteira.
const MAX_BLOCK = PAGE_HEIGHT * 0.7;

/** Estimativa: se o bloco cabe folgado numa página, ele não é quebrado. */
export function fitsOnePage(rows: string[], fontSize: number, columns: number): boolean {
  const charsPerLine = Math.floor((PAGE_WIDTH / columns - 22) / (fontSize * 0.5));
  const height = rows.reduce((sum, row) => {
    const lines = row
      .split("\n")
      .reduce((n, part) => n + Math.max(1, Math.ceil(part.length / charsPerLine)), 0);
    return sum + lines * fontSize * 1.45 + 6;
  }, 0);
  return height / columns <= MAX_BLOCK;
}

export function splitColumns<T>(items: T[]): [T[], T[]] {
  const half = Math.ceil(items.length / 2);
  return [items.slice(0, half), items.slice(half)];
}

export interface PdfOptions {
  photo: boolean;
  /** Notas e tags são pessoais: ficam fora por padrão. */
  notes: boolean;
  /** Capa e índice; só valem para mais de uma receita. */
  cover: boolean;
  largeText: boolean;
}

export const DEFAULT_PDF_OPTIONS: PdfOptions = { photo: true, notes: false, cover: true, largeText: false };

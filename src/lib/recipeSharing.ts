import QRCode from "qrcode";

/** "save": quem recebe pode guardar uma cópia; "view": só olhar. */
export type ShareMode = "save" | "view";

/** Receita que um visitante quis salvar antes de entrar na conta. */
export const PENDING_SAVE_KEY = "pending-shared-recipe";

/** Id do link se a URL for de uma receita compartilhada. */
export function shareIdFromUrl(url: string): string | null {
  return url.match(/\/compartilhar\/([a-zA-Z0-9]+)\/?(?:[?#]|$)/)?.[1] ?? null;
}

/**
 * Cria um link de compartilhamento
 */
export function createShareLink(shareId: string): string {
  const baseUrl = window.location.origin;
  return `${baseUrl}/compartilhar/${shareId}`;
}

/**
 * Copia o link para a área de transferência
 */
export async function copyShareLinkToClipboard(link: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(link);
  } catch (error) {
    console.error("Erro ao copiar link:", error);
    throw new Error("Não foi possível copiar o link");
  }
}

/**
 * Compartilha via WhatsApp
 */
export function shareViaWhatsApp(recipeTitle: string, link: string): void {
  const text = `Confira esta receita de *${recipeTitle}*: ${link}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(whatsappUrl, "_blank");
}

/**
 * Gera QR code em data URL para o link compartilhado
 */
export async function generateShareQRCode(link: string): Promise<string> {
  return QRCode.toDataURL(link, {
    width: 280,
    margin: 2,
    color: {
      dark: "#3d220f",
      light: "#ffffff",
    },
  });
}

import { getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { get, getDatabase, ref, set } from "firebase/database";

// Fotos ficam no Realtime Database (plano gratuito), fora das receitas, para a
// lista não baixar todas. A receita guarda só a referência "rtdb:uid/id".
export const MAX_IMAGE_DIMENSION = 800;
export const IMAGE_QUALITY = 0.72;
export const MAX_SOURCE_FILE_BYTES = 25 * 1024 * 1024;
/** Mesmo limite das regras do banco. */
export const MAX_DATA_URL_LENGTH = 400_000;

const STORED = /^rtdb:([\w-]+)\/([\w-]+)$/;

/** Calcula o tamanho final mantendo a proporção, sem ampliar. */
export function computeTargetSize(
  width: number,
  height: number,
  max = MAX_IMAGE_DIMENSION,
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Redimensiona e comprime a foto (JPEG) antes do upload. */
export async function compressImage(source: Blob): Promise<Blob> {
  if (!source.type.startsWith("image/")) {
    throw new Error("Selecione um arquivo de imagem.");
  }
  if (source.size > MAX_SOURCE_FILE_BYTES) {
    throw new Error("A imagem é muito grande (máximo 25 MB).");
  }

  const bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
  const { width, height } = computeTargetSize(bitmap.width, bitmap.height);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível processar a imagem.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", IMAGE_QUALITY),
  );
  if (!blob) throw new Error("Não foi possível comprimir a imagem.");
  return blob;
}

export function isStoredImage(url: string | undefined): boolean {
  return !!url && url.startsWith("rtdb:");
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.readAsDataURL(blob);
  });
}

const cache = new Map<string, Promise<string | undefined>>();

export async function uploadRecipeImage(blob: Blob): Promise<string> {
  const user = getAuth(getApp()).currentUser;
  if (!user) throw new Error("Faça login para enviar fotos.");

  const data = await toDataUrl(blob);
  if (data.length > MAX_DATA_URL_LENGTH) {
    throw new Error("A foto ficou grande demais. Tente outra.");
  }
  const id = crypto.randomUUID();
  await set(ref(getDatabase(getApp()), `recipeImages/${user.uid}/${id}`), data);
  const url = `rtdb:${user.uid}/${id}`;
  cache.set(url, Promise.resolve(data));
  return url;
}

/** Busca a foto de uma referência "rtdb:"; undefined se não existir. */
export function loadStoredImage(url: string): Promise<string | undefined> {
  const match = STORED.exec(url);
  if (!match) return Promise.resolve(undefined);

  let pending = cache.get(url);
  if (!pending) {
    pending = get(ref(getDatabase(getApp()), `recipeImages/${match[1]}/${match[2]}`))
      .then((snapshot) => {
        const value: unknown = snapshot.val();
        return typeof value === "string" && value.startsWith("data:image/") ? value : undefined;
      })
      .catch(() => {
        cache.delete(url); // tenta de novo na próxima vez (ex.: sem internet)
        return undefined;
      });
    cache.set(url, pending);
  }
  return pending;
}

/**
 * Tenta copiar uma foto externa (ex.: importada de um site) para o nosso banco,
 * para não depender do site de origem. Se o site bloquear (CORS), mantém a URL
 * original.
 */
export async function mirrorRemoteImage(url: string): Promise<string> {
  if (isStoredImage(url)) return url;
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return url;
    const compressed = await compressImage(await response.blob());
    return await uploadRecipeImage(compressed);
  } catch {
    return url;
  }
}

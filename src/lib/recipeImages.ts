import { getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  deleteObject,
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from "firebase/storage";

export const MAX_IMAGE_DIMENSION = 1600;
export const IMAGE_QUALITY = 0.82;
export const MAX_SOURCE_FILE_BYTES = 25 * 1024 * 1024;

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

export function isStorageImageUrl(url: string | undefined): boolean {
  return !!url && url.includes("firebasestorage.googleapis.com");
}

export async function uploadRecipeImage(blob: Blob): Promise<string> {
  const user = getAuth(getApp()).currentUser;
  if (!user) throw new Error("Faça login para enviar fotos.");

  const storage = getStorage(getApp());
  const path = `users/${user.uid}/recipes/${crypto.randomUUID()}.jpg`;
  const fileRef = ref(storage, path);
  await uploadBytes(fileRef, blob, {
    contentType: "image/jpeg",
    cacheControl: "public,max-age=31536000",
  });
  return getDownloadURL(fileRef);
}

/** Apaga uma foto do Storage; ignora URLs externas e erros. */
export async function deleteRecipeImage(url: string | undefined): Promise<void> {
  if (!isStorageImageUrl(url)) return;
  try {
    await deleteObject(ref(getStorage(getApp()), url!));
  } catch (error) {
    console.warn("Não foi possível apagar a imagem antiga", error);
  }
}

/**
 * Tenta copiar uma foto externa (ex.: importada de um site) para o nosso
 * Storage, para não depender do site de origem. Se o site bloquear (CORS),
 * mantém a URL original.
 */
export async function mirrorRemoteImage(url: string): Promise<string> {
  if (isStorageImageUrl(url)) return url;
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return url;
    const compressed = await compressImage(await response.blob());
    return await uploadRecipeImage(compressed);
  } catch {
    return url;
  }
}

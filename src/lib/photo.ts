export interface PhotoPayload {
  image: string;
  mediaType: "image/jpeg";
}

const MAX_SIDE = 1600;

export function fitWithin(width: number, height: number, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Reduz e converte para JPEG: foto de celular passa do limite da API. */
export async function preparePhoto(file: File): Promise<PhotoPayload> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Não consegui abrir essa imagem. Tente JPG ou PNG.");
  });
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  // JPEG não tem transparência; sem fundo, print transparente vira preto.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const image = canvas.toDataURL("image/jpeg", 0.85).split(",")[1]!;
  return { image, mediaType: "image/jpeg" };
}

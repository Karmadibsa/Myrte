import { fitPhotoDimensions, POST_PHOTO_MAX_BYTES } from '@myrte/domain';

/** Encode une image aux dimensions données en WebP, avec la qualité demandée (0 à 1). */
export type WebpEncoder = (width: number, height: number, quality: number) => Promise<Blob | null>;

const QUALITIES = [0.82, 0.7, 0.58, 0.46, 0.34] as const;
const SHRINK_STEPS = 4;

/**
 * Cherche la meilleure qualité qui tient dans la limite (100 Ko), puis réduit les
 * dimensions si nécessaire. Retourne null si rien ne tient (image refusée).
 */
export async function shrinkToLimit(
  encode: WebpEncoder,
  width: number,
  height: number,
  maxBytes: number = POST_PHOTO_MAX_BYTES,
): Promise<Blob | null> {
  let { width: w, height: h } = fitPhotoDimensions(width, height);
  for (let step = 0; step <= SHRINK_STEPS; step += 1) {
    for (const quality of QUALITIES) {
      const blob = await encode(w, h, quality);
      if (blob && blob.type === 'image/webp' && blob.size <= maxBytes) return blob;
    }
    w = Math.round(w * 0.85);
    h = Math.round(h * 0.85);
    if (w < 64 || h < 64) break;
  }
  return null;
}

/** Compresse une photo choisie par la personne : WebP, 1080 px au plus, 100 Ko au plus. */
export async function compressPhoto(file: File): Promise<Blob | null> {
  if (!file.type.startsWith('image/')) return null;
  const bitmap = await createImageBitmap(file);
  try {
    const encode: WebpEncoder = (w, h, quality) =>
      new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(bitmap, 0, 0, w, h);
        canvas.toBlob((b) => resolve(b), 'image/webp', quality);
      });
    return await shrinkToLimit(encode, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

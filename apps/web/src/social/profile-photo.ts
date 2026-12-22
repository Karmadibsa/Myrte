/** Côté de la vignette : net à 40 px sur un écran très dense, et quelques Ko seulement. */
const SIDE = 128;
const MAX_BASE64 = 32_000;

/** Recadre au centre, réduit et encode en WebP. Le passage par un canevas retire position et date. */
export async function profileThumbnail(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = SIDE;
    canvas.height = SIDE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const crop = Math.min(bitmap.width, bitmap.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      bitmap,
      (bitmap.width - crop) / 2,
      (bitmap.height - crop) / 2,
      crop,
      crop,
      0,
      0,
      SIDE,
      SIDE,
    );
    for (const quality of [0.85, 0.7, 0.5]) {
      const url = canvas.toDataURL('image/webp', quality);
      // Un navigateur sans WebP rend du PNG : le serveur le refuserait.
      if (!url.startsWith('data:image/webp;base64,')) return null;
      const image = url.slice(url.indexOf(',') + 1);
      if (image.length <= MAX_BASE64) return image;
    }
    return null;
  } finally {
    bitmap.close();
  }
}

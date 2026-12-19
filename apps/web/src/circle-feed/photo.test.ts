import { describe, expect, it, vi } from 'vitest';
import { shrinkToLimit, type WebpEncoder } from './photo';

const webp = (size: number) => new Blob([new Uint8Array(size)], { type: 'image/webp' });

describe('shrinkToLimit', () => {
  it('keeps the first quality that fits in 100 KB', async () => {
    const encode: WebpEncoder = vi.fn((_w, _h, q) =>
      Promise.resolve(webp(q > 0.6 ? 150_000 : 90_000)),
    );
    const blob = await shrinkToLimit(encode, 4000, 3000);
    expect(blob?.size).toBe(90_000);
    expect(encode).toHaveBeenNthCalledWith(1, 1080, 810, 0.82);
  });

  it('reduces the dimensions when no quality fits', async () => {
    const encode: WebpEncoder = vi.fn((w) => Promise.resolve(webp(w > 900 ? 500_000 : 50_000)));
    const blob = await shrinkToLimit(encode, 1080, 1080);
    expect(blob?.size).toBe(50_000);
  });

  it('gives up on an image that never fits', async () => {
    const encode: WebpEncoder = () => Promise.resolve(webp(900_000));
    expect(await shrinkToLimit(encode, 1080, 1080)).toBeNull();
  });

  it('refuses a non-WebP result', async () => {
    const encode: WebpEncoder = () =>
      Promise.resolve(new Blob([new Uint8Array(10)], { type: 'image/png' }));
    expect(await shrinkToLimit(encode, 800, 600)).toBeNull();
  });
});

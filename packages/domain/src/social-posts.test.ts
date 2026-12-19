import { describe, expect, it } from 'vitest';
import {
  buildPostPhotoPath,
  checkPostPhoto,
  createCommentInputSchema,
  createPostInputSchema,
  fitPhotoDimensions,
  shortDisplayName,
} from './social-posts';

describe('posts', () => {
  it('accepts a photo-only post but refuses an empty one', () => {
    expect(createPostInputSchema.safeParse({ body: '  ', photoPath: 'u/p.webp' }).success).toBe(
      true,
    );
    expect(createPostInputSchema.safeParse({ body: '  ' }).success).toBe(false);
  });

  it('defaults to friends visibility and bounds the text', () => {
    expect(createPostInputSchema.parse({ body: 'ok' }).visibility).toBe('friends');
    expect(createPostInputSchema.safeParse({ body: 'x'.repeat(2001) }).success).toBe(false);
  });

  it('bounds comments', () => {
    const postId = '00000000-0000-4000-8000-000000000001';
    expect(createCommentInputSchema.safeParse({ postId, body: 'Bravo' }).success).toBe(true);
    expect(createCommentInputSchema.safeParse({ postId, body: ' ' }).success).toBe(false);
    expect(createCommentInputSchema.safeParse({ postId, body: 'x'.repeat(1001) }).success).toBe(
      false,
    );
  });
});

describe('photos', () => {
  it('enforces WebP and 100 KB', () => {
    expect(checkPostPhoto({ size: 102400, type: 'image/webp' })).toEqual({ ok: true });
    expect(checkPostPhoto({ size: 102401, type: 'image/webp' })).toEqual({
      ok: false,
      reason: 'too_large',
    });
    expect(checkPostPhoto({ size: 10, type: 'image/jpeg' })).toEqual({
      ok: false,
      reason: 'not_webp',
    });
  });

  it('fits the longest side to 1080 px without upscaling', () => {
    expect(fitPhotoDimensions(4000, 3000)).toEqual({ width: 1080, height: 810 });
    expect(fitPhotoDimensions(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitPhotoDimensions(0, 10)).toEqual({ width: 0, height: 0 });
  });

  it('builds the storage path', () => {
    expect(buildPostPhotoPath('a', 'b')).toBe('a/b.webp');
  });
});

describe('shortDisplayName', () => {
  it('shows first name and initial', () => {
    expect(shortDisplayName('Prisca Martin')).toBe('Prisca M.');
    expect(shortDisplayName('Jean de la Tour')).toBe('Jean T.');
    expect(shortDisplayName('Sam')).toBe('Sam');
    expect(shortDisplayName('  ')).toBe('Membre');
  });
});

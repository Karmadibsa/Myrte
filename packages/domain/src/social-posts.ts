import { z } from 'zod';

// Règles partagées des posts, commentaires et photos (CDC V2 §5.2 et §10.3).
// Les mêmes bornes sont imposées en base (migrations 0125 et 0126) : ces constantes
// servent à valider tôt côté client, la base reste l'autorité.

export const POST_BODY_MAX = 2000;
export const COMMENT_BODY_MAX = 1000;
export const POST_PHOTO_MAX_BYTES = 100 * 1024;
export const POST_PHOTO_MAX_DIMENSION = 1080;
export const POST_PHOTO_BUCKET = 'post-photos';
export const POST_PHOTO_MIME = 'image/webp';

export const postVisibilitySchema = z.enum(['friends', 'close_friends', 'private']);
export const commentModeSchema = z.enum(['salon', 'cloisonne']);

export const createPostInputSchema = z
  .object({
    body: z.string().trim().max(POST_BODY_MAX),
    visibility: postVisibilitySchema.default('friends'),
    photoPath: z.string().min(3).max(300).nullable().optional(),
  })
  .refine((v) => v.body.length > 0 || Boolean(v.photoPath), {
    message: 'Un post a besoin d’un texte ou d’une photo',
    path: ['body'],
  });

export const createCommentInputSchema = z.object({
  postId: z.string().uuid(),
  body: z.string().trim().min(1).max(COMMENT_BODY_MAX),
  privateToPostAuthor: z.boolean().default(false),
});

export type PostVisibility = z.infer<typeof postVisibilitySchema>;
export type CommentMode = z.infer<typeof commentModeSchema>;
export type CreatePostInput = z.infer<typeof createPostInputSchema>;
export type CreateCommentInput = z.infer<typeof createCommentInputSchema>;

/** Chemin de stockage imposé : `<uuid de l'auteur>/<uuid de la photo>.webp`. */
export function buildPostPhotoPath(authorUserId: string, photoId: string): string {
  return `${authorUserId}/${photoId}.webp`;
}

/** Vérifie la taille et le type d'une photo déjà compressée avant l'envoi. */
export function checkPostPhoto(file: {
  size: number;
  type: string;
}): { ok: true } | { ok: false; reason: 'not_webp' | 'too_large' } {
  if (file.type !== POST_PHOTO_MIME) return { ok: false, reason: 'not_webp' };
  if (file.size > POST_PHOTO_MAX_BYTES) return { ok: false, reason: 'too_large' };
  return { ok: true };
}

/** Dimensions de sortie : le plus grand côté ne dépasse jamais 1080 px, jamais d'agrandissement. */
export function fitPhotoDimensions(
  width: number,
  height: number,
  max: number = POST_PHOTO_MAX_DIMENSION,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 };
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** « Prisca Martin » -> « Prisca M. » (même règle que la base). */
export function shortDisplayName(displayName: string): string {
  const words = displayName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'Membre';
  if (words.length === 1) return words[0] as string;
  const last = words[words.length - 1] as string;
  return `${words[0]} ${last.charAt(0).toUpperCase()}.`;
}

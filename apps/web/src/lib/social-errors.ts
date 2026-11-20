import { publicErrorMessage } from './user-errors';

/** Normalize social failures without revealing another person's block state. */
export function socialErrorMessage(error: unknown): string {
  const message =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message.toLowerCase()
      : '';

  if (message.includes('profile_not_found') || message.includes('relationship_blocked')) {
    return 'Cette demande n’est pas disponible pour cet identifiant.';
  }
  if (message.includes('invite_unavailable') || message.includes('invalid_invite')) {
    return 'Cette invitation n’est pas disponible.';
  }

  return publicErrorMessage(error, 'social');
}

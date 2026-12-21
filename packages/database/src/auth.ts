import type { SupabaseClient } from '@supabase/supabase-js';
import type { SignInInput, SignUpInput } from '@myrte/domain';

export async function signInWithPassword(client: SupabaseClient, input: SignInInput) {
  return client.auth.signInWithPassword({ email: input.email, password: input.password });
}

export async function signUpWithPassword(
  client: SupabaseClient,
  input: SignUpInput,
  emailRedirectTo?: string,
) {
  return client.auth.signUp({
    email: input.email,
    password: input.password,
    ...(emailRedirectTo ? { options: { emailRedirectTo } } : {}),
  });
}

export async function signOut(client: SupabaseClient) {
  return client.auth.signOut();
}

export async function requestPasswordReset(
  client: SupabaseClient,
  email: string,
  redirectTo: string,
) {
  return client.auth.resetPasswordForEmail(email, { redirectTo });
}

export async function getAdminAssuranceLevel(client: SupabaseClient) {
  return client.auth.mfa.getAuthenticatorAssuranceLevel();
}

export async function listMfaFactors(client: SupabaseClient) {
  return client.auth.mfa.listFactors();
}

export async function enrollTotpFactor(client: SupabaseClient, friendlyName = 'Myrte Admin') {
  return client.auth.mfa.enroll({ factorType: 'totp', friendlyName });
}

export async function verifyTotpFactor(client: SupabaseClient, factorId: string, code: string) {
  const challenge = await client.auth.mfa.challenge({ factorId });
  if (challenge.error) return { data: null, error: challenge.error };
  return client.auth.mfa.verify({ factorId, challengeId: challenge.data.id, code });
}

export async function unenrollMfaFactor(client: SupabaseClient, factorId: string) {
  return client.auth.mfa.unenroll({ factorId });
}

export async function updatePassword(client: SupabaseClient, password: string) {
  return client.auth.updateUser({ password });
}

export async function resendSignupEmail(client: SupabaseClient, email: string, redirectTo: string) {
  return client.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo } });
}

/** Ferme toutes les autres sessions du compte (après un changement de mot de passe). */
export async function signOutOtherSessions(client: SupabaseClient) {
  return client.auth.signOut({ scope: 'others' });
}

/**
 * Suppression immédiate et définitive du compte (droit à l'effacement).
 *
 * La base ne peut pas effacer les fichiers du stockage : la liste des photos est lue avant,
 * et les fichiers ne partent qu'une fois le compte supprimé, pour ne rien perdre en cas
 * d'échec. Si cet effacement échoue, `purge-orphan-photos` s'en charge (migration 0137).
 */
export async function deleteMyAccount(client: SupabaseClient, confirmation: string) {
  const photos = await listMyStoredPhotos(client).catch(() => []);
  const result = await client.rpc('delete_my_account', { p_confirmation: confirmation });
  if (!result.error && photos.length > 0) {
    await client.storage
      .from('post-photos')
      .remove(photos)
      .catch(() => undefined);
  }
  return result;
}

async function listMyStoredPhotos(client: SupabaseClient): Promise<string[]> {
  const { data } = await client.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return [];
  const { data: files } = await client.storage.from('post-photos').list(userId, { limit: 1000 });
  return (files ?? []).map((file) => `${userId}/${file.name}`);
}

/** Met en file l'envoi de l'invitation au Cercle par e-mail (à la demande de la personne). */
export async function queueCircleInviteEmail(client: SupabaseClient, token: string, email: string) {
  return client.rpc('queue_circle_invite_email', { p_token: token, p_email: email });
}

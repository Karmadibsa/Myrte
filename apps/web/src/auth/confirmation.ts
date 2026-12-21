/** Délai minimal entre deux e-mails de confirmation (réglage du serveur d'authentification). */
export const RESEND_WAIT_SECONDS = 60;

export type ResendOutcome = 'sent' | 'wait' | 'failed';

type AuthErrorLike = { code?: string | undefined; status?: number | undefined };

export function resendOutcome(error: AuthErrorLike | null): ResendOutcome {
  if (!error) return 'sent';
  return error.status === 429 || error.code === 'over_email_send_rate_limit' ? 'wait' : 'failed';
}

/** Le serveur ne le dit que si le mot de passe est bon : aucun compte n'est révélé. */
export const isEmailNotConfirmed = (error: AuthErrorLike): boolean =>
  error.code === 'email_not_confirmed';

/** Un lien de confirmation expiré ou déjà utilisé ramène à la connexion avec l'erreur dans le #. */
export function isExpiredLinkHash(hash: string): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  return params.get('error_code') === 'otp_expired';
}

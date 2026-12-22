/**
 * Contrôles de la connexion, sans zod : ces écrans font partie du premier chargement.
 * Même règle que `signInSchema`, ce que vérifie sign-in-check.test.ts.
 */
const EMAIL =
  /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

export function isEmailAddress(value: string): boolean {
  const email = value.trim();
  return email.length <= 254 && EMAIL.test(email);
}

export type SignInProblem = 'email' | 'password';

export function signInProblem(email: string, password: string): SignInProblem | null {
  if (!isEmailAddress(email)) return 'email';
  if (password.length < 1 || password.length > 128) return 'password';
  return null;
}

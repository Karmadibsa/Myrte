import { validateLocalSupabasePair } from './local-supabase-url.mjs';

export function validateActiveSupabaseStatus(status, configuredUrl) {
  const apiUrl = status.get('API_URL') ?? '';
  if (!apiUrl) {
    throw new Error(
      'API_URL absente de supabase status : impossible de confirmer le serveur local actif.',
    );
  }
  const serviceRoleKey = status.get('SERVICE_ROLE_KEY') ?? '';
  const url = validateLocalSupabasePair(apiUrl, configuredUrl);
  if (!serviceRoleKey) {
    throw new Error('SERVICE_ROLE_KEY locale introuvable via supabase status.');
  }
  return { url, serviceRoleKey };
}

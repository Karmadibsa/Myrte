// Clé serveur des fonctions. Supabase retire les anciennes clés (`service_role`) début 2027,
// pendant la collecte : on prend d'abord la nouvelle clé secrète, puis l'ancienne à défaut.
// Les deux variables sont fournies par Supabase ; rien n'est à saisir.
// https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys
export function serverKey(): string {
  const raw = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (raw) {
    try {
      const key = (JSON.parse(raw) as Record<string, unknown>).default;
      if (typeof key === 'string' && key) return key;
    } catch {
      // Format inattendu : on garde l'ancienne clé plutôt que de couper la fonction.
    }
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
}

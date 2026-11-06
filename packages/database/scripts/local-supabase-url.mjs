const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

export function parseLocalSupabaseUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error('URL Supabase locale invalide.');
  }
  if (
    url.protocol !== 'http:' ||
    !LOCAL_HOSTS.has(url.hostname) ||
    url.port !== '54321' ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Le provisioning E2E exige une URL Supabase locale sur le port 54321, sans identifiants, chemin ou paramètres.',
    );
  }
  return url;
}

export function validateLocalSupabasePair(active, configured) {
  const activeUrl = parseLocalSupabaseUrl(active);
  parseLocalSupabaseUrl(configured);
  // Both validated URLs use loopback HTTP on the same fixed port.
  // localhost and 127.0.0.1 are intentional interchangeable aliases here.
  return activeUrl.href;
}

import { normalizeFriendHandle, normalizeFriendInviteToken } from '../lib/friend-invite';

/**
 * History state is untrusted. We only restore same-app paths, and only
 * preserve a URL fragment if it is a valid private Circle invitation
 * or the exact public handle carried by a personal QR code.
 * Never forward external URLs, protocol-relative paths or arbitrary hashes.
 */
export function safePostAuthDestination(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length > 2048 ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\')
  ) {
    return '/accueil';
  }

  try {
    const parsed = new URL(value, 'https://myrte.invalid');
    if (parsed.origin !== 'https://myrte.invalid') return '/accueil';

    const path = parsed.pathname;
    if (
      path === '/connexion' ||
      path === '/inscription' ||
      path === '/bienvenue' ||
      path === '/onboarding' ||
      path === '/mot-de-passe-oublie' ||
      path === '/nouveau-mot-de-passe'
    ) {
      return '/accueil';
    }

    // Preserve a private token only for the exact Circle route.
    if (path === '/cercle' && parsed.hash.startsWith('#')) {
      const params = new URLSearchParams(parsed.hash.slice(1));
      const invite = normalizeFriendInviteToken(params.get('invite'));
      if (invite) return '/cercle#invite=' + invite;
      const friend = normalizeFriendHandle(params.get('ami'));
      if (friend) return '/cercle#ami=' + friend;
    }

    // 'mode=souple' is a known, harmless entry option for Myrte's flexible
    // weekly planning. Do not carry arbitrary query parameters across login.
    if (path === '/semaine' && parsed.searchParams.get('mode') === 'souple') {
      return '/semaine?mode=souple';
    }

    // The rest of the destination remains a local route, without secret
    // query params or arbitrary fragments.
    return path;
  } catch {
    return '/accueil';
  }
}

export function postAuthDestinationFromLocation(location: {
  pathname: string;
  search?: string;
  hash?: string;
}) {
  return safePostAuthDestination(
    location.pathname + (location.search ?? '') + (location.hash ?? ''),
  );
}

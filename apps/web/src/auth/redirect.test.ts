import { describe, expect, it } from 'vitest';
import { postAuthDestinationFromLocation, safePostAuthDestination } from './redirect';

const token = 'a'.repeat(64);

describe('safe return after sign-in and first-use onboarding', () => {
  it('retains the complete private Circle invite after a login or onboarding redirect', () => {
    expect(safePostAuthDestination('/cercle#invite=' + token)).toBe('/cercle#invite=' + token);
    expect(
      postAuthDestinationFromLocation({
        pathname: '/cercle',
        search: '',
        hash: '#invite=' + token,
      }),
    ).toBe('/cercle#invite=' + token);
  });

  it('returns to internal routes without forwarding unexpected query strings or fragments', () => {
    expect(safePostAuthDestination('/profil?token=FAKE-SECRET#sensitive')).toBe('/profil');
    expect(safePostAuthDestination('/semaine?mode=souple&token=FAKE-SECRET')).toBe(
      '/semaine?mode=souple',
    );
    expect(safePostAuthDestination('/semaine?mode=souple')).toBe('/semaine?mode=souple');
    expect(safePostAuthDestination('/cercle#invite=FAKE-PRIVATE-SECRET')).toBe('/cercle');
    expect(safePostAuthDestination('/cercle/abc#invite=' + token)).toBe('/cercle/abc');
  });

  it('refuses external URLs, whitespace, malformed values and protocol-relative redirects', () => {
    for (const attempt of [
      null,
      undefined,
      {},
      '//evil.test',
      '/\\evil.test',
      'https://evil.test/',
      'javascript:alert(1)',
      '\\evil.test',
      '/connexion',
      '/inscription',
      '/bienvenue',
      '/onboarding',
      'a'.repeat(3000),
    ]) {
      expect(safePostAuthDestination(attempt)).toBe('/accueil');
    }
  });

  it('does not forward any invalid invite secret to a new route', () => {
    expect(safePostAuthDestination('/cercle#ami=prisca_m')).toBe('/cercle#ami=prisca_m');
    expect(safePostAuthDestination('/cercle#ami=<script>')).toBe('/cercle');
    expect(safePostAuthDestination('/cercle#invite=' + 'a'.repeat(1000))).toBe('/cercle');
    expect(safePostAuthDestination('/cercle#invite=' + token.toUpperCase())).toBe('/cercle');
  });
});

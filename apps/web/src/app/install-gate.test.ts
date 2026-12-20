import { describe, expect, it } from 'vitest';
import { installGateNeeded, installPlatform } from './install-gate';

const phone = { phone: true, standalone: false, secure: true, pathname: '/accueil' };

describe('installation obligatoire sur téléphone', () => {
  it('demande l’installation sur un téléphone en navigateur', () => {
    expect(installGateNeeded(phone)).toBe(true);
  });
  it('ne demande rien sur ordinateur, une fois installée, ou sans HTTPS', () => {
    expect(installGateNeeded({ ...phone, phone: false })).toBe(false);
    expect(installGateNeeded({ ...phone, standalone: true })).toBe(false);
    expect(installGateNeeded({ ...phone, secure: false })).toBe(false);
  });
  it('laisse lisibles les pages légales et les liens reçus par e-mail', () => {
    for (const pathname of [
      '/confidentialite',
      '/cgu',
      '/nouveau-mot-de-passe',
      '/liste-attente/quitter',
    ])
      expect(installGateNeeded({ ...phone, pathname })).toBe(false);
  });
  it('reconnaît les navigateurs intégrés', () => {
    expect(installPlatform('Mozilla/5.0 (iPhone) Instagram 300')).toBe('in-app');
    expect(installPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17) Safari')).toBe('ios');
    expect(installPlatform('Mozilla/5.0 (Linux; Android 14) Chrome')).toBe('android');
  });
});

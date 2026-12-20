import { describe, expect, it } from 'vitest';
import { NUDGE_COOLDOWN_MS, nudgeToShow } from './nudge';

const base = {
  permission: 'default',
  phone: true,
  standalone: true,
  lastDismissedAt: null,
  now: 1e12,
};

describe('relance des notifications', () => {
  it('propose d’autoriser, ou explique comment débloquer', () => {
    expect(nudgeToShow(base)).toBe('ask');
    expect(nudgeToShow({ ...base, permission: 'denied' })).toBe('blocked');
  });
  it('ne dit rien quand c’est déjà autorisé, impossible, ou hors appli installée', () => {
    expect(nudgeToShow({ ...base, permission: 'granted' })).toBeNull();
    expect(nudgeToShow({ ...base, permission: 'unsupported' })).toBeNull();
    expect(nudgeToShow({ ...base, phone: false })).toBeNull();
    expect(nudgeToShow({ ...base, standalone: false })).toBeNull();
  });
  it('respecte un délai de 24 h après « Plus tard »', () => {
    expect(nudgeToShow({ ...base, lastDismissedAt: base.now - 1000 })).toBeNull();
    expect(nudgeToShow({ ...base, lastDismissedAt: base.now - NUDGE_COOLDOWN_MS - 1 })).toBe('ask');
  });
});

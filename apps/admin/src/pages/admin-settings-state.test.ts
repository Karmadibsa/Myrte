import { describe, expect, it } from 'vitest';
import { currentAdminSettings, type AdminSettingsResolution } from './admin-settings-state';

const sessionA = { syntheticSession: 'researcher' };
const sessionB = { syntheticSession: 'technical' };
const ready: AdminSettingsResolution = {
  userId: 'researcher',
  authSession: sessionA,
  phase: 'ready',
  aal: 'aal2',
  roles: ['researcher_admin'],
  error: null,
};

describe("admin settings never display another session's AAL or roles", () => {
  it('permits only the matching verified account and session', () => {
    expect(currentAdminSettings('researcher', sessionA, ready)).toEqual(ready);
  });

  it('hides the old account during first render of an account switch', () => {
    expect(currentAdminSettings('technical', sessionB, ready)).toEqual({
      userId: 'technical',
      authSession: sessionB,
      phase: 'loading',
      aal: null,
      roles: [],
      error: null,
    });
    expect(currentAdminSettings(null, null, ready).roles).toEqual([]);
  });

  it('hides previous AAL2 roles on a new session of the same user', () => {
    const current = currentAdminSettings('researcher', sessionB, ready);
    expect(current.phase).toBe('loading');
    expect(current.aal).toBeNull();
    expect(current.roles).toEqual([]);
  });

  it('does not mistake an unavailable role lookup for an empty administrator role list', () => {
    const error = {
      ...ready,
      phase: 'error' as const,
      error: 'Impossible de vérifier les paramètres administrateur.',
    };
    expect(currentAdminSettings('researcher', sessionA, error)).toMatchObject({
      phase: 'error',
      aal: null,
      roles: [],
      error: error.error,
    });
  });

  it('never displays stale data while another request is loading', () => {
    expect(
      currentAdminSettings('researcher', sessionA, {
        ...ready,
        phase: 'loading',
      }),
    ).toMatchObject({ phase: 'loading', aal: null, roles: [] });
  });
});

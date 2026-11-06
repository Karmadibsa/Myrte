import { describe, expect, it } from 'vitest';
import { currentAdminGate, type AdminGateResolution } from './admin-gate-state';

const sessionA = { syntheticSession: 'first' };
const sessionB = { syntheticSession: 'second' };

const verified: AdminGateResolution = {
  userId: 'synthetic-researcher',
  authSession: sessionA,
  phase: 'allowed',
  roles: ['researcher_admin'],
};

describe('admin gate is always scoped to the current account', () => {
  it('returns only the roles verified for the active account', () => {
    expect(currentAdminGate('synthetic-researcher', sessionA, verified)).toEqual(verified);
  });

  it('never displays old roles during the first React render after a switch', () => {
    expect(currentAdminGate('synthetic-technician', sessionA, verified)).toEqual({
      userId: 'synthetic-technician',
      authSession: sessionA,
      phase: 'loading',
      roles: [],
    });
    expect(currentAdminGate('', sessionA, verified)).toEqual({
      userId: null,
      authSession: sessionA,
      phase: 'loading',
      roles: [],
    });
  });

  it('does not treat a completed verification for a previous account as current', () => {
    const another: AdminGateResolution = {
      userId: 'synthetic-technician',
      authSession: sessionB,
      phase: 'allowed',
      roles: ['technical_admin'],
    };
    expect(currentAdminGate('synthetic-researcher', sessionB, another).phase).toBe('loading');
    expect(currentAdminGate('synthetic-technician', sessionB, another)).toEqual(another);
  });

  it('hides permissions during same-account session refresh until reverified', () => {
    expect(currentAdminGate('synthetic-researcher', sessionB, verified)).toEqual({
      userId: 'synthetic-researcher',
      authSession: sessionB,
      phase: 'loading',
      roles: [],
    });
    expect(currentAdminGate('synthetic-researcher', null, verified).roles).toEqual([]);
  });

  it('does not pass non-authorized or incoherent role states to descendants', () => {
    for (const phase of ['loading', 'aal1', 'forbidden', 'error'] as const) {
      expect(
        currentAdminGate('synthetic-researcher', sessionA, { ...verified, phase }).roles,
      ).toEqual([]);
    }
    expect(currentAdminGate('synthetic-researcher', sessionA, { ...verified, roles: [] })).toEqual({
      userId: 'synthetic-researcher',
      authSession: sessionA,
      phase: 'forbidden',
      roles: [],
    });
  });
});

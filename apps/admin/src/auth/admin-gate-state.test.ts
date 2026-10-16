import { describe, expect, it } from 'vitest';
import { currentAdminGate, type AdminGateResolution } from './admin-gate-state';

const verified: AdminGateResolution = {
  userId: 'synthetic-researcher',
  phase: 'allowed',
  roles: ['researcher_admin'],
};

describe('admin gate is always scoped to the current account', () => {
  it('returns only the roles verified for the active account', () => {
    expect(currentAdminGate('synthetic-researcher', verified)).toEqual(verified);
  });

  it('never displays old roles during the first React render after a switch', () => {
    expect(currentAdminGate('synthetic-technician', verified)).toEqual({
      userId: 'synthetic-technician', phase: 'loading', roles: [],
    });
    expect(currentAdminGate('', verified)).toEqual({
      userId: null, phase: 'loading', roles: [],
    });
  });

  it('does not treat a completed verification for a previous account as current', () => {
    const another: AdminGateResolution = {
      userId: 'synthetic-technician',
      phase: 'allowed',
      roles: ['technical_admin'],
    };
    expect(currentAdminGate('synthetic-researcher', another).phase).toBe('loading');
    expect(currentAdminGate('synthetic-technician', another)).toEqual(another);
  });

  it('does not pass non-authorized or incoherent role states to descendants', () => {
    for (const phase of ['loading', 'aal1', 'forbidden', 'error'] as const) {
      expect(currentAdminGate('synthetic-researcher', { ...verified, phase }).roles)
        .toEqual([]);
    }
    expect(currentAdminGate('synthetic-researcher', { ...verified, roles: [] }))
      .toEqual({
        userId: 'synthetic-researcher', phase: 'forbidden', roles: [],
      });
  });
});

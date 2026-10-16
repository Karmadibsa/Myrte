import { describe, expect, it } from 'vitest';
import { visibleAdminRead, type AdminReadState } from './admin-read-state';

const sessionA = { syntheticSession: 'A' };
const sessionB = { syntheticSession: 'B' };
const ready: AdminReadState<{ participant_code: string }[]> = {
  userId: 'researcher-A', authSession: sessionA,
  phase: 'ready', data: [{ participant_code: 'SYNTH-01' }], error: null,
};

describe('scoped admin research reads', () => {
  it('accepts only results for the active account and session', () => {
    expect(visibleAdminRead('researcher-A', sessionA, ready)).toEqual(ready);
  });

  it('never flashes old researcher data on account or session switch', () => {
    expect(visibleAdminRead('researcher-B', sessionB, ready)).toEqual({
      userId: 'researcher-B', authSession: sessionB,
      phase: 'loading', data: null, error: null,
    });
    expect(visibleAdminRead('researcher-A', sessionB, ready).data).toBeNull();
    expect(visibleAdminRead(null, null, ready).data).toBeNull();
  });

  it('does not show an old result when the current RPC is pending or failed', () => {
    expect(visibleAdminRead('researcher-A', sessionA, {
      ...ready, phase: 'loading',
    }).data).toBeNull();
    expect(visibleAdminRead('researcher-A', sessionA, {
      ...ready, phase: 'error', error: 'Lecture indisponible.',
    })).toMatchObject({ phase: 'error', data: null, error: 'Lecture indisponible.' });
  });

  it('distinguishes a verified empty result from a failed read', () => {
    expect(visibleAdminRead('researcher-A', sessionA, {
      ...ready, data: [],
    })).toMatchObject({ phase: 'ready', data: [] });
    expect(visibleAdminRead('researcher-A', sessionA, {
      ...ready, phase: 'error', data: [],
    }).data).toBeNull();
  });
});

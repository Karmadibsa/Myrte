import { describe, expect, it } from 'vitest';
import {
  requirePrivateRows,
  visiblePrivateRead,
  type PrivateReadState,
} from './private-read-state';

const sessionA = { syntheticSession: 'A' };
const sessionB = { syntheticSession: 'B' };
const ready: PrivateReadState<{ activity: string }[]> = {
  ownerId: 'account-a',
  authSession: sessionA,
  attempt: 2,
  phase: 'ready',
  data: [{ activity: 'SYNTHETIC PRIVATE HISTORY' }],
  error: null,
};

describe('private homepage/history read boundary', () => {
  it('shows data only for the exact current account, session and attempt', () => {
    expect(visiblePrivateRead(ready, 'account-a', sessionA, 2)).toEqual(ready);
  });

  it('hides a previous account or refreshed session on the first render', () => {
    const switched = visiblePrivateRead(ready, 'account-b', sessionB, 2);
    expect(switched).toMatchObject({ ownerId: 'account-b', phase: 'loading', data: null });
    expect(JSON.stringify(switched)).not.toContain('SYNTHETIC PRIVATE HISTORY');
    expect(visiblePrivateRead(ready, 'account-a', sessionB, 2).data).toBeNull();
    expect(visiblePrivateRead(ready, null, null, 2).data).toBeNull();
  });

  it('hides the preceding response and error before a retry effect runs', () => {
    expect(visiblePrivateRead(ready, 'account-a', sessionA, 3)).toEqual({
      ownerId: 'account-a',
      authSession: sessionA,
      attempt: 3,
      phase: 'loading',
      data: null,
      error: null,
    });
    const error = { ...ready, phase: 'error' as const, data: null, error: 'network' };
    expect(visiblePrivateRead(error, 'account-a', sessionA, 3).error).toBeNull();
  });

  it('never exposes old rows after a failed or loading read', () => {
    expect(
      visiblePrivateRead({ ...ready, phase: 'error' }, 'account-a', sessionA, 2).data,
    ).toBeNull();
    expect(
      visiblePrivateRead({ ...ready, phase: 'loading' }, 'account-a', sessionA, 2).data,
    ).toBeNull();
  });

  it('accepts confirmed empty history but rejects unconfirmed/null payloads', () => {
    expect(requirePrivateRows([])).toEqual([]);
    expect(requirePrivateRows([{ session_id: 'SYNTH' }])).toHaveLength(1);
    for (const missing of [null, undefined, {}, '', 0]) {
      expect(() => requirePrivateRows(missing)).toThrow('private_read_unconfirmed');
    }
  });
});

import { describe, expect, it } from 'vitest';
import { visibleAdminRead, type AdminReadState } from './admin-read-state';

const sessionA = { syntheticSession: 'A' };
const sessionB = { syntheticSession: 'B' };
const ready: AdminReadState<{ participant_code: string }[]> = {
  userId: 'researcher-A',
  authSession: sessionA,
  requestKey: 'week:2026-10-12',
  requestRevision: 3,
  phase: 'ready',
  data: [{ participant_code: 'SYNTH-01' }],
  error: null,
};
const visible = (
  state = ready,
  userId: string | null = 'researcher-A',
  session: object | null = sessionA,
  key = 'week:2026-10-12',
  revision = 3,
) => visibleAdminRead(userId, session, state, key, revision);

describe('scoped admin research reads', () => {
  it('accepts only results for the active user, session, query and revision', () => {
    expect(visible()).toEqual(ready);
  });

  it('never flashes prior research data on an account or session switch', () => {
    expect(visible(ready, 'researcher-B', sessionB)).toEqual({
      userId: 'researcher-B',
      authSession: sessionB,
      requestKey: 'week:2026-10-12',
      requestRevision: 3,
      phase: 'loading',
      data: null,
      error: null,
    });
    expect(visible(ready, 'researcher-A', sessionB).data).toBeNull();
    expect(visible(ready, null, null).data).toBeNull();
  });

  it('hides previous research rows on the first render after a query-key change', () => {
    const next = visible(ready, 'researcher-A', sessionA, 'week:2026-10-19');
    expect(next).toMatchObject({
      requestKey: 'week:2026-10-19',
      phase: 'loading',
      data: null,
      error: null,
    });
  });

  it('hides the previous success/error on retry before a new effect starts', () => {
    expect(visible(ready, 'researcher-A', sessionA, ready.requestKey, 4)).toMatchObject({
      requestRevision: 4,
      phase: 'loading',
      data: null,
      error: null,
    });
    expect(
      visible(
        {
          ...ready,
          phase: 'error',
          data: null,
          error: 'Lecture indisponible.',
        },
        'researcher-A',
        sessionA,
        ready.requestKey,
        4,
      ).error,
    ).toBeNull();
  });

  it('does not show old values during loading/error, and distinguishes a confirmed empty result', () => {
    expect(visible({ ...ready, phase: 'loading' }).data).toBeNull();
    expect(
      visible({
        ...ready,
        phase: 'error',
        error: 'Lecture indisponible.',
      }),
    ).toMatchObject({ phase: 'error', data: null, error: 'Lecture indisponible.' });
    expect(visible({ ...ready, data: [] })).toMatchObject({ phase: 'ready', data: [] });
  });
});

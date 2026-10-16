import { describe, expect, it } from 'vitest';
import { pendingWeeklyReviewState, pendingWeeklyReviewStatus } from './weekly-review-queue';

const userId = 'synthetic-user-one';
const weekStart = '2026-10-12';

const base = {
  userId, kind: 'submit_weekly_review' as const,
  updatedAt: '2026-10-15T10:00:00.000Z',
  status: 'pending' as const,
  payload: { weekStart },
};

describe('review queue ownership and duplicate protection', () => {
  it('finds the already-queued review for the active account and week', () => {
    expect(pendingWeeklyReviewStatus([base], userId, weekStart)).toBe('pending');
    expect(pendingWeeklyReviewStatus([base], 'synthetic-user-two', weekStart)).toBeNull();
    expect(pendingWeeklyReviewStatus([base], userId, '2026-10-05')).toBeNull();
  });

  it('also blocks a second submission while replaying or awaiting conflict resolution', () => {
    for (const status of ['pending', 'syncing', 'conflict', 'failed'] as const) {
      expect(pendingWeeklyReviewStatus([{ ...base, status }], userId, weekStart)).toBe(status);
    }
  });

  it('never inspects or accepts an unrelated kind or malformed private payload', () => {
    expect(pendingWeeklyReviewStatus([
      { ...base, kind: 'record_session_result' },
      { ...base, payload: null },
      { ...base, payload: { weekStart: 'another-week' } },
      { ...base, userId: 'synthetic-user-two' },
    ], userId, weekStart)).toBeNull();
  });

  it('returns the most recently updated matching pending review', () => {
    const rows = [
      { ...base, status: 'conflict' as const, updatedAt: '2026-10-15T11:00:00Z' },
      { ...base, status: 'pending' as const, updatedAt: '2026-10-15T12:00:00Z' },
    ];
    expect(pendingWeeklyReviewStatus(rows, userId, weekStart)).toBe('pending');
  });
});

describe('editable versus frozen unsynced review', () => {
  const queued = {
    id: 'submit_weekly_review:synthetic-user-one:2026-10-12',
    userId: 'synthetic-user-one',
    kind: 'submit_weekly_review' as const,
    payload: {
      weekStart: '2026-10-12',
      wantsChange: 'unsure',
      helpedOrComplicatedText: '',
      expectedUpdatedAt: null,
      clientRequestId: '11111111-1111-4111-8111-111111111111',
    },
    status: 'pending' as const,
    attemptCount: 0,
    dispatchAttempted: false,
    uncertainServerOutcome: false,
    createdAt: '2026-10-15T10:00:00Z',
    updatedAt: '2026-10-15T10:00:00Z',
    expiresAt: '2026-10-22T10:00:00Z',
  };

  it('permits editing the one review that has never left this device', () => {
    expect(pendingWeeklyReviewState([queued], queued.userId, '2026-10-12')).toEqual({
      status: 'pending', canReviseBeforeFirstDispatch: true,
      actionSnapshot: {
        kind: queued.kind,
        status: queued.status,
        createdAt: queued.createdAt,
        updatedAt: queued.updatedAt,
        attemptCount: queued.attemptCount,
        lastError: undefined,
        actionRevision: undefined,
      },
    });
  });

  it('freezes reviews with uncertain or already-attempted dispatch', () => {
    expect(pendingWeeklyReviewState([
      { ...queued, uncertainServerOutcome: true },
    ], queued.userId, '2026-10-12')?.canReviseBeforeFirstDispatch).toBe(false);
    expect(pendingWeeklyReviewState([
      { ...queued, dispatchAttempted: true },
    ], queued.userId, '2026-10-12')?.canReviseBeforeFirstDispatch).toBe(false);
    expect(pendingWeeklyReviewState([
      { ...queued, dispatchAttempted: undefined },
    ], queued.userId, '2026-10-12')?.canReviseBeforeFirstDispatch).toBe(false);
  });

  it('uses a fresh opaque revision and exposes no private review text', () => {
    const row = {
      ...queued,
      actionRevision: 'revision-from-transaction',
      payload: { ...queued.payload, helpedOrComplicatedText: 'PRIVATE SYNTHETIC NOTE' },
    };
    const state = pendingWeeklyReviewState([row], queued.userId, '2026-10-12');
    expect(state?.actionSnapshot?.actionRevision).toBe('revision-from-transaction');
    expect(JSON.stringify(state)).not.toContain('PRIVATE SYNTHETIC NOTE');
    expect(JSON.stringify(state)).not.toContain(queued.userId);
  });

  it('never permits editing if multiple old queue identities represent the same week', () => {
    expect(pendingWeeklyReviewState([
      queued,
      { ...queued, id: 'submit_weekly_review:2026-10-12' },
    ], queued.userId, '2026-10-12')?.canReviseBeforeFirstDispatch).toBe(false);
    expect(pendingWeeklyReviewState([queued], 'another-user', '2026-10-12')).toBeNull();
  });
});

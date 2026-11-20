import { describe, expect, it } from 'vitest';
import {
  isCurrentQueueAction,
  mayWriteExpectedWeeklyReview,
  snapshotQueueAction,
  type QueueActionSnapshot,
} from './queue-action-guard';

const shown: QueueActionSnapshot = {
  kind: 'submit_weekly_review',
  status: 'failed',
  createdAt: '2026-10-15T10:00:00.000Z',
  updatedAt: '2026-10-15T11:00:00.000Z',
  attemptCount: 1,
  lastError: 'rpc_unconfirmed',
  actionRevision: 'first-local-revision',
};
const current = {
  id: 'weekly-review-account-a',
  userId: 'account-a',
  kind: shown.kind,
  status: shown.status,
  createdAt: shown.createdAt,
  updatedAt: shown.updatedAt,
  attemptCount: shown.attemptCount,
  lastError: shown.lastError,
  actionRevision: shown.actionRevision,
  payload: { weekStart: '2026-10-12' },
  expiresAt: '2026-10-22T10:00:00.000Z',
};

describe('guard destructive queue actions from a stale tab', () => {
  it('accepts the exact account, queue ID, status and displayed revision', () => {
    expect(isCurrentQueueAction(current, 'account-a', current.id, shown)).toBe(true);
  });

  it('rejects a new operation with a reused local identity', () => {
    expect(
      isCurrentQueueAction(
        { ...current, createdAt: '2026-10-15T11:00:01Z' },
        'account-a',
        current.id,
        shown,
      ),
    ).toBe(false);
    expect(
      isCurrentQueueAction(
        { ...current, actionRevision: 'second-local-revision' },
        'account-a',
        current.id,
        shown,
      ),
    ).toBe(false);
  });

  it('rejects a retry, claim or error change while the button was visible', () => {
    for (const changed of [
      { ...current, status: 'pending' as const },
      { ...current, status: 'syncing' as const },
      { ...current, attemptCount: 2 },
      { ...current, updatedAt: '2026-10-15T11:01:00Z' },
      { ...current, lastError: 'network_error' },
    ]) {
      expect(isCurrentQueueAction(changed, 'account-a', current.id, shown)).toBe(false);
    }
  });

  it('rejects the wrong account or kind, and supports legacy rows only until changed', () => {
    expect(isCurrentQueueAction(current, 'account-b', current.id, shown)).toBe(false);
    expect(
      isCurrentQueueAction(
        { ...current, kind: 'record_session_result' },
        'account-a',
        current.id,
        shown,
      ),
    ).toBe(false);
    const legacy = { ...current, actionRevision: undefined };
    expect(
      isCurrentQueueAction(legacy, 'account-a', current.id, {
        ...shown,
        actionRevision: undefined,
      }),
    ).toBe(true);
    expect(
      isCurrentQueueAction({ ...legacy, actionRevision: 'upgraded' }, 'account-a', current.id, {
        ...shown,
        actionRevision: undefined,
      }),
    ).toBe(false);
  });
});

describe('weekly offline queue compare-and-swap', () => {
  it('creates a review only if the week was still empty at commit', () => {
    expect(mayWriteExpectedWeeklyReview(undefined, null, 'account-a', current.id)).toBe(true);
    expect(mayWriteExpectedWeeklyReview(current, null, 'account-a', current.id)).toBe(false);
    expect(mayWriteExpectedWeeklyReview(undefined, null, '', current.id)).toBe(false);
    expect(mayWriteExpectedWeeklyReview(undefined, null, 'account-a', '')).toBe(false);
  });

  it('replaces only the exact row observed before the edit', () => {
    expect(mayWriteExpectedWeeklyReview(current, shown, 'account-a', current.id)).toBe(true);
    expect(mayWriteExpectedWeeklyReview(undefined, shown, 'account-a', current.id)).toBe(false);
    expect(mayWriteExpectedWeeklyReview(current, shown, 'account-b', current.id)).toBe(false);
    expect(mayWriteExpectedWeeklyReview(current, shown, 'account-a', 'another-id')).toBe(false);
  });

  it('rejects another tab updating the same row within the same millisecond', () => {
    expect(
      mayWriteExpectedWeeklyReview(
        {
          ...current,
          actionRevision: 'other-revision',
        },
        shown,
        'account-a',
        current.id,
      ),
    ).toBe(false);
    expect(
      mayWriteExpectedWeeklyReview(
        {
          ...current,
          status: 'syncing',
        },
        shown,
        'account-a',
        current.id,
      ),
    ).toBe(false);
    expect(
      mayWriteExpectedWeeklyReview(
        {
          ...current,
          attemptCount: 2,
        },
        shown,
        'account-a',
        current.id,
      ),
    ).toBe(false);
  });

  it('keeps legacy no-token entries guarded by the remaining revision fields', () => {
    const legacy = { ...current, actionRevision: undefined };
    const expected = snapshotQueueAction(legacy);
    expect(mayWriteExpectedWeeklyReview(legacy, expected, 'account-a', current.id)).toBe(true);
    expect(
      mayWriteExpectedWeeklyReview(
        {
          ...legacy,
          updatedAt: '2026-10-15T11:00:01.000Z',
        },
        expected,
        'account-a',
        current.id,
      ),
    ).toBe(false);
    expect(
      mayWriteExpectedWeeklyReview(
        {
          ...legacy,
          actionRevision: 'upgraded',
        },
        expected,
        'account-a',
        current.id,
      ),
    ).toBe(false);
  });

  it('a queue snapshot never contains user IDs or private payload text', () => {
    const snapshot = snapshotQueueAction(current);
    expect(snapshot).toEqual(shown);
    expect('payload' in snapshot).toBe(false);
    expect('userId' in snapshot).toBe(false);
    expect(JSON.stringify(snapshot)).not.toContain('weekStart');
  });
});

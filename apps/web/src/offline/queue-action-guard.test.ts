import { describe, expect, it } from 'vitest';
import { isCurrentQueueAction, type QueueActionSnapshot } from './queue-action-guard';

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
    expect(isCurrentQueueAction({ ...current, createdAt: '2026-10-15T11:00:01Z' },
      'account-a', current.id, shown)).toBe(false);
    expect(isCurrentQueueAction({ ...current, actionRevision: 'second-local-revision' },
      'account-a', current.id, shown)).toBe(false);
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
    expect(isCurrentQueueAction({ ...current, kind: 'record_session_result' },
      'account-a', current.id, shown)).toBe(false);
    const legacy = { ...current, actionRevision: undefined };
    expect(isCurrentQueueAction(legacy, 'account-a', current.id,
      { ...shown, actionRevision: undefined })).toBe(true);
    expect(isCurrentQueueAction({ ...legacy, actionRevision: 'upgraded' },
      'account-a', current.id,
      { ...shown, actionRevision: undefined })).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import type { OfflineMutation } from './drafts';
import { summarizeLocalQueueSnapshot } from './local-data-risk';

const now = new Date('2026-10-15T10:00:00.000Z');

function entry(
  id: string,
  userId: string,
  status: OfflineMutation['status'],
  expiresAt: string,
): OfflineMutation {
  return {
    id,
    userId,
    kind: 'create_planned_session',
    payload: { syntheticMarker: id },
    status,
    attemptCount: 1,
    createdAt: '2026-10-14T09:00:00.000Z',
    updatedAt: '2026-10-15T09:00:00.000Z',
    expiresAt,
  };
}

describe('offline queue single-read snapshot', () => {
  it('produces counts and actionable rows from the same set of operations', () => {
    const snapshot = summarizeLocalQueueSnapshot([
      entry('pending-a', 'a', 'pending', '2026-10-18T10:00:00.000Z'),
      entry('failed-a', 'a', 'failed', '2026-10-16T08:00:00.000Z'),
      entry('conflict-a', 'a', 'conflict', '2026-10-16T11:00:00.000Z'),
      entry('syncing-a', 'a', 'syncing', '2026-10-16T09:00:00.000Z'),
    ], 'a', now);

    expect(snapshot.unsyncedCount).toBe(4);
    expect(snapshot.conflictCount).toBe(2);
    expect(snapshot.unsyncedCount - snapshot.conflictCount).toBe(2);
    expect(snapshot.expiringSoonCount).toBe(2);
    expect(snapshot.earliestExpiry).toBe('2026-10-16T08:00:00.000Z');
    expect(snapshot.attention.map((item) => item.id)).toEqual(['failed-a', 'conflict-a']);
  });

  it('never includes entries from a different account, even if passed mixed rows', () => {
    const snapshot = summarizeLocalQueueSnapshot([
      entry('failed-other', 'other', 'failed', '2026-10-15T11:00:00.000Z'),
      entry('pending-current', 'current', 'pending', 'invalid-old-expiry'),
    ], 'current', now);

    expect(snapshot.unsyncedCount).toBe(1);
    expect(snapshot.conflictCount).toBe(0);
    expect(snapshot.expiringSoonCount).toBe(0);
    expect(snapshot.earliestExpiry).toBeNull();
    expect(snapshot.attention).toEqual([]);
    expect(JSON.stringify(snapshot)).not.toContain('failed-other');
  });

  it('returns a safe empty view when there are no entries for the active account', () => {
    const snapshot = summarizeLocalQueueSnapshot([
      entry('conflict-other', 'other', 'conflict', '2026-10-15T11:00:00.000Z'),
    ], 'current', now);

    expect(snapshot).toEqual({
      unsyncedCount: 0,
      conflictCount: 0,
      expiringSoonCount: 0,
      earliestExpiry: null,
      attention: [],
    });
  });
});

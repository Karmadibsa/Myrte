import { describe, expect, it } from 'vitest';
import type { OfflineMutation } from './drafts';
import { countExpiringPersonalDrafts, summarizeLocalQueueSnapshot } from './local-data-risk';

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
    const snapshot = summarizeLocalQueueSnapshot(
      [
        entry('pending-a', 'a', 'pending', '2026-10-18T10:00:00.000Z'),
        entry('failed-a', 'a', 'failed', '2026-10-16T08:00:00.000Z'),
        entry('conflict-a', 'a', 'conflict', '2026-10-16T11:00:00.000Z'),
        entry('syncing-a', 'a', 'syncing', '2026-10-16T09:00:00.000Z'),
      ],
      'a',
      now,
    );

    expect(snapshot.unsyncedCount).toBe(4);
    expect(snapshot.conflictCount).toBe(2);
    expect(snapshot.unsyncedCount - snapshot.conflictCount).toBe(2);
    expect(snapshot.expiringSoonCount).toBe(2);
    expect(snapshot.earliestExpiry).toBe('2026-10-16T08:00:00.000Z');
    expect(snapshot.attention.map((item) => item.id)).toEqual(['failed-a', 'conflict-a']);
  });

  it('never includes entries from a different account, even if passed mixed rows', () => {
    const snapshot = summarizeLocalQueueSnapshot(
      [
        entry('failed-other', 'other', 'failed', '2026-10-15T11:00:00.000Z'),
        entry('pending-current', 'current', 'pending', 'invalid-old-expiry'),
      ],
      'current',
      now,
    );

    expect(snapshot.unsyncedCount).toBe(1);
    expect(snapshot.conflictCount).toBe(0);
    expect(snapshot.expiringSoonCount).toBe(0);
    expect(snapshot.earliestExpiry).toBeNull();
    expect(snapshot.attention).toEqual([]);
    expect(JSON.stringify(snapshot)).not.toContain('failed-other');
  });

  it('returns a safe empty view when there are no entries for the active account', () => {
    const snapshot = summarizeLocalQueueSnapshot(
      [entry('conflict-other', 'other', 'conflict', '2026-10-15T11:00:00.000Z')],
      'current',
      now,
    );

    expect(snapshot).toEqual({
      unsyncedCount: 0,
      conflictCount: 0,
      expiringSoonCount: 0,
      earliestExpiry: null,
      attention: [],
      expiringDraftCount: 0,
    });
  });
});

describe('approaching expiration of personal local drafts', () => {
  const drafts = [
    { userId: 'a', kind: 'planned_session' as const, updatedAt: '2026-10-09T09:00:00.000Z' },
    { userId: 'a', kind: 'weekly_review' as const, updatedAt: '2026-10-15T09:00:00.000Z' },
    { userId: 'other', kind: 'session_result' as const, updatedAt: '2026-10-09T08:00:00.000Z' },
    { userId: 'a', kind: 'activity_catalog' as const, updatedAt: '2026-10-09T07:00:00.000Z' },
    { userId: 'a', kind: 'planned_session' as const, updatedAt: 'invalid-date' },
  ];

  it('warns 24 hours before expiry without including other accounts or cache records', () => {
    expect(countExpiringPersonalDrafts(drafts, 'a', now)).toBe(1);
    expect(countExpiringPersonalDrafts(drafts, 'other', now)).toBe(1);
    expect(countExpiringPersonalDrafts(drafts, 'missing', now)).toBe(0);
  });

  it('keeps draft and queue expiry summaries separate without exposing private data', () => {
    const summary = summarizeLocalQueueSnapshot([], 'a', now, drafts);
    expect(summary.expiringDraftCount).toBe(1);
    expect(summary.expiringSoonCount).toBe(0);
    expect(summary.unsyncedCount).toBe(0);
    expect(JSON.stringify(summary)).not.toContain('updatedAt');
    expect(JSON.stringify(summary)).not.toContain('2026-10-09');
  });

  it('does not warn on an already expired draft, which cleanup handles separately', () => {
    expect(
      countExpiringPersonalDrafts(
        [{ userId: 'a', kind: 'session_result', updatedAt: '2026-10-01T10:00:00.000Z' }],
        'a',
        now,
      ),
    ).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';
import {
  canMigrateLegacyWeeklyReview,
  canReplacePendingWeeklyReview,
  isOfflineMutationIdentityCollision,
  isReplayAccountValid,
  mutationId,
  prepareLegacyWeeklyReviewMigration,
} from './mutations';
import type { OfflineMutation } from './drafts';
import { snapshotQueueAction } from './queue-action-guard';

const review = {
  weekStart: '2026-10-05',
  wantsChange: 'unsure' as const,
  helpedOrComplicatedText: '',
  expectedUpdatedAt: null,
  clientRequestId: 'd51e75d8-e8d1-4a61-9dd3-cda590ee15d5',
};

describe('unknown legacy mutation kinds', () => {
  it('never treats a different kind as a weekly review when computing a queue ID', () => {
    const validReview = {
      weekStart: '2026-10-12',
      wantsChange: 'unsure',
      helpedOrComplicatedText: '',
      expectedUpdatedAt: null,
      clientRequestId: '11111111-1111-4111-8111-111111111111',
    };
    expect(() =>
      mutationId(
        'unknown_old_mutation' as Parameters<typeof mutationId>[0],
        validReview,
        'user-one',
      ),
    ).toThrow('offline_mutation_unknown_kind');
  });
});

describe('offline weekly review identities', () => {
  it('keeps distinct users separate for the same week', () => {
    const first = mutationId('submit_weekly_review', review, 'user-one');
    const second = mutationId('submit_weekly_review', review, 'user-two');
    expect(first).not.toBe(second);
    expect(first).toBe('submit_weekly_review:user-one:2026-10-05');
  });

  it('keeps revisions in the same user/week queue entry', () => {
    const changed = { ...review, wantsChange: 'yes' as const };
    expect(mutationId('submit_weekly_review', changed, 'user-one')).toBe(
      mutationId('submit_weekly_review', review, 'user-one'),
    );
  });
});

describe('legacy offline weekly review migration', () => {
  it('migrates pending entries when no scoped entry exists', () => {
    expect(canMigrateLegacyWeeklyReview('pending', false)).toBe(true);
  });

  it('does not move an in-flight entry or collide with another queued copy', () => {
    expect(canMigrateLegacyWeeklyReview('syncing', false)).toBe(false);
    expect(canMigrateLegacyWeeklyReview('pending', true)).toBe(false);
    expect(canMigrateLegacyWeeklyReview('conflict', true)).toBe(false);
  });
});

describe('legacy weekly key migration retains genuine unsent work', () => {
  const legacy: OfflineMutation = {
    id: 'submit_weekly_review:2026-10-05',
    userId: 'user-one',
    kind: 'submit_weekly_review',
    payload: review,
    status: 'pending',
    attemptCount: 0,
    dispatchAttempted: false,
    uncertainServerOutcome: false,
    claimToken: undefined,
    actionRevision: 'previous-local-revision',
    lastError: undefined,
    createdAt: '2026-10-06T08:00:00Z',
    updatedAt: '2026-10-06T08:00:00Z',
    expiresAt: '2026-10-13T08:00:00Z',
  };
  const targetId = 'submit_weekly_review:user-one:2026-10-05';

  it('preserves a provably unsent request and its exact preflight revision', () => {
    const migrated = prepareLegacyWeeklyReviewMigration(
      legacy,
      targetId,
      'offline',
      snapshotQueueAction(legacy),
      'unused-random-revision',
    );
    expect(migrated).toEqual({
      ...legacy,
      id: targetId,
    });
    expect(canReplacePendingWeeklyReview(migrated, 'offline')).toBe(true);
  });

  it('denies migration when the legacy version changed after preflight', () => {
    const offered = snapshotQueueAction(legacy);
    expect(() =>
      prepareLegacyWeeklyReviewMigration(
        { ...legacy, actionRevision: 'different-tab-wrote-first' },
        targetId,
        'offline',
        offered,
        'new-revision',
      ),
    ).toThrow('offline_mutation_id_reused_with_different_payload');
    expect(() =>
      prepareLegacyWeeklyReviewMigration(legacy, targetId, 'offline', null, 'new-revision'),
    ).toThrow('offline_mutation_id_reused_with_different_payload');
  });

  it('rejects legacy keys that describe another week or an unrelated operation', () => {
    for (const invalid of [
      { ...legacy, id: 'submit_weekly_review:2026-10-12' },
      { ...legacy, payload: { ...review, weekStart: '2026-10-12' } },
      { ...legacy, kind: 'record_session_result' as const },
      { ...legacy, payload: { weekStart: '2026-10-05' } },
    ]) {
      expect(() =>
        prepareLegacyWeeklyReviewMigration(
          invalid,
          targetId,
          'offline',
          undefined,
          'replacement-revision',
        ),
      ).toThrow('offline_mutation_id_reused_with_different_payload');
    }
    expect(() =>
      prepareLegacyWeeklyReviewMigration(
        legacy,
        'submit_weekly_review:another-user:2026-10-05',
        'offline',
        undefined,
        'replacement-revision',
      ),
    ).toThrow('offline_mutation_id_reused_with_different_payload');
  });

  it('does not turn unknown legacy dispatch history into a safe pending retry', () => {
    for (const old of [
      { ...legacy, dispatchAttempted: undefined },
      { ...legacy, uncertainServerOutcome: undefined },
      { ...legacy, dispatchAttempted: true },
      { ...legacy, claimToken: 'old-claim' },
      { ...legacy, attemptCount: 1 },
      { ...legacy, status: 'failed' as const },
    ]) {
      const migrated = prepareLegacyWeeklyReviewMigration(
        old,
        targetId,
        'uncertain',
        undefined,
        'replacement-revision',
      );
      expect(migrated.dispatchAttempted).toBe(true);
      expect(migrated.actionRevision).toBe('replacement-revision');
      expect(migrated.payload).toEqual(review);
      expect(canReplacePendingWeeklyReview(migrated, 'offline')).toBe(false);
    }
  });
});

describe('offline replay ownership', () => {
  it('only allows the same active authenticated account to replay', () => {
    expect(isReplayAccountValid('user-a', 'user-a')).toBe(true);
    expect(isReplayAccountValid('user-a', 'user-b')).toBe(false);
  });

  it('fails closed on logout, missing or malformed session identity', () => {
    expect(isReplayAccountValid('user-a', null)).toBe(false);
    expect(isReplayAccountValid('user-a', undefined)).toBe(false);
    expect(isReplayAccountValid('', '')).toBe(false);
    expect(isReplayAccountValid('user-a', '')).toBe(false);
  });
});

describe('uncertain weekly review replay immutability', () => {
  const freshOffline = {
    kind: 'submit_weekly_review' as const,
    status: 'pending' as const,
    attemptCount: 0,
    dispatchAttempted: false,
    uncertainServerOutcome: false,
    lastError: undefined,
    payload: review,
  };

  it('allows replacing a purely offline and never-dispatched pending review', () => {
    expect(canReplacePendingWeeklyReview(freshOffline, 'offline')).toBe(true);
  });

  it('never changes a review known to have been sent before a response was lost', () => {
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          uncertainServerOutcome: true,
        },
        'offline',
      ),
    ).toBe(false);
    expect(canReplacePendingWeeklyReview(freshOffline, 'uncertain')).toBe(false);
  });

  it('freezes a review as soon as it may have reached the server', () => {
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          dispatchAttempted: true,
        },
        'offline',
      ),
    ).toBe(false);
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          attemptCount: 1,
        },
        'offline',
      ),
    ).toBe(false);
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          status: 'syncing',
        },
        'offline',
      ),
    ).toBe(false);
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          status: 'failed',
        },
        'offline',
      ),
    ).toBe(false);
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          status: 'conflict',
        },
        'offline',
      ),
    ).toBe(false);
  });

  it('treats legacy entries and unexplained errors as unsafe to replace', () => {
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          dispatchAttempted: undefined,
        },
        'offline',
      ),
    ).toBe(false);
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          uncertainServerOutcome: undefined,
        },
        'offline',
      ),
    ).toBe(false);
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          lastError: 'network_error',
        },
        'offline',
      ),
    ).toBe(false);
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          kind: 'record_session_result',
        },
        'offline',
      ),
    ).toBe(false);
    expect(
      canReplacePendingWeeklyReview(
        {
          ...freshOffline,
          payload: { weekStart: review.weekStart, clientRequestId: 'invalid-uuid' },
        },
        'offline',
      ),
    ).toBe(false);
  });
});

describe('safe offline queue collision classification', () => {
  it('recognizes the internal immutable-request identity error', () => {
    expect(
      isOfflineMutationIdentityCollision(
        new Error('offline_mutation_id_reused_with_different_payload'),
      ),
    ).toBe(true);
  });

  it('does not confuse network failures, authorization or arbitrary errors with queue collisions', () => {
    expect(isOfflineMutationIdentityCollision(new Error('network_error'))).toBe(false);
    expect(isOfflineMutationIdentityCollision(new Error('permission denied'))).toBe(false);
    expect(
      isOfflineMutationIdentityCollision({
        message: 'offline_mutation_id_reused_with_different_payload',
      }),
    ).toBe(false);
    expect(isOfflineMutationIdentityCollision(null)).toBe(false);
  });
});

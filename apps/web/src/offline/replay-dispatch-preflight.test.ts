import { describe, expect, it } from 'vitest';
import type { OfflineMutation } from './drafts';
import {
  invalidQueuedMutationUpdate,
  isDispatchableQueuedMutation,
} from './replay-dispatch-preflight';

const owner = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const request = '11111111-1111-4111-8111-111111111111';
const activity = '22222222-2222-4222-8222-222222222222';
const session = '33333333-3333-4333-8333-333333333333';
const week = '2026-10-12';
type Candidate = Pick<
  OfflineMutation,
  | 'id'
  | 'userId'
  | 'kind'
  | 'payload'
  | 'status'
  | 'dispatchAttempted'
  | 'uncertainServerOutcome'
  | 'attemptCount'
  | 'lastError'
  | 'claimToken'
>;

const planned: Candidate = {
  id: `create_planned_session:${request}`,
  userId: owner,
  kind: 'create_planned_session',
  status: 'pending',
  dispatchAttempted: false,
  uncertainServerOutcome: false,
  attemptCount: 0,
  lastError: undefined,
  claimToken: undefined,
  payload: {
    clientRequestId: request,
    activityTypeId: activity,
    planningPrecision: 'date',
    plannedDate: '2026-10-15',
  },
};
const spontaneous: Candidate = {
  ...planned,
  kind: 'create_spontaneous_session',
  id: `create_spontaneous_session:${request}`,
  payload: {
    clientRequestId: request,
    activityTypeId: activity,
    actualStartedAt: '2026-10-15T17:00:00+02:00',
  },
};
const result: Candidate = {
  ...planned,
  kind: 'record_session_result',
  id: `record_session_result:${request}`,
  payload: {
    clientRequestId: request,
    sessionId: session,
    expectedUpdatedAt: '2026-10-15T10:00:00+02:00',
    resultStatus: 'completed_as_planned',
    secondaryReasonIds: [],
  },
};
const review: Candidate = {
  ...planned,
  kind: 'submit_weekly_review',
  id: `submit_weekly_review:${owner}:${week}`,
  payload: {
    weekStart: week,
    clientRequestId: request,
    wantsChange: 'unsure',
    helpedOrComplicatedText: '',
    expectedUpdatedAt: null,
  },
};

describe('pre-dispatch validation of persisted queue data', () => {
  it('recognizes the four validated canonical queue formats', () => {
    for (const row of [planned, spontaneous, result, review]) {
      expect(isDispatchableQueuedMutation(row)).toBe(true);
    }
  });

  it('preserves support for a well-formed legacy week-only queue identity', () => {
    expect(
      isDispatchableQueuedMutation({
        ...review,
        id: `submit_weekly_review:${week}`,
      }),
    ).toBe(true);
  });

  it('never dispatches an unknown kind as a weekly review', () => {
    expect(
      isDispatchableQueuedMutation({
        ...review,
        kind: 'unknown_old_type' as Candidate['kind'],
      }),
    ).toBe(false);
  });

  it('rejects a changed owner, malformed payload and mismatching request IDs', () => {
    for (const row of [planned, spontaneous, result, review]) {
      expect(isDispatchableQueuedMutation({ ...row, userId: '' })).toBe(false);
      expect(isDispatchableQueuedMutation({ ...row, payload: null })).toBe(false);
      expect(isDispatchableQueuedMutation({ ...row, payload: {} })).toBe(false);
      expect(isDispatchableQueuedMutation({ ...row, id: 'unrelated-queue-key' })).toBe(false);
      // Creation/result queue IDs are UUID-derived. Weekly reviews are
      // intentionally keyed by OWNER + WEEK, so a UUID-only change does
      // not change their queue identity (other write guards govern edits).
      if (row.kind !== 'submit_weekly_review') {
        expect(
          isDispatchableQueuedMutation({
            ...row,
            payload: {
              ...(row.payload as Record<string, unknown>),
              clientRequestId: '44444444-4444-4444-8444-444444444444',
            },
          }),
        ).toBe(false);
      }
    }
  });

  it('uses the week rather than request UUID to identify a weekly review', () => {
    expect(
      isDispatchableQueuedMutation({
        ...review,
        payload: {
          ...(review.payload as Record<string, unknown>),
          clientRequestId: '44444444-4444-4444-8444-444444444444',
        },
      }),
    ).toBe(true);
    expect(
      isDispatchableQueuedMutation({
        ...review,
        payload: {
          ...(review.payload as Record<string, unknown>),
          weekStart: '2026-10-05',
        },
      }),
    ).toBe(false);
    expect(
      isDispatchableQueuedMutation({
        ...review,
        id: `submit_weekly_review:${week}`,
        payload: {
          ...(review.payload as Record<string, unknown>),
          weekStart: '2026-10-05',
        },
      }),
    ).toBe(false);
  });

  it('refuses legacy uncertain or already claimed work rather than replaying it', () => {
    for (const row of [planned, spontaneous, result, review]) {
      expect(isDispatchableQueuedMutation({ ...row, dispatchAttempted: true })).toBe(false);
      expect(isDispatchableQueuedMutation({ ...row, dispatchAttempted: undefined })).toBe(false);
      expect(isDispatchableQueuedMutation({ ...row, uncertainServerOutcome: true })).toBe(false);
      expect(isDispatchableQueuedMutation({ ...row, uncertainServerOutcome: undefined })).toBe(
        false,
      );
      expect(isDispatchableQueuedMutation({ ...row, attemptCount: 1 })).toBe(false);
      expect(isDispatchableQueuedMutation({ ...row, lastError: 'network_error' })).toBe(false);
      expect(isDispatchableQueuedMutation({ ...row, claimToken: 'old-inflight-claim' })).toBe(
        false,
      );
      expect(isDispatchableQueuedMutation({ ...row, status: 'syncing' })).toBe(false);
      expect(isDispatchableQueuedMutation({ ...row, status: 'failed' })).toBe(false);
    }
  });

  it('quarantines without replacing private input, original request or expiry', () => {
    expect(
      invalidQueuedMutationUpdate(
        {
          dispatchAttempted: false,
          uncertainServerOutcome: false,
        },
        '2026-10-16T20:00:00Z',
        'new-revision',
      ),
    ).toEqual({
      status: 'failed',
      lastError: 'invalid_offline_payload',
      dispatchAttempted: false,
      uncertainServerOutcome: false,
      claimToken: undefined,
      actionRevision: 'new-revision',
      updatedAt: '2026-10-16T20:00:00Z',
    });
    // In-flight legacy entries retain their uncertainty, not proof of safety.
    expect(
      invalidQueuedMutationUpdate(
        {
          dispatchAttempted: true,
          uncertainServerOutcome: true,
        },
        '2026-10-16T20:00:00Z',
        'new-revision',
      ).uncertainServerOutcome,
    ).toBe(true);
  });
});

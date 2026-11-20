import { describe, expect, it } from 'vitest';
import { isRecordedOfflineMutation, isSameUnconfirmedSnapshot } from './verify-unconfirmed';
import { isCurrentPrivateSession } from '../lib/private-read-state';

const userId = '11111111-1111-4111-8111-111111111111';
const otherUser = '22222222-2222-4222-8222-222222222222';
const requestId = '33333333-3333-4333-8333-333333333333';
const anotherRequest = '44444444-4444-4444-8444-444444444444';
const sessionId = '55555555-5555-4555-8555-555555555555';
const activityId = '66666666-6666-4666-8666-666666666666';

const planned = {
  kind: 'create_planned_session' as const,
  payload: {
    clientRequestId: requestId,
    activityTypeId: activityId,
    planningPrecision: 'date' as const,
    plannedDate: '2026-10-15',
  },
};
const spontaneous = {
  kind: 'create_spontaneous_session' as const,
  payload: {
    clientRequestId: requestId,
    activityTypeId: activityId,
    actualStartedAt: '2026-10-15T16:00:00+02:00',
  },
};
const result = {
  kind: 'record_session_result' as const,
  payload: {
    clientRequestId: requestId,
    sessionId,
    expectedUpdatedAt: '2026-10-15T09:00:00+02:00',
    resultStatus: 'completed_as_planned' as const,
    secondaryReasonIds: [],
  },
};
const review = {
  kind: 'submit_weekly_review' as const,
  payload: {
    clientRequestId: requestId,
    weekStart: '2026-10-12',
    wantsChange: 'unsure' as const,
    helpedOrComplicatedText: '',
    expectedUpdatedAt: null,
  },
};

describe('read-only verification of a stored offline write', () => {
  it('recognizes a matching planned or spontaneous activity from the same account', () => {
    expect(
      isRecordedOfflineMutation(
        planned,
        {
          id: sessionId,
          user_id: userId,
          origin: 'planned',
          client_request_id: requestId,
        },
        userId,
      ),
    ).toBe(true);
    expect(
      isRecordedOfflineMutation(
        spontaneous,
        {
          id: sessionId,
          user_id: userId,
          origin: 'spontaneous',
          client_request_id: requestId,
        },
        userId,
      ),
    ).toBe(true);
  });

  it('requires both the recorded result status and its exact request UUID', () => {
    const row = {
      id: sessionId,
      user_id: userId,
      result_status: 'completed_as_planned',
      result_client_request_id: requestId,
    };
    expect(isRecordedOfflineMutation(result, row, userId)).toBe(true);
    expect(
      isRecordedOfflineMutation(
        result,
        {
          ...row,
          result_client_request_id: anotherRequest,
        },
        userId,
      ),
    ).toBe(false);
    expect(
      isRecordedOfflineMutation(
        result,
        {
          ...row,
          result_status: 'cancelled',
        },
        userId,
      ),
    ).toBe(false);
  });

  it('requires exact week and most recent request ID in the returned review', () => {
    const row = {
      id: sessionId,
      user_id: userId,
      week_start: '2026-10-12',
      last_client_request_id: requestId,
    };
    expect(isRecordedOfflineMutation(review, row, userId)).toBe(true);
    expect(isRecordedOfflineMutation(review, { ...row, week_start: '2026-10-05' }, userId)).toBe(
      false,
    );
    expect(
      isRecordedOfflineMutation(
        review,
        {
          ...row,
          last_client_request_id: anotherRequest,
        },
        userId,
      ),
    ).toBe(false);
  });

  it('refuses another account, missing data or ambiguous responses', () => {
    for (const item of [planned, spontaneous, result, review]) {
      const row = {
        id: sessionId,
        user_id: otherUser,
        origin: 'planned',
        client_request_id: requestId,
        result_status: 'completed_as_planned',
        result_client_request_id: requestId,
        week_start: '2026-10-12',
        last_client_request_id: requestId,
      };
      expect(isRecordedOfflineMutation(item, row, userId)).toBe(false);
      expect(isRecordedOfflineMutation(item, null, userId)).toBe(false);
      expect(isRecordedOfflineMutation(item, [row], userId)).toBe(false);
      expect(isRecordedOfflineMutation(item, { ...row, user_id: userId }, '')).toBe(false);
    }
  });
});

describe('asynchronous reconciliation cannot confirm a replaced local operation', () => {
  const original = {
    id: 'operation-1',
    userId,
    kind: 'record_session_result' as const,
    status: 'failed' as const,
    payload: result.payload,
    lastError: 'rpc_unconfirmed',
    dispatchAttempted: true,
    uncertainServerOutcome: true,
    claimToken: undefined,
    actionRevision: 'original-opaque-revision',
    attemptCount: 1,
    createdAt: '2026-10-15T10:00:00Z',
    updatedAt: '2026-10-15T10:01:00Z',
    expiresAt: '2026-10-22T10:00:00Z',
  };

  it('recognizes the same operation even after a fresh IndexedDB read', () => {
    expect(isSameUnconfirmedSnapshot(original, { ...original })).toBe(true);
  });

  it('rejects a local operation discarded, retried or replaced while reading', () => {
    expect(isSameUnconfirmedSnapshot(original, undefined)).toBe(false);
    expect(isSameUnconfirmedSnapshot(original, { ...original, status: 'pending' })).toBe(false);
    expect(isSameUnconfirmedSnapshot(original, { ...original, attemptCount: 2 })).toBe(false);
    // Two queue revisions can share a millisecond timestamp. The version token
    // must reject a confirmation computed for a previous revision anyway.
    expect(
      isSameUnconfirmedSnapshot(original, {
        ...original,
        actionRevision: 'replaced-opaque-revision',
      }),
    ).toBe(false);
    expect(
      isSameUnconfirmedSnapshot(original, { ...original, createdAt: '2026-10-15T10:02:00Z' }),
    ).toBe(false);
    expect(isSameUnconfirmedSnapshot(original, { ...original, userId: otherUser })).toBe(false);
    expect(
      isSameUnconfirmedSnapshot(original, {
        ...original,
        payload: { ...original.payload, clientRequestId: anotherRequest },
      }),
    ).toBe(false);
  });

  it('supports unchanged legacy rows but never treats an upgraded revision as identical', () => {
    const legacy = { ...original, actionRevision: undefined };
    expect(isSameUnconfirmedSnapshot(legacy, { ...legacy })).toBe(true);
    expect(isSameUnconfirmedSnapshot(legacy, { ...legacy, actionRevision: 'new-revision' })).toBe(
      false,
    );
  });
});

describe('read-only reconciliation auth scope', () => {
  const sessionA = { user: { id: userId }, access_token: 'synthetic-auth-a' };
  const sessionB = { user: { id: userId }, access_token: 'synthetic-auth-b' };
  const scope = { ownerId: userId, accessToken: sessionA.access_token };

  it('preserves evidence only while the exact account AND JWT remain active', () => {
    expect(isCurrentPrivateSession(scope, sessionA)).toBe(true);
    expect(isCurrentPrivateSession(scope, sessionB)).toBe(false);
    expect(
      isCurrentPrivateSession(scope, {
        user: { id: otherUser },
        access_token: sessionA.access_token,
      }),
    ).toBe(false);
    expect(isCurrentPrivateSession(scope, null)).toBe(false);
  });

  it('does not inherit a previous confirmation after same-user logout/login', () => {
    const reauthenticated = { ...sessionA, access_token: 'new-login-token' };
    expect(reauthenticated.user.id).toBe(sessionA.user.id);
    expect(isCurrentPrivateSession(scope, reauthenticated)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { isConfirmedOfflineReplay } from './replay-confirmation';

const requestId = '11111111-1111-4111-8111-111111111111';
const activityId = '22222222-2222-4222-8222-222222222222';
const sessionId = '33333333-3333-4333-8333-333333333333';
const differentId = '44444444-4444-4444-8444-444444444444';
const week = '2026-10-12';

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
    actualStartedAt: '2026-10-15T17:00:00+02:00',
  },
};
const result = {
  kind: 'record_session_result' as const,
  payload: {
    clientRequestId: requestId,
    sessionId,
    expectedUpdatedAt: '2026-10-15T10:00:00+02:00',
    resultStatus: 'completed_as_planned' as const,
    secondaryReasonIds: [],
  },
};
const review = {
  kind: 'submit_weekly_review' as const,
  payload: {
    clientRequestId: requestId,
    weekStart: week,
    wantsChange: 'unsure' as const,
    helpedOrComplicatedText: 'Un bilan sans jugement',
    expectedUpdatedAt: null,
  },
};

describe('confirming replay before deleting an offline operation', () => {
  it('accepts valid PostgREST composite rows for each supported write', () => {
    expect(
      isConfirmedOfflineReplay(planned, {
        id: sessionId,
        client_request_id: requestId,
        origin: 'planned',
      }),
    ).toBe(true);
    expect(
      isConfirmedOfflineReplay(spontaneous, [
        {
          id: sessionId,
          origin: 'spontaneous',
          client_request_id: requestId,
        },
      ]),
    ).toBe(true);
    expect(
      isConfirmedOfflineReplay(result, {
        id: sessionId,
        result_status: 'completed_as_planned',
        result_client_request_id: requestId,
      }),
    ).toBe(true);
    expect(
      isConfirmedOfflineReplay(review, {
        id: sessionId,
        week_start: week,
        last_client_request_id: requestId,
      }),
    ).toBe(true);
  });

  it('rejects a replay response owned by another account', () => {
    const activeUser = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const otherUser = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    expect(
      isConfirmedOfflineReplay(
        planned,
        {
          id: sessionId,
          client_request_id: requestId,
          origin: 'planned',
          user_id: activeUser,
        },
        activeUser,
      ),
    ).toBe(true);
    expect(
      isConfirmedOfflineReplay(
        planned,
        {
          id: sessionId,
          client_request_id: requestId,
          origin: 'planned',
          user_id: otherUser,
        },
        activeUser,
      ),
    ).toBe(false);
    expect(
      isConfirmedOfflineReplay(
        planned,
        {
          id: sessionId,
          client_request_id: requestId,
          origin: 'planned',
        },
        activeUser,
      ),
    ).toBe(false);
  });

  it('never accepts HTTP success with an empty or malformed RPC body', () => {
    for (const operation of [planned, spontaneous, result, review]) {
      for (const data of [null, undefined, [], {}, 'OK', true, { id: 'bad' }]) {
        expect(isConfirmedOfflineReplay(operation, data)).toBe(false);
      }
    }
  });

  it('rejects a response for a different request, session, week or result status', () => {
    expect(
      isConfirmedOfflineReplay(planned, {
        id: sessionId,
        client_request_id: differentId,
      }),
    ).toBe(false);
    expect(
      isConfirmedOfflineReplay(spontaneous, {
        id: sessionId,
        origin: 'planned',
        client_request_id: requestId,
      }),
    ).toBe(false);
    expect(
      isConfirmedOfflineReplay(result, {
        id: differentId,
        result_status: 'completed_as_planned',
      }),
    ).toBe(false);
    expect(
      isConfirmedOfflineReplay(result, {
        id: sessionId,
        result_status: 'cancelled',
        result_client_request_id: requestId,
      }),
    ).toBe(false);
    expect(
      isConfirmedOfflineReplay(result, {
        id: sessionId,
        result_status: 'completed_as_planned',
        result_client_request_id: differentId,
      }),
    ).toBe(false);
    expect(
      isConfirmedOfflineReplay(result, {
        id: sessionId,
        result_status: 'completed_as_planned',
      }),
    ).toBe(false);
    expect(
      isConfirmedOfflineReplay(planned, {
        id: sessionId,
        client_request_id: requestId,
        origin: 'spontaneous',
      }),
    ).toBe(false);
    expect(
      isConfirmedOfflineReplay(review, {
        id: sessionId,
        week_start: '2026-10-05',
        last_client_request_id: requestId,
      }),
    ).toBe(false);
    expect(
      isConfirmedOfflineReplay(review, {
        id: sessionId,
        week_start: week,
        last_client_request_id: differentId,
      }),
    ).toBe(false);
  });

  it('rejects ambiguous arrays rather than selecting a convenient first row', () => {
    const row = { id: sessionId, week_start: week, last_client_request_id: requestId };
    expect(isConfirmedOfflineReplay(review, [row, row])).toBe(false);
  });

  it('does not mistake invalid locally stored requests for confirmation', () => {
    expect(
      isConfirmedOfflineReplay(
        {
          kind: 'submit_weekly_review',
          payload: { ...review.payload, clientRequestId: 'invalid' },
        },
        {
          id: sessionId,
          week_start: week,
          last_client_request_id: requestId,
        },
      ),
    ).toBe(false);
  });
});

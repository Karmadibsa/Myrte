import { describe, expect, it } from 'vitest';
import { isConfirmedOfflineReplay } from './replay-confirmation';

const userId = '11111111-1111-4111-8111-111111111111';
const anotherUser = '22222222-2222-4222-8222-222222222222';
const clientRequestId = '33333333-3333-4333-8333-333333333333';
const anotherRequestId = '44444444-4444-4444-8444-444444444444';
const sessionId = '55555555-5555-4555-8555-555555555555';
const activityId = '66666666-6666-4666-8666-666666666666';

const planned = {
  kind: 'create_planned_session' as const,
  payload: {
    clientRequestId,
    activityTypeId: activityId,
    planningPrecision: 'date' as const,
    plannedDate: '2026-10-15',
  },
};
const spontaneous = {
  kind: 'create_spontaneous_session' as const,
  payload: {
    clientRequestId,
    activityTypeId: activityId,
    actualStartedAt: '2026-10-15T16:00:00+02:00',
  },
};
const review = {
  kind: 'submit_weekly_review' as const,
  payload: {
    clientRequestId,
    weekStart: '2026-10-12',
    wantsChange: 'unsure' as const,
    helpedOrComplicatedText: '',
    expectedUpdatedAt: null,
  },
};

describe('direct web RPCs require an exact receipt before removing a draft', () => {
  it('does not accept a transport success containing an arbitrary valid UUID', () => {
    for (const item of [planned, spontaneous, review]) {
      expect(isConfirmedOfflineReplay(item, { id: sessionId }, userId)).toBe(false);
      expect(isConfirmedOfflineReplay(item, null, userId)).toBe(false);
    }
  });

  it('confirms only the planned request, origin and owner actually submitted', () => {
    const response = {
      id: sessionId,
      user_id: userId,
      origin: 'planned',
      client_request_id: clientRequestId,
    };
    expect(isConfirmedOfflineReplay(planned, response, userId)).toBe(true);
    expect(isConfirmedOfflineReplay(planned, { ...response, origin: 'spontaneous' }, userId)).toBe(
      false,
    );
    expect(
      isConfirmedOfflineReplay(
        planned,
        {
          ...response,
          client_request_id: anotherRequestId,
        },
        userId,
      ),
    ).toBe(false);
    expect(isConfirmedOfflineReplay(planned, { ...response, user_id: anotherUser }, userId)).toBe(
      false,
    );
  });

  it('confirms only the spontaneous activity with the matching request UUID', () => {
    const response = {
      id: sessionId,
      user_id: userId,
      origin: 'spontaneous',
      client_request_id: clientRequestId,
    };
    expect(isConfirmedOfflineReplay(spontaneous, response, userId)).toBe(true);
    expect(isConfirmedOfflineReplay(spontaneous, { ...response, origin: 'planned' }, userId)).toBe(
      false,
    );
    expect(
      isConfirmedOfflineReplay(
        spontaneous,
        {
          ...response,
          client_request_id: anotherRequestId,
        },
        userId,
      ),
    ).toBe(false);
  });

  it('does not mistake another week or another review request for confirmation', () => {
    const response = {
      id: sessionId,
      user_id: userId,
      week_start: '2026-10-12',
      last_client_request_id: clientRequestId,
    };
    expect(isConfirmedOfflineReplay(review, response, userId)).toBe(true);
    expect(
      isConfirmedOfflineReplay(
        review,
        {
          ...response,
          week_start: '2026-10-05',
        },
        userId,
      ),
    ).toBe(false);
    expect(
      isConfirmedOfflineReplay(
        review,
        {
          ...response,
          last_client_request_id: anotherRequestId,
        },
        userId,
      ),
    ).toBe(false);
    expect(isConfirmedOfflineReplay(review, { ...response, user_id: anotherUser }, userId)).toBe(
      false,
    );
  });
});

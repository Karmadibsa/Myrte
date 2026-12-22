import { describe, expect, it } from 'vitest';
import {
  createPlannedSessionSchema,
  createSpontaneousSessionSchema,
  recordSessionResultSchema,
} from './session-inputs';

const sessionId = '11111111-1111-4111-8111-111111111111';
const activityId = '22222222-2222-4222-8222-222222222222';

it('requires valid date and time for datetime planning', () => {
  expect(
    createPlannedSessionSchema.safeParse({
      activityTypeId: activityId,
      planningPrecision: 'datetime',
      plannedDate: '2026-10-06',
    }).success,
  ).toBe(false);

  expect(
    createPlannedSessionSchema.safeParse({
      activityTypeId: activityId,
      planningPrecision: 'datetime',
      plannedDate: '2026-99-99',
      plannedTime: '25:70',
    }).success,
  ).toBe(false);
});

it('accepts PostgreSQL timestamps with an explicit offset', () => {
  const result = recordSessionResultSchema.safeParse({
    sessionId,
    expectedUpdatedAt: '2026-10-05T14:00:00+02:00',
    clientRequestId: '33333333-3333-4333-8333-333333333334',
    resultStatus: 'completed_as_planned',
  });
  expect(result.success).toBe(true);
});

describe('session result rules', () => {
  const base = {
    sessionId,
    expectedUpdatedAt: '2026-10-05T12:00:00.000Z',
    clientRequestId: '33333333-3333-4333-8333-333333333333',
  };

  it('rejects feeling on cancelled sessions', () => {
    const result = recordSessionResultSchema.safeParse({
      ...base,
      resultStatus: 'cancelled',
      feelingScore: 1,
      actualStartedAt: '2026-10-05T12:00:00.000Z',
    });
    expect(result.success).toBe(false);
  });

  it('accepts a feeling for a completed session without inventing an actual start timestamp', () => {
    const result = recordSessionResultSchema.safeParse({
      ...base,
      resultStatus: 'completed_as_planned',
      feelingScore: 1,
    });
    expect(result.success).toBe(true);
  });

  it('requires an explicit adaptation dimension for completed_adapted', () => {
    const result = recordSessionResultSchema.safeParse({
      ...base,
      resultStatus: 'completed_adapted',
      actualStartedAt: '2026-10-05T12:00:00.000Z',
      adaptation: {},
    });
    expect(result.success).toBe(false);
  });

  it('rejects adaptation details on non-adapted results', () => {
    const result = recordSessionResultSchema.safeParse({
      ...base,
      resultStatus: 'completed_as_planned',
      actualStartedAt: '2026-10-05T12:00:00.000Z',
      adaptation: { changedDuration: true },
    });
    expect(result.success).toBe(false);
  });

  it('requires the activity adaptation flag when an actual activity is supplied', () => {
    const result = recordSessionResultSchema.safeParse({
      ...base,
      resultStatus: 'completed_adapted',
      actualActivityTypeId: activityId,
      adaptation: { changedDuration: true },
    });
    expect(result.success).toBe(false);
  });

  it('requires changedOther when adaptation free text is present', () => {
    const result = recordSessionResultSchema.safeParse({
      ...base,
      resultStatus: 'completed_adapted',
      actualStartedAt: '2026-10-05T12:00:00.000Z',
      adaptation: {
        changedDuration: true,
        otherText: 'Autre adaptation',
      },
    });
    expect(result.success).toBe(false);
  });

  it('rejects duplicate or overlapping reasons', () => {
    expect(
      recordSessionResultSchema.safeParse({
        ...base,
        resultStatus: 'cancelled',
        secondaryReasonIds: [1, 1],
      }).success,
    ).toBe(false);

    expect(
      recordSessionResultSchema.safeParse({
        ...base,
        resultStatus: 'cancelled',
        primaryReasonId: 1,
        secondaryReasonIds: [1],
      }).success,
    ).toBe(false);
  });

  it('requires a primary reason for reason free text', () => {
    const result = recordSessionResultSchema.safeParse({
      ...base,
      resultStatus: 'cancelled',
      reasonFreeText: 'Précision',
    });
    expect(result.success).toBe(false);
  });

  it('rejects discrepancy reasons when result is as planned', () => {
    const result = recordSessionResultSchema.safeParse({
      ...base,
      resultStatus: 'completed_as_planned',
      actualStartedAt: '2026-10-05T12:00:00.000Z',
      primaryReasonId: 1,
    });
    expect(result.success).toBe(false);
  });

  it('accepts a coherent adapted result', () => {
    const result = recordSessionResultSchema.safeParse({
      ...base,
      resultStatus: 'completed_adapted',
      actualStartedAt: '2026-10-05T12:00:00.000Z',
      feelingScore: 2,
      primaryReasonId: 1,
      secondaryReasonIds: [2],
      adaptation: {
        changedDuration: true,
      },
    });
    expect(result.success).toBe(true);
  });
});

describe('session measurement bounds', () => {
  it('rejects implausible planned duration and distance', () => {
    expect(
      createPlannedSessionSchema.safeParse({
        activityTypeId: activityId,
        planningPrecision: 'date',
        plannedDate: '2026-10-06',
        plannedDurationMinutes: 10081,
      }).success,
    ).toBe(false);

    expect(
      createPlannedSessionSchema.safeParse({
        activityTypeId: activityId,
        planningPrecision: 'date',
        plannedDate: '2026-10-06',
        plannedDistanceMeters: 10000001,
      }).success,
    ).toBe(false);
  });

  it('keeps very large but technically valid values available', () => {
    expect(
      createPlannedSessionSchema.safeParse({
        activityTypeId: activityId,
        planningPrecision: 'date',
        plannedDate: '2026-10-06',
        plannedDurationMinutes: 10080,
        plannedDistanceMeters: 10000000,
      }).success,
    ).toBe(true);
  });
});

describe('spontaneous session rules', () => {
  const base = {
    activityTypeId: activityId,
    actualStartedAt: '2026-10-05T12:00:00.000Z',
    clientRequestId: '77777777-7777-4777-8777-777777777777',
  };

  it('requires an explicit start timestamp and idempotency key', () => {
    expect(
      createSpontaneousSessionSchema.safeParse({
        activityTypeId: activityId,
      }).success,
    ).toBe(false);

    expect(createSpontaneousSessionSchema.safeParse(base).success).toBe(true);
  });

  it('accepts Feeling Scale values and rejects values outside -5 to +5', () => {
    expect(
      createSpontaneousSessionSchema.safeParse({
        ...base,
        feelingScore: 5,
      }).success,
    ).toBe(true);

    expect(
      createSpontaneousSessionSchema.safeParse({
        ...base,
        feelingScore: 6,
      }).success,
    ).toBe(false);
  });
});

describe('« J’ai fait plus » et « Repos choisi »', () => {
  const base = {
    sessionId,
    expectedUpdatedAt: '2026-10-05T14:00:00+02:00',
    clientRequestId: '33333333-3333-4333-8333-333333333334',
  };
  const ok = (extra: object) => recordSessionResultSchema.safeParse({ ...base, ...extra }).success;

  it('demande une mesure réelle pour « J’ai fait plus »', () => {
    expect(ok({ resultStatus: 'completed_plus' })).toBe(false);
    expect(ok({ resultStatus: 'completed_plus', actualDistanceMeters: 8000 })).toBe(true);
    expect(
      ok({ resultStatus: 'completed_plus', actualDurationMinutes: 50, primaryReasonId: 1 }),
    ).toBe(false);
  });

  it('accepte une condition du jour pour un repos, jamais une raison ni un ressenti', () => {
    expect(ok({ resultStatus: 'rest_decision' })).toBe(true);
    expect(ok({ resultStatus: 'rest_decision', primaryReasonId: 1 })).toBe(false);
    expect(ok({ resultStatus: 'rest_decision', dayConditions: ['fatigue'] })).toBe(true);
    expect(ok({ resultStatus: 'rest_decision', feelingScore: 1 })).toBe(false);
  });
});

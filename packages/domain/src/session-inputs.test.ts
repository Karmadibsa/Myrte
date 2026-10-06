import { describe, expect, it } from 'vitest';
import { createPlannedSessionSchema, recordSessionResultSchema } from './session-inputs';

const sessionId = '11111111-1111-4111-8111-111111111111';
const activityId = '22222222-2222-4222-8222-222222222222';

it('requires date and time for datetime planning', () => {
  expect(
    createPlannedSessionSchema.safeParse({ activityTypeId: activityId, planningPrecision: 'datetime', plannedDate: '2026-10-06' }).success,
  ).toBe(false);
});

describe('session result rules', () => {
  it('rejects feeling on cancelled sessions', () => {
    const result = recordSessionResultSchema.safeParse({
      sessionId,
      expectedUpdatedAt: '2026-10-05T12:00:00.000Z',
      resultStatus: 'cancelled',
      feelingScore: 1,
    });
    expect(result.success).toBe(false);
  });

  it('requires an explicit adaptation dimension for completed_adapted', () => {
    const result = recordSessionResultSchema.safeParse({
      sessionId,
      expectedUpdatedAt: '2026-10-05T12:00:00.000Z',
      resultStatus: 'completed_adapted',
      adaptation: {},
    });
    expect(result.success).toBe(false);
  });
});

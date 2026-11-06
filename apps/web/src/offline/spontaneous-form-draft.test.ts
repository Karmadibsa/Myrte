import { describe, expect, it } from 'vitest';
import {
  readSpontaneousFormDraft,
  spontaneousFormDraftId,
  spontaneousFormDraftSchema,
  spontaneousDraftToCreateInput,
} from './spontaneous-form-draft';

const valid = {
  clientRequestId: '11111111-1111-4111-8111-111111111111',
  activityTypeId: '22222222-2222-4222-8222-222222222222',
  startedAt: '2026-10-15T18:30',
  duration: '45',
  distance: '12000',
  feeling: '-2',
};

describe('unfinished spontaneous activity draft', () => {
  it('isolates the draft from other authenticated users', () => {
    expect(spontaneousFormDraftId('user-a')).not.toBe(spontaneousFormDraftId('user-b'));
    expect(spontaneousFormDraftId('user-a')).toBe('spontaneous-form:user-a');
    expect(() => spontaneousFormDraftId('')).toThrow();
  });

  it('restores all values and the original idempotency key', () => {
    expect(readSpontaneousFormDraft(valid)).toEqual(valid);
  });

  it('preserves a potentially sent creation without leaking its marker into the RPC', () => {
    const guarded = { ...valid, potentiallySent: true };
    expect(readSpontaneousFormDraft(guarded)).toEqual(guarded);
    const input = spontaneousDraftToCreateInput(guarded);
    expect(input.clientRequestId).toBe(valid.clientRequestId);
    expect(input.actualStartedAt).toBe(new Date(valid.startedAt).toISOString());
    expect(input.actualDurationMinutes).toBe(45);
    expect(input.actualDistanceMeters).toBe(12000);
    expect(input.feelingScore).toBe(-2);
    expect(input).not.toHaveProperty('potentiallySent');
    expect(readSpontaneousFormDraft({ ...valid, potentiallySent: 'true' })).toBeNull();
  });

  it('allows partial inputs while the user is still typing', () => {
    expect(
      spontaneousFormDraftSchema.safeParse({
        ...valid,
        activityTypeId: '',
        duration: '',
        distance: '',
        feeling: '',
      }).success,
    ).toBe(true);
  });

  it('refuses malformed or excessively large local records', () => {
    for (const bad of [
      null,
      undefined,
      {},
      { ...valid, clientRequestId: 'not-uuid' },
      { ...valid, activityTypeId: 'not-uuid' },
      { ...valid, startedAt: 'x'.repeat(1000) },
      { ...valid, distance: '9'.repeat(300) },
      { ...valid, feeling: 'SYNTHETIC-SECRET' },
    ])
      expect(readSpontaneousFormDraft(bad)).toBeNull();
  });
});

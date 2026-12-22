import { describe, expect, it } from 'vitest';
import {
  initialSessionResultFormDraft,
  readSessionResultFormDraft,
  sessionResultFormDraftId,
  toSessionResultInput,
} from './session-result-form-draft';

const sessionId = '11111111-1111-4111-8111-111111111111';
const updatedAt = '2026-10-15T10:00:00.000+00:00';
const reasonId = 17;
const activityId = '22222222-2222-4222-8222-222222222222';

describe('per-session result draft', () => {
  it('keeps drafts separated by both user and session', () => {
    expect(sessionResultFormDraftId('user-a', sessionId)).toBe(
      'session-result-form:user-a:' + sessionId,
    );
    expect(sessionResultFormDraftId('user-a', sessionId)).not.toBe(
      sessionResultFormDraftId('user-b', sessionId),
    );
    expect(() => sessionResultFormDraftId('user-a', 'invalid')).toThrow();
  });

  it('preserves a complete adaptation with reasons and original concurrency token', () => {
    const original = initialSessionResultFormDraft(sessionId, updatedAt);
    const draft = {
      ...original,
      status: 'completed_adapted' as const,
      actualDuration: '31',
      actualDistance: '4900',
      feeling: '3',
      changedDuration: true,
      changedActivity: true,
      actualActivityTypeId: activityId,
      primaryReason: String(reasonId),
      secondaryReasons: [9, 11],
      reasonFreeText: 'J’ai raccourci la sortie',
      adaptationOtherText: '',
    };
    const restored = readSessionResultFormDraft(draft);
    expect(restored).toEqual(draft);
    const input = toSessionResultInput(restored!);
    expect(input).toMatchObject({
      sessionId,
      expectedUpdatedAt: updatedAt,
      clientRequestId: original.clientRequestId,
      resultStatus: 'completed_adapted',
      actualDurationMinutes: 31,
      actualDistanceMeters: 4900,
      feelingScore: 3,
      actualActivityTypeId: activityId,
      primaryReasonId: reasonId,
      secondaryReasonIds: [9, 11],
      adaptation: { changedDuration: true, changedActivity: true },
    });
  });

  it('omits invisible adaptation/reason fields after choosing as planned', () => {
    const original = initialSessionResultFormDraft(sessionId, updatedAt);
    const payload = toSessionResultInput({
      ...original,
      status: 'completed_as_planned',
      changedOther: true,
      primaryReason: '12',
      secondaryReasons: [5],
      reasonFreeText: 'Should not be sent',
      adaptationOtherText: 'Should not be sent',
    });
    expect(payload.primaryReasonId).toBeUndefined();
    expect(payload.secondaryReasonIds).toEqual([]);
    expect(payload.reasonFreeText).toBeUndefined();
    expect(payload.adaptation).toBeUndefined();
  });

  it('does not send duration or feeling for a cancelled session', () => {
    const input = toSessionResultInput({
      ...initialSessionResultFormDraft(sessionId, updatedAt),
      status: 'cancelled',
      actualDuration: '45',
      actualDistance: '6000',
      feeling: '-2',
    });
    expect(input.actualDurationMinutes).toBeUndefined();
    expect(input.actualDistanceMeters).toBeUndefined();
    expect(input.feelingScore).toBeUndefined();
  });

  it('refuses malformed, excessive or cross-session draft values', () => {
    const draft = initialSessionResultFormDraft(sessionId, updatedAt);
    for (const invalid of [
      null,
      {},
      { ...draft, sessionId: 'x' },
      { ...draft, clientRequestId: 'x' },
      { ...draft, expectedUpdatedAt: 'invalid' },
      { ...draft, status: 'completed_spontaneous' },
      { ...draft, actualDistance: '2'.repeat(100) },
      { ...draft, secondaryReasons: [1, 2, 3] },
      { ...draft, adaptationOtherText: 'a'.repeat(281) },
    ])
      expect(readSessionResultFormDraft(invalid)).toBeNull();
  });

  it('restores an uncertain pre-dispatch marker and preserves its idempotency key', () => {
    const started = initialSessionResultFormDraft(sessionId, updatedAt);
    const inFlight = { ...started, status: 'cancelled' as const, potentiallySent: true };
    const restored = readSessionResultFormDraft(inFlight);
    expect(restored).toEqual(inFlight);
    expect(restored?.potentiallySent).toBe(true);
    const original = toSessionResultInput(restored!);
    expect(original.clientRequestId).toBe(started.clientRequestId);
    expect(original.sessionId).toBe(sessionId);
    expect(original.expectedUpdatedAt).toBe(updatedAt);
    expect(original.resultStatus).toBe('cancelled');
  });

  it('accepts older unmarked drafts without inventing an uncertain write', () => {
    const oldDraft = initialSessionResultFormDraft(sessionId, updatedAt);
    const { potentiallySent: _discard, ...legacy } = oldDraft;
    const restored = readSessionResultFormDraft(legacy);
    expect(restored?.potentiallySent).toBeUndefined();
    expect(restored?.clientRequestId).toBe(legacy.clientRequestId);
  });

  it('rejects malformed potentially-sent flags instead of guessing server state', () => {
    const draft = initialSessionResultFormDraft(sessionId, updatedAt);
    for (const value of [null, 'yes', 1, {}]) {
      expect(readSessionResultFormDraft({ ...draft, potentiallySent: value })).toBeNull();
    }
  });

  it('routes a moved session through rescheduling rather than result RPC', () => {
    expect(() =>
      toSessionResultInput({
        ...initialSessionResultFormDraft(sessionId, updatedAt),
        status: 'moved',
      }),
    ).toThrow('moved_session_uses_reschedule_route');
  });

  it('« Repos choisi » n’envoie que la réponse et les conditions du jour, même après une autre saisie', () => {
    const input = toSessionResultInput({
      ...initialSessionResultFormDraft(sessionId, updatedAt),
      status: 'rest_decision',
      actualDuration: '31',
      feeling: '3',
      primaryReason: String(reasonId),
      secondaryReasons: [9],
      reasonFreeText: 'mollet',
      dayConditions: ['fatigue'],
    });
    expect(JSON.parse(JSON.stringify(input))).toEqual({
      sessionId,
      expectedUpdatedAt: updatedAt,
      clientRequestId: input.clientRequestId,
      resultStatus: 'rest_decision',
      secondaryReasonIds: [],
      dayConditions: ['fatigue'],
    });
  });

  it('« J’ai fait plus » garde les mesures, jamais une raison', () => {
    const input = toSessionResultInput({
      ...initialSessionResultFormDraft(sessionId, updatedAt),
      status: 'completed_plus',
      actualDistance: '8000',
      primaryReason: String(reasonId),
    });
    expect(input).toMatchObject({ resultStatus: 'completed_plus', actualDistanceMeters: 8000 });
    expect(input.primaryReasonId).toBeUndefined();
  });
});

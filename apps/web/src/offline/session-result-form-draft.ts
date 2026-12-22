import { z } from 'zod';
import { dayConditionsSchema, isDoneResult, type RecordSessionResultInput } from '@myrte/domain';

const uuid = z.string().uuid();
const digits = z.string().regex(/^\d{0,8}$/);
const feeling = z.string().regex(/^-?\d{0,2}$/);
const optionalPositiveId = z.union([z.literal(''), z.string().regex(/^[1-9]\d{0,8}$/)]);

export const sessionResultFormDraftSchema = z.object({
  sessionId: uuid,
  expectedUpdatedAt: z.string().datetime({ offset: true }),
  clientRequestId: uuid,
  status: z.enum([
    'completed_as_planned',
    'completed_plus',
    'completed_adapted',
    'moved',
    'rest_decision',
    'cancelled',
  ]),
  actualDuration: digits,
  actualDistance: digits,
  feeling,
  changedDuration: z.boolean(),
  changedDistance: z.boolean(),
  changedActivity: z.boolean(),
  changedTiming: z.boolean(),
  changedPerceivedIntensity: z.boolean(),
  changedOther: z.boolean(),
  actualActivityTypeId: z.union([z.literal(''), uuid]),
  adaptationOtherText: z.string().max(280),
  primaryReason: optionalPositiveId,
  secondaryReasons: z.array(z.number().int().positive()).max(2),
  reasonFreeText: z.string().max(280),
  // Conditions du jour (liste fermée, migration 0121). Défaut pour les brouillons déjà stockés.
  dayConditions: dayConditionsSchema.default([]),
  // Durable write-ahead guard: preserve the original idempotency key on
  // reload if an RPC may already have been dispatched.
  potentiallySent: z.boolean().optional(),
});
export type SessionResultFormDraft = z.infer<typeof sessionResultFormDraftSchema>;

export function sessionResultFormDraftId(userId: string, sessionId: string) {
  if (!userId || !uuid.safeParse(sessionId).success)
    throw new Error('result_draft_invalid_identity');
  return 'session-result-form:' + userId + ':' + sessionId;
}

export function initialSessionResultFormDraft(
  sessionId: string,
  expectedUpdatedAt: string,
): SessionResultFormDraft {
  return {
    sessionId,
    expectedUpdatedAt,
    clientRequestId: crypto.randomUUID(),
    status: 'completed_as_planned',
    actualDuration: '',
    actualDistance: '',
    feeling: '',
    changedDuration: false,
    changedDistance: false,
    changedActivity: false,
    changedTiming: false,
    changedPerceivedIntensity: false,
    changedOther: false,
    actualActivityTypeId: '',
    adaptationOtherText: '',
    primaryReason: '',
    secondaryReasons: [],
    reasonFreeText: '',
    dayConditions: [],
    potentiallySent: false,
  };
}

export function readSessionResultFormDraft(value: unknown): SessionResultFormDraft | null {
  const result = sessionResultFormDraftSchema.safeParse(value);
  return result.success ? result.data : null;
}

/** Pure conversion: unused invisible fields never leak into the server payload. */
export function toSessionResultInput(draft: SessionResultFormDraft): RecordSessionResultInput {
  if (draft.status === 'moved') throw new Error('moved_session_uses_reschedule_route');
  const done = isDoneResult(draft.status);
  const withReasons = draft.status === 'completed_adapted' || draft.status === 'cancelled';
  return {
    sessionId: draft.sessionId,
    expectedUpdatedAt: draft.expectedUpdatedAt,
    clientRequestId: draft.clientRequestId,
    resultStatus: draft.status,
    actualStartedAt: undefined,
    actualDurationMinutes:
      !done || !draft.actualDuration ? undefined : Number(draft.actualDuration),
    actualDistanceMeters: !done || !draft.actualDistance ? undefined : Number(draft.actualDistance),
    feelingScore: !done || draft.feeling === '' ? undefined : Number(draft.feeling),
    actualActivityTypeId:
      draft.status === 'completed_adapted' && draft.changedActivity
        ? draft.actualActivityTypeId || undefined
        : undefined,
    primaryReasonId: !withReasons || !draft.primaryReason ? undefined : Number(draft.primaryReason),
    secondaryReasonIds: withReasons ? draft.secondaryReasons : [],
    reasonFreeText: withReasons ? draft.reasonFreeText || undefined : undefined,
    dayConditions: draft.status === 'rest_decision' ? [] : draft.dayConditions,
    adaptation:
      draft.status === 'completed_adapted'
        ? {
            changedDuration: draft.changedDuration,
            changedDistance: draft.changedDistance,
            changedActivity: draft.changedActivity,
            changedTiming: draft.changedTiming,
            changedPerceivedIntensity: draft.changedPerceivedIntensity,
            changedOther: draft.changedOther,
            otherText: draft.adaptationOtherText || undefined,
          }
        : undefined,
  };
}

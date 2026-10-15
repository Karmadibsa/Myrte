import { z } from 'zod';
import type { UpdatePlannedSessionInput } from '@myrte/domain';

const date = z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]);
const time = z.union([z.literal(''), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)]);
const count = z.string().regex(/^\d{0,8}$/);
const reasonId = z.number().int().positive();

export const sessionEditDraftSchema = z.object({
  sessionId: z.string().uuid(),
  expectedUpdatedAt: z.string().datetime({ offset: true }),
  activityTypeId: z.string().uuid(),
  planningPrecision: z.enum(['datetime', 'date', 'week']),
  plannedDate: date,
  plannedTime: time,
  plannedWeekStart: date,
  duration: count,
  distance: count,
  intentionNote: z.string().max(500),
  primaryReasonId: z.union([z.literal(''), reasonId]),
  secondaryReasonIds: z.array(reasonId).max(2),
  reasonFreeText: z.string().max(280),
});
export type SessionEditDraft = z.infer<typeof sessionEditDraftSchema>;

export function sessionEditDraftId(userId: string, sessionId: string) {
  if (!userId || !z.string().uuid().safeParse(sessionId).success) {
    throw new Error('session_edit_draft_invalid_identity');
  }
  return 'session-edit-form:' + userId + ':' + sessionId;
}

export function readSessionEditDraft(raw: unknown): SessionEditDraft | null {
  const parsed = sessionEditDraftSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function toUpdateSessionInput(draft: SessionEditDraft, planningChanged: boolean): UpdatePlannedSessionInput {
  return {
    sessionId: draft.sessionId,
    expectedUpdatedAt: draft.expectedUpdatedAt,
    activityTypeId: draft.activityTypeId,
    planningPrecision: draft.planningPrecision,
    plannedDate: draft.planningPrecision === 'week' ? undefined : draft.plannedDate,
    plannedTime: draft.planningPrecision === 'datetime' ? draft.plannedTime : undefined,
    plannedWeekStart: draft.planningPrecision === 'week' ? draft.plannedWeekStart : undefined,
    plannedDurationMinutes: draft.duration === '' ? undefined : Number(draft.duration),
    plannedDistanceMeters: draft.distance === '' ? undefined : Number(draft.distance),
    intentionNote: draft.intentionNote || undefined,
    primaryReasonId: planningChanged && draft.primaryReasonId !== '' ? draft.primaryReasonId : undefined,
    secondaryReasonIds: planningChanged ? draft.secondaryReasonIds : [],
    reasonFreeText: planningChanged ? draft.reasonFreeText || undefined : undefined,
  } as UpdatePlannedSessionInput;
}

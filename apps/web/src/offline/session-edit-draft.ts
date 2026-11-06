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
  // Written BEFORE a potentially mutating RPC. A closed/reloaded tab must
  // not silently treat a request that might have reached Supabase as unsent.
  uncertainOperation: z.enum(['update', 'delete']).optional(),
});
export type SessionEditDraft = z.infer<typeof sessionEditDraftSchema>;

export function sessionEditDraftId(userId: string, sessionId: string) {
  if (!userId || !z.string().uuid().safeParse(sessionId).success) {
    throw new Error('session_edit_draft_invalid_identity');
  }
  return 'session-edit-form:' + userId + ':' + sessionId;
}

export function isSessionEditOutcomeUnconfirmed(draft: SessionEditDraft | null): boolean {
  return draft?.uncertainOperation === 'update' || draft?.uncertainOperation === 'delete';
}

export function readSessionEditDraft(raw: unknown): SessionEditDraft | null {
  const parsed = sessionEditDraftSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function toUpdateSessionInput(
  draft: SessionEditDraft,
  planningChanged: boolean,
): UpdatePlannedSessionInput {
  const common = {
    sessionId: draft.sessionId,
    expectedUpdatedAt: draft.expectedUpdatedAt,
    activityTypeId: draft.activityTypeId,
    plannedDurationMinutes: draft.duration === '' ? undefined : Number(draft.duration),
    plannedDistanceMeters: draft.distance === '' ? undefined : Number(draft.distance),
    intentionNote: draft.intentionNote || undefined,
    primaryReasonId:
      planningChanged && draft.primaryReasonId !== '' ? draft.primaryReasonId : undefined,
    secondaryReasonIds: planningChanged ? draft.secondaryReasonIds : [],
    reasonFreeText: planningChanged ? draft.reasonFreeText || undefined : undefined,
  };

  switch (draft.planningPrecision) {
    case 'week':
      return { ...common, planningPrecision: 'week', plannedWeekStart: draft.plannedWeekStart };
    case 'datetime':
      return {
        ...common,
        planningPrecision: 'datetime',
        plannedDate: draft.plannedDate,
        plannedTime: draft.plannedTime,
      };
    case 'date':
      return { ...common, planningPrecision: 'date', plannedDate: draft.plannedDate };
  }
}

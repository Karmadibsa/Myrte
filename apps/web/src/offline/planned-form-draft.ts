import { z } from 'zod';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.union([z.literal(''), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)]);
const positiveInput = z.string().regex(/^\d{0,8}$/);

export const plannedFormDraftSchema = z.object({
  clientRequestId: z.string().uuid(),
  activityTypeId: z.union([z.literal(''), z.string().uuid()]),
  weekStart: date,
  precision: z.enum(['datetime', 'date', 'week']),
  plannedDate: z.union([z.literal(''), date]),
  plannedTime: time,
  duration: positiveInput,
  distance: positiveInput,
  intentionNote: z.string().max(500),
});

export type PlannedFormDraft = z.infer<typeof plannedFormDraftSchema>;

export function plannedFormDraftId(userId: string): string {
  if (!userId) throw new Error('planned_draft_requires_user');
  return 'planned-form:' + userId;
}

export function readPlannedFormDraft(payload: unknown): PlannedFormDraft | null {
  const parsed = plannedFormDraftSchema.safeParse(payload);
  return parsed.success ? parsed.data : null;
}

export function defaultPlannedFormDraft(
  weekStart: string,
  precision: PlannedFormDraft['precision'] = 'datetime',
): PlannedFormDraft {
  return {
    clientRequestId: crypto.randomUUID(),
    activityTypeId: '',
    weekStart,
    precision,
    plannedDate: weekStart,
    plannedTime: '',
    duration: '',
    distance: '',
    intentionNote: '',
  };
}

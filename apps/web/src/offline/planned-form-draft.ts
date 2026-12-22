import { z } from 'zod';
import { dayMomentSchema, type CreatePlannedSessionInput } from '@myrte/domain';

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
  // Absents des brouillons enregistrés avant l'ajout du Plan B préparé.
  plannedMoment: z.union([z.literal(''), dayMomentSchema]).optional(),
  planB: z.string().max(200).optional(),
  // Persisted before a potentially successful network RPC, to prevent a
  // reload from silently repeating the same uncertain creation.
  potentiallySent: z.boolean().optional(),
});

export type PlannedFormDraft = z.infer<typeof plannedFormDraftSchema>;

export function plannedDraftToCreateInput(draft: PlannedFormDraft): CreatePlannedSessionInput {
  const common = {
    activityTypeId: draft.activityTypeId,
    clientRequestId: draft.clientRequestId,
    plannedDurationMinutes: draft.duration === '' ? undefined : Number(draft.duration),
    plannedDistanceMeters: draft.distance === '' ? undefined : Number(draft.distance),
    intentionNote: draft.intentionNote || undefined,
    ...(draft.planB?.trim() ? { planBDescription: draft.planB.trim() } : {}),
  };
  switch (draft.precision) {
    case 'week':
      return { ...common, planningPrecision: 'week', plannedWeekStart: draft.weekStart };
    case 'date':
      return {
        ...common,
        ...(draft.plannedMoment ? { plannedMoment: draft.plannedMoment } : {}),
        planningPrecision: 'date',
        plannedDate: draft.plannedDate,
      };
    case 'datetime':
      return {
        ...common,
        planningPrecision: 'datetime',
        plannedDate: draft.plannedDate,
        plannedTime: draft.plannedTime,
      };
  }
}

export function plannedFormDraftId(userId: string): string {
  if (!userId) throw new Error('planned_draft_requires_user');
  return 'planned-form:' + userId;
}

export function readPlannedFormDraft(payload: unknown): PlannedFormDraft | null {
  const parsed = plannedFormDraftSchema.safeParse(payload);
  return parsed.success ? parsed.data : null;
}

const isoLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Aujourd'hui si la semaine affichée est la semaine en cours, sinon son lundi. */
export function suggestedPlannedDate(weekStart: string, now: Date = new Date()): string {
  const start = new Date(`${weekStart}T12:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const today = isoLocal(now);
  return today >= weekStart && today <= isoLocal(end) ? today : weekStart;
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
    plannedDate: suggestedPlannedDate(weekStart),
    plannedTime: '',
    duration: '',
    distance: '',
    intentionNote: '',
  };
}

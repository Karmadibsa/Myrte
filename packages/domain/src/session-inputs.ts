import { z } from 'zod';
import { feelingScaleSchema, sessionResultSchema } from './session';

const positiveInt = z.number().int().positive();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const localTime = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/);
const uuid = z.string().uuid();

const commonPlan = {
  activityTypeId: uuid,
  plannedDurationMinutes: positiveInt.nullable().optional(),
  plannedDistanceMeters: positiveInt.nullable().optional(),
  intentionNote: z.string().max(500).nullable().optional(),
};

export const createPlannedSessionSchema = z.discriminatedUnion('planningPrecision', [
  z.object({
    ...commonPlan,
    clientRequestId: uuid.optional(),
    planningPrecision: z.literal('datetime'),
    plannedDate: isoDate,
    plannedTime: localTime,
    plannedWeekStart: z.null().optional(),
  }),
  z.object({
    ...commonPlan,
    clientRequestId: uuid.optional(),
    planningPrecision: z.literal('date'),
    plannedDate: isoDate,
    plannedTime: z.null().optional(),
    plannedWeekStart: z.null().optional(),
  }),
  z.object({
    ...commonPlan,
    clientRequestId: uuid.optional(),
    planningPrecision: z.literal('week'),
    plannedDate: z.null().optional(),
    plannedTime: z.null().optional(),
    plannedWeekStart: isoDate,
  }),
]);

export const rescheduleSessionSchema = z.discriminatedUnion('planningPrecision', [
  z.object({
    sessionId: uuid,
    expectedUpdatedAt: z.string().datetime(),
    planningPrecision: z.literal('datetime'),
    plannedDate: isoDate,
    plannedTime: localTime,
    plannedWeekStart: z.null().optional(),
  }),
  z.object({
    sessionId: uuid,
    expectedUpdatedAt: z.string().datetime(),
    planningPrecision: z.literal('date'),
    plannedDate: isoDate,
    plannedTime: z.null().optional(),
    plannedWeekStart: z.null().optional(),
  }),
  z.object({
    sessionId: uuid,
    expectedUpdatedAt: z.string().datetime(),
    planningPrecision: z.literal('week'),
    plannedDate: z.null().optional(),
    plannedTime: z.null().optional(),
    plannedWeekStart: isoDate,
  }),
]);


export const updatePlannedSessionSchema = z.discriminatedUnion('planningPrecision', [
  z.object({
    ...commonPlan,
    sessionId: uuid,
    expectedUpdatedAt: z.string().datetime(),
    planningPrecision: z.literal('datetime'),
    plannedDate: isoDate,
    plannedTime: localTime,
    plannedWeekStart: z.null().optional(),
    primaryReasonId: z.number().int().positive().nullable().optional(),
    secondaryReasonIds: z.array(z.number().int().positive()).max(2).default([]),
    reasonFreeText: z.string().max(280).nullable().optional(),
  }),
  z.object({
    ...commonPlan,
    sessionId: uuid,
    expectedUpdatedAt: z.string().datetime(),
    planningPrecision: z.literal('date'),
    plannedDate: isoDate,
    plannedTime: z.null().optional(),
    plannedWeekStart: z.null().optional(),
    primaryReasonId: z.number().int().positive().nullable().optional(),
    secondaryReasonIds: z.array(z.number().int().positive()).max(2).default([]),
    reasonFreeText: z.string().max(280).nullable().optional(),
  }),
  z.object({
    ...commonPlan,
    sessionId: uuid,
    expectedUpdatedAt: z.string().datetime(),
    planningPrecision: z.literal('week'),
    plannedDate: z.null().optional(),
    plannedTime: z.null().optional(),
    plannedWeekStart: isoDate,
    primaryReasonId: z.number().int().positive().nullable().optional(),
    secondaryReasonIds: z.array(z.number().int().positive()).max(2).default([]),
    reasonFreeText: z.string().max(280).nullable().optional(),
  }),
]).superRefine((value, ctx) => {
  if (value.primaryReasonId != null && value.secondaryReasonIds.includes(value.primaryReasonId)) {
    ctx.addIssue({ code: 'custom', message: 'A reason cannot be both primary and secondary', path: ['secondaryReasonIds'] });
  }
  if (new Set(value.secondaryReasonIds).size !== value.secondaryReasonIds.length) {
    ctx.addIssue({ code: 'custom', message: 'Secondary reasons must be unique', path: ['secondaryReasonIds'] });
  }
});

export const deletePlannedSessionSchema = z.object({
  sessionId: uuid,
  expectedUpdatedAt: z.string().datetime(),
});

export const createSpontaneousSessionSchema = z.object({
  activityTypeId: uuid,
  actualStartedAt: z.string().datetime().optional(),
  actualDurationMinutes: positiveInt.nullable().optional(),
  actualDistanceMeters: positiveInt.nullable().optional(),
});

export const adaptationSchema = z.object({
  changedDuration: z.boolean().default(false),
  changedDistance: z.boolean().default(false),
  changedActivity: z.boolean().default(false),
  changedTiming: z.boolean().default(false),
  changedPerceivedIntensity: z.boolean().default(false),
  changedOther: z.boolean().default(false),
  otherText: z.string().max(280).nullable().optional(),
});

export const recordSessionResultSchema = z
  .object({
    sessionId: uuid,
    expectedUpdatedAt: z.string().datetime(),
    resultStatus: sessionResultSchema.exclude(['completed_spontaneous']),
    actualStartedAt: z.string().datetime().nullable().optional(),
    actualDurationMinutes: positiveInt.nullable().optional(),
    actualDistanceMeters: positiveInt.nullable().optional(),
    actualActivityTypeId: uuid.nullable().optional(),
    feelingScore: feelingScaleSchema.nullable().optional(),
    primaryReasonId: z.number().int().positive().nullable().optional(),
    secondaryReasonIds: z.array(z.number().int().positive()).max(2).default([]),
    reasonFreeText: z.string().max(280).nullable().optional(),
    adaptation: adaptationSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.resultStatus === 'cancelled' && value.feelingScore != null) {
      ctx.addIssue({ code: 'custom', message: 'No feeling score for a cancelled session', path: ['feelingScore'] });
    }
    if (value.resultStatus === 'completed_adapted') {
      const a = value.adaptation;
      if (!a || ![a.changedDuration, a.changedDistance, a.changedActivity, a.changedTiming, a.changedPerceivedIntensity, a.changedOther].some(Boolean)) {
        ctx.addIssue({ code: 'custom', message: 'At least one adaptation is required', path: ['adaptation'] });
      }
    }
  });

export type CreatePlannedSessionInput = z.infer<typeof createPlannedSessionSchema>;
export type RescheduleSessionInput = z.infer<typeof rescheduleSessionSchema>;
export type UpdatePlannedSessionInput = z.infer<typeof updatePlannedSessionSchema>;
export type DeletePlannedSessionInput = z.infer<typeof deletePlannedSessionSchema>;
export type CreateSpontaneousSessionInput = z.infer<typeof createSpontaneousSessionSchema>;
export type RecordSessionResultInput = z.infer<typeof recordSessionResultSchema>;

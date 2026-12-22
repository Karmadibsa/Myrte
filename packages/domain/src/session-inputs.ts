import { z } from 'zod';
import { dayConditionsSchema } from './day-conditions';
import { dayMomentSchema } from './day-moments';
import { feelingScaleSchema, isDoneResult, sessionResultSchema } from './session';

const durationMinutes = z.number().int().min(1).max(10080);
const distanceMeters = z.number().int().min(1).max(10000000);
const isoDate = z.string().date();
const localTime = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/);
const uuid = z.string().uuid();

const commonPlan = {
  activityTypeId: uuid,
  plannedDurationMinutes: durationMinutes.nullable().optional(),
  plannedDistanceMeters: distanceMeters.nullable().optional(),
  intentionNote: z.string().max(500).nullable().optional(),
  /** Repère de la journée, seulement pour une séance datée sans heure. */
  plannedMoment: dayMomentSchema.nullable().optional(),
  planBDescription: z.string().max(200).nullable().optional(),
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
    expectedUpdatedAt: z.string().datetime({ offset: true }),
    planningPrecision: z.literal('datetime'),
    plannedDate: isoDate,
    plannedTime: localTime,
    plannedWeekStart: z.null().optional(),
  }),
  z.object({
    sessionId: uuid,
    expectedUpdatedAt: z.string().datetime({ offset: true }),
    planningPrecision: z.literal('date'),
    plannedDate: isoDate,
    plannedTime: z.null().optional(),
    plannedWeekStart: z.null().optional(),
  }),
  z.object({
    sessionId: uuid,
    expectedUpdatedAt: z.string().datetime({ offset: true }),
    planningPrecision: z.literal('week'),
    plannedDate: z.null().optional(),
    plannedTime: z.null().optional(),
    plannedWeekStart: isoDate,
  }),
]);

export const updatePlannedSessionSchema = z
  .discriminatedUnion('planningPrecision', [
    z.object({
      ...commonPlan,
      sessionId: uuid,
      expectedUpdatedAt: z.string().datetime({ offset: true }),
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
      expectedUpdatedAt: z.string().datetime({ offset: true }),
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
      expectedUpdatedAt: z.string().datetime({ offset: true }),
      planningPrecision: z.literal('week'),
      plannedDate: z.null().optional(),
      plannedTime: z.null().optional(),
      plannedWeekStart: isoDate,
      primaryReasonId: z.number().int().positive().nullable().optional(),
      secondaryReasonIds: z.array(z.number().int().positive()).max(2).default([]),
      reasonFreeText: z.string().max(280).nullable().optional(),
    }),
  ])
  .superRefine((value, ctx) => {
    if (value.primaryReasonId != null && value.secondaryReasonIds.includes(value.primaryReasonId)) {
      ctx.addIssue({
        code: 'custom',
        message: 'A reason cannot be both primary and secondary',
        path: ['secondaryReasonIds'],
      });
    }
    if (new Set(value.secondaryReasonIds).size !== value.secondaryReasonIds.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'Secondary reasons must be unique',
        path: ['secondaryReasonIds'],
      });
    }
  });

export const deletePlannedSessionSchema = z.object({
  sessionId: uuid,
  expectedUpdatedAt: z.string().datetime({ offset: true }),
});

export const createSpontaneousSessionSchema = z.object({
  activityTypeId: uuid,
  actualStartedAt: z.string().datetime({ offset: true }),
  clientRequestId: uuid,
  actualDurationMinutes: durationMinutes.nullable().optional(),
  actualDistanceMeters: distanceMeters.nullable().optional(),
  feelingScore: feelingScaleSchema.nullable().optional(),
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
    expectedUpdatedAt: z.string().datetime({ offset: true }),
    clientRequestId: uuid,
    resultStatus: sessionResultSchema.exclude(['completed_spontaneous']),
    actualStartedAt: z.string().datetime({ offset: true }).nullable().optional(),
    actualDurationMinutes: durationMinutes.nullable().optional(),
    actualDistanceMeters: distanceMeters.nullable().optional(),
    actualActivityTypeId: uuid.nullable().optional(),
    feelingScore: feelingScaleSchema.nullable().optional(),
    primaryReasonId: z.number().int().positive().nullable().optional(),
    secondaryReasonIds: z.array(z.number().int().positive()).max(2).default([]),
    reasonFreeText: z.string().max(280).nullable().optional(),
    dayConditions: dayConditionsSchema.default([]),
    adaptation: adaptationSchema.optional(),
  })
  .superRefine((value, ctx) => {
    const reasonText = value.reasonFreeText?.trim() ?? '';
    const hasReasons =
      value.primaryReasonId != null || value.secondaryReasonIds.length > 0 || reasonText.length > 0;

    if (new Set(value.secondaryReasonIds).size !== value.secondaryReasonIds.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'Secondary reasons must be unique',
        path: ['secondaryReasonIds'],
      });
    }

    if (value.primaryReasonId != null && value.secondaryReasonIds.includes(value.primaryReasonId)) {
      ctx.addIssue({
        code: 'custom',
        message: 'A reason cannot be both primary and secondary',
        path: ['secondaryReasonIds'],
      });
    }

    if (reasonText && value.primaryReasonId == null) {
      ctx.addIssue({
        code: 'custom',
        message: 'Reason free text requires a primary reason',
        path: ['reasonFreeText'],
      });
    }

    if (
      (value.resultStatus === 'completed_as_planned' || value.resultStatus === 'completed_plus') &&
      hasReasons
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'Reasons are not allowed for an as-planned result',
        path: ['primaryReasonId'],
      });
    }

    // Repos choisi : ni raison ni texte libre, ils pourraient dire l'état de santé. Les conditions
    // du jour (liste fermée, facultative) restent possibles : H1 s'en sert (Livrable 2, Annexe E.2).
    if (value.resultStatus === 'rest_decision' && hasReasons) {
      ctx.addIssue({
        code: 'custom',
        message: 'No reason is collected for a chosen rest',
        path: ['primaryReasonId'],
      });
    }

    if (
      value.resultStatus === 'completed_plus' &&
      value.actualDurationMinutes == null &&
      value.actualDistanceMeters == null
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'Doing more requires an actual duration or distance',
        path: ['actualDurationMinutes'],
      });
    }

    if (!isDoneResult(value.resultStatus) && value.feelingScore != null) {
      ctx.addIssue({
        code: 'custom',
        message: 'No feeling score for a session that did not happen',
        path: ['feelingScore'],
      });
    }

    if (
      value.actualActivityTypeId != null &&
      value.resultStatus === 'completed_adapted' &&
      !value.adaptation?.changedActivity
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'An explicit actual activity requires the activity adaptation flag',
        path: ['actualActivityTypeId'],
      });
    }

    if (value.resultStatus === 'completed_adapted') {
      const a = value.adaptation;
      if (
        !a ||
        ![
          a.changedDuration,
          a.changedDistance,
          a.changedActivity,
          a.changedTiming,
          a.changedPerceivedIntensity,
          a.changedOther,
        ].some(Boolean)
      ) {
        ctx.addIssue({
          code: 'custom',
          message: 'At least one adaptation is required',
          path: ['adaptation'],
        });
      }

      if (a?.otherText?.trim() && !a.changedOther) {
        ctx.addIssue({
          code: 'custom',
          message: 'Adaptation free text requires the Other flag',
          path: ['adaptation', 'otherText'],
        });
      }
    } else if (value.adaptation != null) {
      ctx.addIssue({
        code: 'custom',
        message: 'Adaptation details are only allowed for completed_adapted',
        path: ['adaptation'],
      });
    }
  });

export type CreatePlannedSessionInput = z.infer<typeof createPlannedSessionSchema>;
export type RescheduleSessionInput = z.infer<typeof rescheduleSessionSchema>;
export type UpdatePlannedSessionInput = z.infer<typeof updatePlannedSessionSchema>;
export type DeletePlannedSessionInput = z.infer<typeof deletePlannedSessionSchema>;
export type CreateSpontaneousSessionInput = z.infer<typeof createSpontaneousSessionSchema>;
export type RecordSessionResultInput = z.infer<typeof recordSessionResultSchema>;

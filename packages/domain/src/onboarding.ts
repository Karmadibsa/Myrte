import { z } from 'zod';

export const currentSituationSchema = z.enum([
  'starting',
  'restarting',
  'irregular',
  'stable',
  'other',
]);

export const socialHandleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_-]{3,30}$/)
  .nullable()
  .optional();

export const onboardingSchema = z
  .object({
    displayName: z.string().trim().min(1).max(80),
    socialHandle: socialHandleSchema,
    currentSituation: currentSituationSchema,
    whyText: z.string().trim().max(2000).nullable().optional(),
    goalText: z.string().trim().max(2000).nullable().optional(),
    realisticMinSessionsPerWeek: z.number().int().min(0).max(21),
    normalSessionsPerWeek: z.number().int().min(0).max(21),
    activityTypeIds: z.array(z.string().uuid()).max(30).default([]),
    timezone: z.string().min(1).max(100).default('Europe/Paris'),
  })
  .refine((value) => value.realisticMinSessionsPerWeek <= value.normalSessionsPerWeek, {
    message: 'The realistic minimum cannot exceed the normal rhythm',
    path: ['realisticMinSessionsPerWeek'],
  });

export type OnboardingInput = z.infer<typeof onboardingSchema>;

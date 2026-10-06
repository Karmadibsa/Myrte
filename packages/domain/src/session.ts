import { z } from 'zod';

export const planningPrecisionSchema = z.enum(['datetime', 'date', 'week']);
export const sessionOriginSchema = z.enum(['planned', 'spontaneous']);
export const sessionResultSchema = z.enum([
  'completed_as_planned',
  'completed_adapted',
  'cancelled',
  'completed_spontaneous',
]);

export type PlanningPrecision = z.infer<typeof planningPrecisionSchema>;
export type SessionOrigin = z.infer<typeof sessionOriginSchema>;
export type SessionResult = z.infer<typeof sessionResultSchema>;

export const feelingScaleSchema = z.number().int().min(-5).max(5);

import { z } from 'zod';

export const planningPrecisionSchema = z.enum(['datetime', 'date', 'week']);
export const sessionOriginSchema = z.enum(['planned', 'spontaneous']);
export const sessionResultSchema = z.enum([
  'completed_as_planned',
  'completed_plus',
  'completed_adapted',
  'rest_decision',
  'cancelled',
  'completed_spontaneous',
]);

export type PlanningPrecision = z.infer<typeof planningPrecisionSchema>;
export type SessionOrigin = z.infer<typeof sessionOriginSchema>;
export type SessionResult = z.infer<typeof sessionResultSchema>;

/** Séance qui a eu lieu. « Repos choisi » n'est ni une séance faite, ni une annulation. */
export function isDoneResult(status: SessionResult): boolean {
  return status !== 'cancelled' && status !== 'rest_decision';
}

export const feelingScaleSchema = z.number().int().min(-5).max(5);

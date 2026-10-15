import { z } from 'zod';

export const weeklyReviewFormDraftSchema = z.object({
  weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  clientRequestId: z.string().uuid(),
  expectedUpdatedAt: z.string().datetime({ offset: true }).nullable(),
  reflection: z.string().max(2000),
  wantsChange: z.enum(['yes', 'no', 'unsure']),
});

export type WeeklyReviewFormDraft = z.infer<typeof weeklyReviewFormDraftSchema>;

export function weeklyReviewFormDraftId(userId: string, weekStart: string): string {
  if (!userId || !/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
    throw new Error('weekly_review_draft_invalid_key');
  }
  return 'weekly-review-form:' + userId + ':' + weekStart;
}

export function readWeeklyReviewFormDraft(value: unknown): WeeklyReviewFormDraft | null {
  const result = weeklyReviewFormDraftSchema.safeParse(value);
  return result.success ? result.data : null;
}

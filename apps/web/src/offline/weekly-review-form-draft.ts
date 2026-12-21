import { z } from 'zod';
import type { SubmitWeeklyReviewInput } from '@myrte/domain';

export const weeklyReviewFormDraftSchema = z.object({
  weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  clientRequestId: z.string().uuid(),
  expectedUpdatedAt: z.string().datetime({ offset: true }).nullable(),
  reflection: z.string().max(2000),
  // null : la question n'a pas encore de réponse (rien n'est coché d'avance).
  wantsChange: z.enum(['yes', 'no', 'unsure']).nullable(),
  // Write-ahead marker: the RPC may have reached the server even if a tab
  // closes before the response arrives.
  potentiallySent: z.boolean().optional(),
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

/** Un brouillon sans réponse ne peut pas devenir un envoi : null, à compléter par la personne. */
export function weeklyReviewDraftToInput(
  draft: WeeklyReviewFormDraft,
): SubmitWeeklyReviewInput | null {
  if (draft.wantsChange === null) return null;
  return {
    weekStart: draft.weekStart,
    helpedOrComplicatedText: draft.reflection,
    wantsChange: draft.wantsChange,
    expectedUpdatedAt: draft.expectedUpdatedAt,
    clientRequestId: draft.clientRequestId,
  };
}

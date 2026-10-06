import { z } from 'zod';

export const weeklyChangeAnswerSchema = z.enum(['yes', 'no', 'unsure']);

export const submitWeeklyReviewInputSchema = z.object({
  weekStart: z.string().date(),
  helpedOrComplicatedText: z.string().max(2000).optional().default(''),
  wantsChange: weeklyChangeAnswerSchema,
  expectedUpdatedAt: z.string().datetime({ offset: true }).nullable().optional().default(null),
  clientRequestId: z.string().uuid(),
});

export type SubmitWeeklyReviewInput = z.infer<typeof submitWeeklyReviewInputSchema>;

import { z } from 'zod';

export const trendStatusSchema = z.enum([
  'new',
  'viewed',
  'relevant',
  'not_relevant',
  'unsure',
  'adjusted',
  'archived',
]);

export const userSettableTrendStatusSchema = z.enum([
  'viewed',
  'relevant',
  'not_relevant',
  'unsure',
  'archived',
]);

export const setTrendStatusInputSchema = z.object({
  trendId: z.string().uuid(),
  status: userSettableTrendStatusSchema,
});

export type SetTrendStatusInput = z.infer<typeof setTrendStatusInputSchema>;

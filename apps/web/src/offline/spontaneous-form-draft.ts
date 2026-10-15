import { z } from 'zod';

export const spontaneousFormDraftSchema = z.object({
  clientRequestId: z.string().uuid(),
  activityTypeId: z.union([z.literal(''), z.string().uuid()]),
  startedAt: z.string().max(20),
  duration: z.string().regex(/^\d{0,5}$/),
  distance: z.string().regex(/^\d{0,8}$/),
  feeling: z.string().regex(/^-?\d{0,2}$/),
});

export type SpontaneousFormDraft = z.infer<typeof spontaneousFormDraftSchema>;

export function spontaneousFormDraftId(userId: string) {
  if (!userId) throw new Error('spontaneous_draft_requires_user');
  return 'spontaneous-form:' + userId;
}

export function readSpontaneousFormDraft(payload: unknown): SpontaneousFormDraft | null {
  const parsed = spontaneousFormDraftSchema.safeParse(payload);
  return parsed.success ? parsed.data : null;
}

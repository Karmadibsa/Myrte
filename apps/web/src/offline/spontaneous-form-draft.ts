import { z } from 'zod';
import type { CreateSpontaneousSessionInput } from '@myrte/domain';

export const spontaneousFormDraftSchema = z.object({
  clientRequestId: z.string().uuid(),
  activityTypeId: z.union([z.literal(''), z.string().uuid()]),
  startedAt: z.string().max(20),
  duration: z.string().regex(/^\d{0,5}$/),
  distance: z.string().regex(/^\d{0,8}$/),
  feeling: z.string().regex(/^-?\d{0,2}$/),
  // Durable write-ahead marker set before an online creation RPC.
  potentiallySent: z.boolean().optional(),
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

/** Convert editable local fields to the server contract, never leaking local metadata. */
export function spontaneousDraftToCreateInput(
  draft: SpontaneousFormDraft,
): CreateSpontaneousSessionInput {
  return {
    activityTypeId: draft.activityTypeId,
    clientRequestId: draft.clientRequestId,
    actualStartedAt: new Date(draft.startedAt).toISOString(),
    actualDurationMinutes: draft.duration === '' ? undefined : Number(draft.duration),
    actualDistanceMeters: draft.distance === '' ? undefined : Number(draft.distance),
    feelingScore: draft.feeling === '' ? undefined : Number(draft.feeling),
  };
}

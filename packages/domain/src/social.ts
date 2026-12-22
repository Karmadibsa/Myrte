import { z } from 'zod';

export const socialReactionKeySchema = z.enum([
  'bravo',
  'courage',
  'bien_joue',
  // Réponses toutes prêtes à un Coup de mou (0150 et 0156).
  'boost_short',
  'boost_first_minutes',
  'boost_with_you',
  'boost_walk',
  'boost_together',
  'boost_other_day',
  'boost_rest',
  'boost_listen',
]);
export type SocialReactionKey = z.infer<typeof socialReactionKeySchema>;

export const requestFriendshipInputSchema = z.object({
  socialHandle: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/),
});

export const sendEncouragementInputSchema = z.object({
  recipientUserId: z.string().uuid(),
  reactionKey: socialReactionKeySchema,
  sessionId: z.string().uuid().nullable().optional(),
  clientRequestId: z.string().uuid(),
});

export type RequestFriendshipInput = z.infer<typeof requestFriendshipInputSchema>;
export type SendEncouragementInput = z.infer<typeof sendEncouragementInputSchema>;

export const createSupportRequestInputSchema = z.object({
  recipientUserIds: z
    .array(z.string().uuid())
    .min(1)
    .refine((ids) => new Set(ids).size === ids.length, 'Recipients must be unique'),
  clientRequestId: z.string().uuid(),
});

export const respondSupportRequestInputSchema = z.object({
  supportRequestId: z.string().uuid(),
  reactionKey: socialReactionKeySchema,
});

export type CreateSupportRequestInput = z.infer<typeof createSupportRequestInputSchema>;
export type RespondSupportRequestInput = z.infer<typeof respondSupportRequestInputSchema>;

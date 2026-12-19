import { z } from 'zod';
import { currentSituationSchema, onboardingSchema } from '@myrte/domain';

// The form may be incomplete; the server-facing onboarding schema is applied
// only when the user explicitly submits the finished onboarding.
export const onboardingDraftSchema = z.object({
  displayName: z.string().max(80),
  socialHandle: z.string().max(30),
  // Aucune situation présélectionnée : la personne choisit elle-même.
  currentSituation: z.union([z.literal(''), currentSituationSchema]),
  whyText: z.string().max(2000),
  goalText: z.string().max(2000),
  realisticMin: z.string().regex(/^\d{0,2}$/),
  normalRhythm: z.string().regex(/^\d{0,2}$/),
  activityTypeIds: z.array(z.string().uuid()).max(30),
});

export type OnboardingDraft = z.infer<typeof onboardingDraftSchema>;

export const emptyOnboardingDraft: OnboardingDraft = {
  displayName: '',
  socialHandle: '',
  currentSituation: '',
  whyText: '',
  goalText: '',
  realisticMin: '1',
  normalRhythm: '2',
  activityTypeIds: [],
};

export function onboardingDraftId(userId: string) {
  if (!userId) throw new Error('onboarding_draft_requires_user');
  return 'onboarding:' + userId;
}

export function readOnboardingDraft(payload: unknown): OnboardingDraft | null {
  const parsed = onboardingDraftSchema.safeParse(payload);
  return parsed.success ? parsed.data : null;
}

export function parseOnboardingSubmission(draft: OnboardingDraft, timezone: string) {
  if (!/^\d{1,2}$/.test(draft.realisticMin) || !/^\d{1,2}$/.test(draft.normalRhythm)) {
    return onboardingSchema.safeParse({ ...draft, realisticMinSessionsPerWeek: NaN });
  }
  return onboardingSchema.safeParse({
    displayName: draft.displayName,
    // L'identifiant social n'est plus demandé ici (Cercle) : on ignore un ancien brouillon.
    currentSituation: draft.currentSituation,
    whyText: draft.whyText || undefined,
    goalText: draft.goalText || undefined,
    realisticMinSessionsPerWeek: Number(draft.realisticMin),
    normalSessionsPerWeek: Number(draft.normalRhythm),
    activityTypeIds: draft.activityTypeIds,
    timezone,
  });
}

/** Hide an old account's draft even before its useEffect cleanup runs. */
export function isOnboardingDraftVisible(
  draftOwnerId: string | null,
  userId: string | null,
  ready: boolean,
): boolean {
  return Boolean(userId && draftOwnerId === userId && ready);
}

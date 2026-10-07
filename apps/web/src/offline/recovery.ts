import {
  createPlannedSessionSchema,
  recordSessionResultSchema,
  submitWeeklyReviewInputSchema,
} from '@myrte/domain';
import type { OfflineMutationKind } from './drafts';

export type OfflineRecovery = {
  label: string;
  href: string;
  actionLabel: string;
};

export function getOfflineRecovery(
  kind: OfflineMutationKind,
  payload: unknown,
): OfflineRecovery {
  if (kind === 'record_session_result') {
    const parsed = recordSessionResultSchema.safeParse(payload);
    return {
      label: 'Résultat de séance',
      href: parsed.success ? `/seances/${parsed.data.sessionId}` : '/suivi/historique',
      actionLabel: parsed.success ? 'Rouvrir la séance' : 'Voir l’historique',
    };
  }

  if (kind === 'submit_weekly_review') {
    const parsed = submitWeeklyReviewInputSchema.safeParse(payload);
    return {
      label: parsed.success
        ? `Bilan de la semaine du ${parsed.data.weekStart}`
        : 'Bilan hebdomadaire',
      href: '/suivi/bilans',
      actionLabel: 'Rouvrir les bilans',
    };
  }

  createPlannedSessionSchema.safeParse(payload);
  return {
    label: 'Création de séance',
    href: '/semaine',
    actionLabel: 'Rouvrir la semaine',
  };
}

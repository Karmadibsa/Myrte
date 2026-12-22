import type { SessionResultFormDraft } from '../offline/session-result-form-draft';
import type { WeekSessionRow } from '../week/week-read-state';

/** Ce que la personne a déjà saisi dans « Activité spontanée ». Un champ vide reste vide. */
export type Replacement = {
  activityTypeId: string;
  duration: string;
  distance: string;
  feeling: string;
};

/** Séances prévues cette semaine, encore sans réponse, dont le jour est arrivé (ou libre). */
export function replaceableSessions(rows: WeekSessionRow[], today: string): WeekSessionRow[] {
  return rows
    .filter(
      (row) =>
        row.origin === 'planned' &&
        !row.result_status &&
        (row.planned_date === null || row.planned_date <= today),
    )
    .sort((a, b) => (b.planned_date ?? '').localeCompare(a.planned_date ?? ''));
}

const DIGITS = { duration: /^\d{0,5}$/, distance: /^\d{0,8}$/, feeling: /^(-?[1-5]|0)?$/ };

/** Relit les valeurs passées par la navigation : une forme inattendue est ignorée. */
export function replacementOf(state: unknown): Replacement | null {
  const value = (state as { replacement?: unknown } | null)?.replacement;
  if (!value || typeof value !== 'object') return null;
  const { activityTypeId, duration, distance, feeling } = value as Record<string, unknown>;
  if (
    typeof activityTypeId !== 'string' ||
    typeof duration !== 'string' ||
    typeof distance !== 'string' ||
    typeof feeling !== 'string' ||
    !DIGITS.duration.test(duration) ||
    !DIGITS.distance.test(distance) ||
    !DIGITS.feeling.test(feeling)
  )
    return null;
  return { activityTypeId, duration, distance, feeling };
}

/**
 * La séance prévue devient « adaptée » : une seule séance est comptée, jamais deux.
 * Rien n'est envoyé, la personne relit puis enregistre.
 */
export function replacementPatch(
  replacement: Replacement,
  plannedActivityId: string,
): Partial<SessionResultFormDraft> {
  const { activityTypeId, duration, distance, feeling } = replacement;
  const changedActivity = activityTypeId !== plannedActivityId;
  return {
    status: 'completed_adapted',
    // Choix explicite : il remplace aussi une activité gardée dans un ancien brouillon.
    ...(activityTypeId
      ? { changedActivity, actualActivityTypeId: changedActivity ? activityTypeId : '' }
      : {}),
    ...(duration ? { actualDuration: duration } : {}),
    ...(distance ? { actualDistance: distance } : {}),
    ...(feeling ? { feeling } : {}),
  };
}

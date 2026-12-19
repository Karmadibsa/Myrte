import type { AdminCommunityChallenge } from '@myrte/database';

export const CHALLENGE_STATUS_LABEL: Record<AdminCommunityChallenge['status'], string> = {
  upcoming: 'À venir',
  active: 'En cours',
  ended: 'Terminé',
  cancelled: 'Annulé',
};

export type ChallengeForm = { title: string; startsOn: string; endsOn: string; target: string };

export type ChallengeFormCheck =
  | { ok: true; value: { title: string; startsOn: string; endsOn: string; targetSessions: number } }
  | { ok: false; error: string };

const DAY_MS = 86_400_000;

/** Mêmes bornes que la fonction SQL (titre 3 à 80, 92 jours maximum, cible entière positive). */
export function checkChallengeForm(form: ChallengeForm): ChallengeFormCheck {
  const title = form.title.trim();
  if (title.length < 3 || title.length > 80) {
    return { ok: false, error: 'Le titre doit faire entre 3 et 80 caractères.' };
  }
  const start = Date.parse(form.startsOn);
  const end = Date.parse(form.endsOn);
  if (Number.isNaN(start) || Number.isNaN(end)) {
    return { ok: false, error: 'Indiquez une date de début et une date de fin.' };
  }
  if (end < start) return { ok: false, error: 'La fin ne peut pas précéder le début.' };
  if ((end - start) / DAY_MS > 92) {
    return { ok: false, error: 'Un défi dure 92 jours au maximum.' };
  }
  const target = Number(form.target);
  if (!Number.isInteger(target) || target < 1 || target > 100000) {
    return { ok: false, error: 'La cible est un nombre entier de séances, d’au moins 1.' };
  }
  return {
    ok: true,
    value: { title, startsOn: form.startsOn, endsOn: form.endsOn, targetSessions: target },
  };
}

/** Jauge collective : la barre part de zéro et ne dépasse jamais 100 % de sa piste. */
export function gaugeWidth(pct: number): number {
  return Math.max(0, Math.min(100, pct));
}

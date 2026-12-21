/** Types et statuts de `private.study_actions` (migration 0002), en clair. */
export const ACTION_LABEL: Record<string, string> = {
  initial_form: 'Formulaire de départ',
  interview_initial: 'Entretien de départ',
  interview_mid: 'Entretien de mi-parcours',
  interview_final: 'Entretien final',
  other: 'Autre action',
};

export const ACTION_STATUSES = ['available', 'upcoming', 'completed', 'skipped'] as const;
export type ActionStatus = (typeof ACTION_STATUSES)[number];

export const ACTION_STATUS_LABEL: Record<ActionStatus, string> = {
  available: 'À faire',
  upcoming: 'À venir',
  completed: 'Fait',
  skipped: 'Annulé',
};

export const ACTION_STATUS_TONE = {
  available: 'adapted',
  upcoming: 'now',
  completed: 'done',
  skipped: 'rest',
} as const satisfies Record<ActionStatus, string>;

type Row = { status: string; due_at: string | null };

/** À faire, puis à venir (la plus proche d'abord), puis le passé (le plus récent d'abord). */
export function sortStudyActions<R extends Row>(rows: readonly R[]): R[] {
  const rank = (row: Row) => {
    const index = ACTION_STATUSES.indexOf(row.status as ActionStatus);
    return index === -1 ? ACTION_STATUSES.length : index;
  };
  return [...rows].sort((a, b) => {
    const byStatus = rank(a) - rank(b);
    if (byStatus !== 0) return byStatus;
    const byDate = (a.due_at ?? '9999').localeCompare(b.due_at ?? '9999');
    return rank(a) <= 1 ? byDate : -byDate;
  });
}

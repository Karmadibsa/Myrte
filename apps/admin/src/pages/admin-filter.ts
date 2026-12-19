export function toggleInSet<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

/** Garde les lignes dont la valeur est dans le filtre ; aucun filtre actif = tout. */
export function applyFilter<R, T>(rows: R[], selected: ReadonlySet<T>, pick: (row: R) => T): R[] {
  return selected.size === 0 ? rows : rows.filter((row) => selected.has(pick(row)));
}

/** Effectif de chaque valeur sur l'ensemble des lignes (les pastilles ne bougent pas quand on filtre). */
export function countBy<R, T extends string>(rows: R[], values: readonly T[], pick: (row: R) => T) {
  return values.map((value) => ({ value, count: rows.filter((r) => pick(r) === value).length }));
}

export type ParticipantStatus = 'in_progress' | 'completed' | 'withdrawn' | 'research_off';

export const PARTICIPANT_STATUS_LABEL: Record<ParticipantStatus, string> = {
  in_progress: 'En cours',
  completed: 'Terminé',
  withdrawn: 'Retiré',
  research_off: 'Données recherche désactivées',
};

export function participantStatus(p: {
  withdrawn_at: string | null;
  study_completed_at: string | null;
  research_data_allowed: boolean;
}): ParticipantStatus {
  if (p.withdrawn_at) return 'withdrawn';
  if (p.study_completed_at) return 'completed';
  return p.research_data_allowed ? 'in_progress' : 'research_off';
}

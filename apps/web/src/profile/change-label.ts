const LABELS: Record<string, string> = {
  current_situation: 'Situation actuelle',
  goal_text: 'Objectif actuel',
  realistic_min_sessions_per_week: 'Minimum réaliste',
  normal_sessions_per_week: 'Rythme normal',
  review_day_of_week: 'Jour du bilan',
  review_time_local: 'Heure du bilan',
};

/** Nom lisible d'un champ modifié, tel qu'il est écrit dans le formulaire. */
export function changeLabel(fieldName: string): string {
  return LABELS[fieldName] ?? 'Repère modifié';
}

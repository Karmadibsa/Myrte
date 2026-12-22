/* Sans zod : la liste sert dès le premier chargement (questionnaires de l'étude). */

/**
 * Liste fermée des conditions du jour (Livrable 2 §4.4), unique pour toute
 * l'application, le questionnaire D2 du jalon J28 et l'export chercheur.
 * Les clés sont celles de la base (migration 0121, `sessions.day_conditions`).
 */
export const DAY_CONDITIONS = [
  { value: 'weather', label: 'Météo défavorable' },
  { value: 'late_work', label: 'Retour tardif du travail' },
  { value: 'fatigue', label: 'Fatigue' },
  { value: 'low_motivation', label: "Baisse d'envie" },
  { value: 'mild_discomfort', label: 'Légère gêne' },
] as const;

export type DayCondition = (typeof DAY_CONDITIONS)[number]['value'];

export function dayConditionLabel(value: DayCondition): string {
  return DAY_CONDITIONS.find((item) => item.value === value)?.label ?? value;
}

/** Ajoute ou retire une condition, en gardant l'ordre canonique de la liste. */
export function toggleDayCondition(
  current: ReadonlyArray<DayCondition>,
  value: DayCondition,
): DayCondition[] {
  const next = current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
  return DAY_CONDITIONS.map((item) => item.value).filter((item) => next.includes(item));
}

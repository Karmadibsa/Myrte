import { z } from 'zod';

/** Repères de la journée (CDC V2 §4.2) : un moment plutôt qu'une heure. Clés de la migration 0143. */
export const DAY_MOMENTS = [
  { value: 'morning', label: 'Au réveil, le matin' },
  { value: 'midday', label: 'Pause midi' },
  { value: 'after_work', label: 'Après le travail' },
  { value: 'evening', label: 'En soirée' },
  { value: 'free', label: 'Moment libre' },
] as const;

export type DayMoment = (typeof DAY_MOMENTS)[number]['value'];

export const dayMomentSchema = z.enum(
  DAY_MOMENTS.map((item) => item.value) as [DayMoment, ...DayMoment[]],
);

/** Texte vide pour une valeur absente ou inconnue : jamais une clé technique à l'écran. */
export function dayMomentLabel(value: string | null | undefined): string {
  return DAY_MOMENTS.find((item) => item.value === value)?.label ?? '';
}

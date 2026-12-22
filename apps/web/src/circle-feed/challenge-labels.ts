import type { ChallengeFormat } from '@myrte/database';

export type CreatableFormat = Exclude<ChallengeFormat, 'community'>;

export const FORMAT_LABELS: Record<ChallengeFormat, string> = {
  relative_effort: 'Effort relatif',
  week_contract: 'Contrat de semaine',
  bingo: 'Bingo d’équilibre',
  crossed_caps: 'Caps croisés',
  team_vs_team: 'Équipe contre équipe',
  community: 'Pierre à l’édifice',
};

export const FORMAT_HINTS: Record<CreatableFormat, string> = {
  relative_effort: 'Chacun avance vers son propre contrat : on compare des pourcentages.',
  week_contract: 'À deux : chacun choisit son nombre de séances de la semaine.',
  bingo: 'Cinq cases variées à cocher, chacun dans l’ordre qu’il veut.',
  crossed_caps: 'Chacun son cap, et chacun note son avancement.',
  team_vs_team: 'Deux équipes, comparées sur la moyenne de leurs pourcentages.',
};

export const CREATABLE = Object.keys(FORMAT_HINTS) as CreatableFormat[];

export const BINGO = [
  'Séance principale',
  'Renforcement',
  'Plaisir ou variété',
  'Sortie sociale',
  'Récupération et encouragement',
] as const;

/** Date du jour sur l'appareil : `toISOString` donnerait la veille entre minuit et 1 h en France. */
export function localIsoDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const shortDay = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

/** Où en est le défi : à venir, en cours avec les jours restants, ou terminé. */
export function periodLabel(startsOn: string, endsOn: string, today = localIsoDate(new Date())) {
  const at = (iso: string) => new Date(`${iso}T12:00:00`);
  const end = shortDay.format(at(endsOn));
  if (endsOn < today) return `Terminé le ${end}`;
  if (startsOn > today) return `Du ${shortDay.format(at(startsOn))} au ${end}`;
  const days = Math.round((at(endsOn).getTime() - at(today).getTime()) / 864e5);
  if (days === 0) return 'Dernier jour';
  return `Jusqu’au ${end} · encore ${days} jour${days > 1 ? 's' : ''}`;
}

const longDay = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export function rangeLabel(startsOn: string, endsOn: string): string {
  const at = (iso: string) => longDay.format(new Date(`${iso}T12:00:00`));
  return `Du ${at(startsOn)} au ${at(endsOn)}`;
}

/**
 * Un défi dure une ou quatre semaines entières, du lundi au dimanche (CDC §10.1). Démarrer
 * « aujourd'hui » part du lundi de cette semaine : les séances déjà faites comptent.
 */
export function challengePeriod(start: 'now' | 'monday', weeks: 1 | 4, today = new Date()) {
  const day = (offset: number) =>
    localIsoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12));
  const toMonday = -((today.getDay() + 6) % 7) + (start === 'monday' ? 7 : 0);
  return { startsOn: day(toMonday), endsOn: day(toMonday + weeks * 7 - 1) };
}

/**
 * Cartes visuelles à partager (CDC V2 §5.2) : une séance, une semaine ou quatre semaines.
 * Ce fichier est pur : il choisit ce que la carte montre. Le dessin est dans render-card.ts.
 *
 * Vie privée : une carte ne contient jamais le ressenti, les raisons, le poids, un lieu, un ami
 * ni une séance qui n'a pas eu lieu. Le prénom n'y est que si la personne l'écrit.
 */
import { isDoneResult } from '@myrte/domain';
import type { HistoryRow } from '../history/read-contract';
import { addDays, mondayOf } from '../trends/weekly-bars';

export type ShareKind = 'session' | 'week' | 'month';
export type ShareFormat = 'story' | 'square';
export type ShareTheme = 'violet' | 'light';
export type ShareTone = 'done' | 'planb' | 'adapted';

export interface ShareCardModel {
  kind: ShareKind;
  kicker: string;
  title: string;
  subtitle: string;
  stats: { value: string; label: string }[];
  /** Une forme par séance faite, dans l'ordre des jours. */
  dots: ShareTone[];
  legend: string[];
  tone: ShareTone;
  savedLine: string | null;
}

export const FORMAT_SIZE: Record<ShareFormat, { w: number; h: number }> = {
  story: { w: 1080, h: 1920 },
  square: { w: 1080, h: 1080 },
};

const KICKER: Record<ShareTone, string> = {
  done: 'SÉANCE FAITE',
  planb: 'PLAN B ACTIVÉ',
  adapted: 'SÉANCE ADAPTÉE',
};

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
const km = (meters: number) =>
  (meters / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const duration = (minutes: number) =>
  minutes < 60
    ? `${minutes} min`
    : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${String(minutes % 60).padStart(2, '0')}` : ''}`;
const day = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fr-FR', { ...options, timeZone: 'UTC' }).format(
    new Date(`${iso}T12:00:00Z`),
  );

export const isShareable = (row: HistoryRow) => isDoneResult(row.result_status);

export function toneOf(row: HistoryRow): ShareTone {
  if (row.used_plan_b) return 'planb';
  return row.result_status === 'completed_adapted' ? 'adapted' : 'done';
}

export function sessionCard(row: HistoryRow): ShareCardModel {
  const tone = toneOf(row);
  const stats: ShareCardModel['stats'] = [];
  if (row.duration_minutes) stats.push({ value: String(row.duration_minutes), label: 'minutes' });
  if (row.distance_meters) stats.push({ value: km(row.distance_meters), label: 'kilomètres' });
  return {
    kind: 'session',
    kicker: KICKER[tone],
    title: row.activity_label,
    subtitle: day(row.display_date, { weekday: 'long', day: 'numeric', month: 'long' }),
    stats,
    dots: [],
    legend: [],
    tone,
    savedLine: null,
  };
}

function periodCard(
  kind: 'week' | 'month',
  rows: readonly HistoryRow[],
  start: string,
  end: string,
): ShareCardModel | null {
  const done = rows
    .filter((row) => isShareable(row) && row.display_date >= start && row.display_date <= end)
    .sort((a, b) => a.display_date.localeCompare(b.display_date));
  if (done.length === 0) return null;
  const minutes = done.reduce((sum, row) => sum + (row.duration_minutes ?? 0), 0);
  const meters = done.reduce((sum, row) => sum + (row.distance_meters ?? 0), 0);
  const dots = done.map(toneOf);
  const count = (tone: ShareTone) => dots.filter((item) => item === tone).length;
  const adjusted = count('planb') + count('adapted');
  const stats: ShareCardModel['stats'] = [
    { value: String(done.length), label: done.length > 1 ? 'séances' : 'séance' },
  ];
  if (minutes > 0) stats.push({ value: duration(minutes), label: 'en mouvement' });
  if (meters > 0) stats.push({ value: km(meters), label: 'kilomètres' });
  return {
    kind,
    kicker: kind === 'week' ? 'MA SEMAINE' : 'MES 4 SEMAINES',
    title: kind === 'week' ? 'Ma semaine en mouvement' : 'Quatre semaines en mouvement',
    subtitle: `Du ${day(start, { day: 'numeric', month: 'long' })} au ${day(end, { day: 'numeric', month: 'long' })}`,
    stats,
    dots,
    legend: [
      count('done') ? plural(count('done'), 'faite', 'faites') : '',
      count('planb') ? `${count('planb')} Plan B` : '',
      count('adapted') ? plural(count('adapted'), 'adaptée', 'adaptées') : '',
    ].filter(Boolean),
    tone: 'done',
    savedLine: adjusted
      ? `${plural(adjusted, 'séance faite', 'séances faites')} autrement que prévu.`
      : null,
  };
}

/** La semaine en cours, du lundi à aujourd'hui. Null s'il n'y a encore rien à montrer. */
export function weekCard(rows: readonly HistoryRow[], today: string) {
  return periodCard('week', rows, mondayOf(today), today);
}

/** Les quatre dernières semaines, comme dans le Bilan. */
export function monthCard(rows: readonly HistoryRow[], today: string) {
  return periodCard('month', rows, addDays(mondayOf(today), -21), today);
}

/** Sans titre d'activité : un nom de fichier circule aussi. */
export function shareFileName(kind: ShareKind, format: ShareFormat): string {
  const name = { session: 'seance', week: 'semaine', month: 'quatre-semaines' }[kind];
  return `myrte-${name}-${format === 'story' ? 'story' : 'carre'}.png`;
}

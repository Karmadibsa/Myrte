/* Cartes visuelles à partager (CDC §5.2) : une séance, une semaine ou le mois, en image PNG
   pour une story (9:16) ou pour Strava et un post (1:1).
   Ce fichier est pur (aucun accès au navigateur) : il construit le contenu de la carte.
   Le dessin est dans `render-card.ts`.
   Vie privée : la carte ne contient jamais de lieu, de trace GPS ni de ressenti. Le prénom est
   facultatif (désactivé par défaut). */
import type { SessionRecord } from '../data/cercle-axel-seed';
import { isDone, markOf, MARK_LABEL } from '../app/model';

export type ShareKind = 'session' | 'week' | 'month';
export type ShareFormat = 'story' | 'square';
export type ShareTheme = 'violet' | 'light';
export type ShareTone = 'done' | 'planb' | 'adapted' | 'rest' | 'cancelled';

export interface ShareStat {
  value: string;
  label: string;
}

/** Un point du rang « séances » : la forme et le libellé accompagnent toujours la couleur. */
export interface ShareDot {
  tone: ShareTone;
  label: string;
}

export interface ShareCardModel {
  kind: ShareKind;
  kicker: string;
  title: string;
  subtitle: string;
  stats: ShareStat[];
  dots: ShareDot[];
  legend: string[];
  tone: ShareTone;
  savedLine: string | null;
}

const TONE: Record<string, ShareTone> = {
  done: 'done',
  planb: 'planb',
  adapted: 'adapted',
  rest: 'rest',
  cancelled: 'cancelled',
};

export const toneOf = (s: SessionRecord): ShareTone => TONE[markOf(s)] ?? 'done';

const fr = (n: number): string => String(Math.round(n * 10) / 10).replace('.', ',');
const hm = (min: number): string => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
};
const plural = (n: number, one: string, many: string): string => `${n} ${n > 1 ? many : one}`;

const SAVED_TONES: ReadonlySet<ShareTone> = new Set(['planb', 'adapted']);

export function sessionCard(s: SessionRecord): ShareCardModel {
  const tone = toneOf(s);
  const stats: ShareStat[] = [];
  const minutes = isDone(s) ? s.actualMinutes : s.plannedMinutes;
  const km = isDone(s) ? s.actualKm : s.plannedKm;
  const up = isDone(s) ? s.actualElevationM : s.plannedElevationM;
  if (minutes > 0) stats.push({ value: String(minutes), label: 'minutes' });
  if (km > 0) stats.push({ value: fr(km), label: 'kilomètres' });
  if (up > 0) stats.push({ value: String(up), label: 'mètres de D+' });
  return {
    kind: 'session',
    kicker: MARK_LABEL[markOf(s)].toUpperCase(),
    title: s.title,
    subtitle: s.customSportName ?? s.sportLabel,
    stats,
    dots: [],
    legend: [],
    tone,
    savedLine: s.usedPlanB ? 'Le Plan B a sauvé cette séance.' : null,
  };
}

function summary(
  kind: 'week' | 'month',
  list: readonly SessionRecord[],
  contract: number,
): ShareCardModel {
  const real = list.filter((s) => s.status !== 'planned');
  const done = real.filter(isDone);
  const saved = real.filter((s) => SAVED_TONES.has(toneOf(s)) && isDone(s));
  const rests = real.filter((s) => toneOf(s) === 'rest').length;
  const minutes = done.reduce((n, s) => n + s.actualMinutes, 0);
  const km = done.reduce((n, s) => n + s.actualKm, 0);
  const stats: ShareStat[] = [
    { value: `${done.length}/${contract}`, label: kind === 'week' ? 'séances' : 'séances tenues' },
    { value: hm(minutes), label: 'en mouvement' },
  ];
  if (km > 0) stats.push({ value: fr(km), label: 'kilomètres' });
  const dots: ShareDot[] = real.map((s) => ({ tone: toneOf(s), label: MARK_LABEL[markOf(s)] }));
  const count = (t: ShareTone): number => real.filter((s) => toneOf(s) === t).length;
  const legend = [
    count('done') ? plural(count('done'), 'faite', 'faites') : '',
    count('planb') ? `${count('planb')} Plan B` : '',
    count('adapted') ? plural(count('adapted'), 'adaptée', 'adaptées') : '',
    rests ? plural(rests, 'repos choisi', 'repos choisis') : '',
    count('cancelled') ? plural(count('cancelled'), 'annulée', 'annulées') : '',
  ].filter(Boolean);
  return {
    kind,
    kicker: kind === 'week' ? 'MA SEMAINE' : 'MON MOIS',
    title: kind === 'week' ? 'Une semaine tenue à mon rythme' : 'Quatre semaines, à mon rythme',
    subtitle: '',
    stats,
    dots,
    legend,
    tone: saved.length ? 'planb' : 'done',
    savedLine: saved.length
      ? `${plural(saved.length, 'séance sauvée', 'séances sauvées')} par le Plan B ou une adaptation.`
      : null,
  };
}

export function weekCard(all: readonly SessionRecord[], week: number, contract: number) {
  const card = summary(
    'week',
    all.filter((s) => s.weekIndex === week),
    contract,
  );
  return { ...card, subtitle: `Semaine ${week} sur 4` };
}

export function monthCard(all: readonly SessionRecord[], contract: number): ShareCardModel {
  const card = summary('month', all, contract * 4);
  return { ...card, subtitle: 'Du 16 novembre au 13 décembre' };
}

/** Nom de fichier sans accent ni espace : `myrte-seance-trail-ef.png`. */
export function shareFileName(model: ShareCardModel, format: ShareFormat): string {
  const slug =
    `${model.kind === 'session' ? 'seance' : model.kind === 'week' ? 'semaine' : 'mois'}-${model.title}`
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
  return `myrte-${slug}-${format === 'story' ? '9x16' : '1x1'}.png`;
}

export const FORMAT_SIZE: Record<ShareFormat, { w: number; h: number }> = {
  story: { w: 1080, h: 1920 },
  square: { w: 1080, h: 1080 },
};

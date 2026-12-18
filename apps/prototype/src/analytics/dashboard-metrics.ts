/* Repères du tableau de bord utilisateur (Bilan, niveau 1 : 4 repères au maximum, CDC §12.1).
   Les repères mis en avant suivent les objectifs de la personne, et elle peut les changer.
   Fichier pur : aucun accès au navigateur. */
import type { GoalRecord, SessionRecord } from '../data/cercle-axel-seed';

export const MAX_METRICS = 4;

export type MetricId =
  | 'regularity'
  | 'saved'
  | 'sessions'
  | 'minutes'
  | 'km'
  | 'elevation'
  | 'feeling'
  | 'cap'
  | 'wellbeing';

export interface MetricDef {
  id: MetricId;
  label: string;
  /** Une phrase pour comprendre à quoi sert ce repère dans le menu de personnalisation. */
  hint: string;
}

export const METRIC_CATALOG: readonly MetricDef[] = [
  { id: 'regularity', label: 'Régularité', hint: 'Part de ton contrat tenue ce mois-ci.' },
  { id: 'saved', label: 'Séances sauvées', hint: 'Plan B ou adaptées, malgré un imprévu.' },
  { id: 'sessions', label: 'Séances faites', hint: 'Toutes les séances du mois.' },
  { id: 'minutes', label: 'En mouvement', hint: 'Temps cumulé, qui ne redescend jamais.' },
  { id: 'km', label: 'Distance', hint: 'Kilomètres parcourus.' },
  { id: 'elevation', label: 'Dénivelé', hint: 'Mètres de D+ cumulés.' },
  { id: 'feeling', label: 'Ressenti moyen', hint: 'De −5 à +5, d’après tes notes.' },
  { id: 'cap', label: 'Mon cap sportif', hint: 'Où tu en es sur ton objectif principal.' },
  { id: 'wellbeing', label: 'Mon repère sur 10', hint: 'Ton dernier repère bien-être.' },
];

export interface MetricValue {
  value: string;
  label: string;
  /** Mise en avant « Plan B » (séances sauvées). */
  planB?: boolean;
}

export interface MetricInput {
  sessions: readonly SessionRecord[];
  goals: readonly GoalRecord[];
  regularityPct: number | null;
  savedCount: number;
}

const DONE = new Set(['completed_as_planned', 'completed_plus', 'completed_adapted']);
const fr = (n: number): string => String(Math.round(n * 10) / 10).replace('.', ',');
const hm = (min: number): string => {
  const h = Math.floor(min / 60);
  return h > 0 ? `${h} h ${String(min % 60).padStart(2, '0')}` : `${min} min`;
};

/** Ordre de départ d'après les objectifs : ce que la personne vise passe devant. */
export function defaultMetricIds(goals: readonly GoalRecord[]): MetricId[] {
  const out: MetricId[] = [];
  const add = (id: MetricId): void => {
    if (!out.includes(id)) out.push(id);
  };
  const has = (c: GoalRecord['category']): boolean => goals.some((g) => g.category === c);
  const distanceCap = goals.some(
    (g) => g.category === 'sport_cap' && /^(km|m)$/i.test(g.unit.trim()),
  );
  if (has('regularity') || goals.length === 0) add('regularity');
  if (distanceCap) {
    add('km');
    add('elevation');
  }
  if (has('sport_cap') && !distanceCap) add('cap');
  if (has('wellbeing')) add('wellbeing');
  add('saved');
  add('minutes');
  add('sessions');
  return out.slice(0, MAX_METRICS);
}

export function computeMetric(id: MetricId, i: MetricInput): MetricValue {
  const done = i.sessions.filter((s) => DONE.has(s.status));
  const def = METRIC_CATALOG.find((m) => m.id === id);
  const label = def?.label ?? id;
  switch (id) {
    case 'regularity':
      return { value: `${i.regularityPct ?? 0} %`, label };
    case 'saved':
      return { value: String(i.savedCount), label, planB: true };
    case 'sessions':
      return { value: String(done.length), label };
    case 'minutes':
      return { value: hm(done.reduce((n, s) => n + s.actualMinutes, 0)), label };
    case 'km':
      return { value: `${fr(done.reduce((n, s) => n + s.actualKm, 0))} km`, label };
    case 'elevation':
      return { value: `${done.reduce((n, s) => n + s.actualElevationM, 0)} m`, label };
    case 'feeling': {
      const f = done.flatMap((s) => (s.feelingScale === undefined ? [] : [s.feelingScale]));
      if (f.length === 0) return { value: '—', label };
      const avg = f.reduce((a, b) => a + b, 0) / f.length;
      return { value: `${avg > 0 ? '+' : ''}${fr(avg)}`, label };
    }
    case 'cap': {
      const g = i.goals.find((x) => x.category === 'sport_cap');
      return g
        ? { value: `${fr(g.currentValue)}/${fr(g.targetValue)}`, label: `${g.title}`.slice(0, 28) }
        : { value: '—', label };
    }
    case 'wellbeing': {
      const g = i.goals.find((x) => x.category === 'wellbeing');
      const last = g?.historyPoints.at(-1)?.value ?? g?.currentValue;
      return last === undefined ? { value: '—', label } : { value: `${fr(last)}/10`, label };
    }
  }
}

/** Nettoie un choix enregistré : identifiants connus, sans doublon, 4 au maximum. */
export function sanitizeMetricIds(raw: unknown): MetricId[] | null {
  if (!Array.isArray(raw)) return null;
  const known = new Set<string>(METRIC_CATALOG.map((m) => m.id));
  const out: MetricId[] = [];
  for (const v of raw) {
    if (typeof v === 'string' && known.has(v) && !out.includes(v as MetricId))
      out.push(v as MetricId);
  }
  return out.length > 0 ? out.slice(0, MAX_METRICS) : null;
}

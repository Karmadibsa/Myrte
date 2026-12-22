import { isDoneResult } from '@myrte/domain';
import type { HistoryRow } from '../history/read-contract';

export type CompanyKey = 'solo' | 'duo' | 'group';

export type CompanyStat = {
  key: CompanyKey;
  label: string;
  /** Séances réalisées avec ce mode. */
  count: number;
  /** Ressenti moyen (-5 à +5) sur les séances qui en ont un, sinon null. */
  feeling: number | null;
  /** Séances prévues avec ce mode et arrivées à échéance, puis celles qui ont été tenues. */
  due: number;
  kept: number;
};

/** Séances prévues et tenues par mode, calculées par la base (CDC V2 §13.2). */
export type CompanyKept = ReadonlyArray<{ company: CompanyKey; due: number; done: number }>;

export type CompanyComparison = {
  stats: CompanyStat[];
  /** Séances réalisées dont le mode est renseigné. */
  labelled: number;
  /** Séances réalisées dont le mode reste à renseigner. */
  unlabelled: number;
};

const LABELS: Record<CompanyKey, string> = {
  solo: 'Seul',
  duo: 'À deux',
  group: 'En groupe',
};

/** Compare les séances réalisées selon le mode (seul, à deux, en groupe) sur `days` jours.
 * Descriptif seulement : aucun mode n'est présenté comme meilleur qu'un autre. */
export function buildCompanyComparison(
  rows: readonly HistoryRow[],
  days: number,
  today: string,
  planned: CompanyKept = [],
): CompanyComparison {
  const from = new Date(`${today}T12:00:00Z`);
  from.setUTCDate(from.getUTCDate() - days);
  const fromDay = from.toISOString().slice(0, 10);
  const done = rows.filter(
    (r) => isDoneResult(r.result_status) && r.display_date >= fromDay && r.display_date <= today,
  );
  const stats = (Object.keys(LABELS) as CompanyKey[]).map((key) => {
    const own = done.filter((r) => r.company === key);
    const scores = own.map((r) => r.feeling_score).filter((v): v is number => v !== null);
    const mode = planned.find((p) => p.company === key);
    return {
      key,
      label: LABELS[key],
      count: own.length,
      feeling: scores.length
        ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
        : null,
      due: mode?.due ?? 0,
      kept: mode?.done ?? 0,
    };
  });
  const labelled = stats.reduce((sum, s) => sum + s.count, 0);
  return { stats, labelled, unlabelled: done.length - labelled };
}

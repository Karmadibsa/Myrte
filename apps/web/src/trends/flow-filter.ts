import type { HistoryRow } from '../history/read-contract';

/** Étapes du Sankey que l'historique permet de retrouver séance par séance. */
const MATCHERS: Record<string, (row: HistoryRow) => boolean> = {
  src_planned: (r) => r.origin === 'planned',
  src_spontaneous: (r) => r.origin === 'spontaneous',
  mid_spontaneous: (r) => r.origin === 'spontaneous',
  mid_as_planned: (r) => r.result_status === 'completed_as_planned',
  mid_adapted: (r) => r.result_status === 'completed_adapted',
  mid_rescheduled: (r) => r.was_moved,
  mid_cancelled: (r) => r.result_status === 'cancelled',
  out_cancelled: (r) => r.result_status === 'cancelled',
  out_completed: (r) => r.result_status !== 'cancelled',
};

/** Séances de l'historique sur `days` jours qui correspondent à une étape, ou `null` si l'étape
 * (Plan B, à venir, en cours) ne se lit pas dans l'historique. */
export function sessionsForFlowNode(
  rows: readonly HistoryRow[],
  nodeId: string,
  days: number,
  today: string,
): HistoryRow[] | null {
  const match = MATCHERS[nodeId];
  if (!match) return null;
  const from = new Date(`${today}T12:00:00Z`);
  from.setUTCDate(from.getUTCDate() - days);
  const fromDay = from.toISOString().slice(0, 10);
  return rows
    .filter((row) => row.display_date >= fromDay && row.display_date <= today && match(row))
    .sort((a, b) => (a.display_date < b.display_date ? 1 : -1));
}

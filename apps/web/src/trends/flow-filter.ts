import { isDoneResult } from '@myrte/domain';
import type { HistoryRow } from '../history/read-contract';

/** Étapes du Sankey que l'historique permet de retrouver séance par séance. */
const MATCHERS: Record<string, (row: HistoryRow) => boolean> = {
  src_planned: (r) => r.origin === 'planned',
  src_spontaneous: (r) => r.origin === 'spontaneous',
  mid_spontaneous: (r) => r.origin === 'spontaneous',
  mid_as_planned: (r) => r.origin === 'planned' && r.result_status === 'completed_as_planned',
  mid_plus: (r) => r.result_status === 'completed_plus' && !r.used_plan_b,
  // Même prédicat que le résumé du diagramme : Plan B et adaptées s'excluent.
  mid_plan_b: (r) =>
    r.origin === 'planned' &&
    r.used_plan_b &&
    r.result_status !== 'completed_as_planned' &&
    isDoneResult(r.result_status),
  mid_adapted: (r) =>
    r.origin === 'planned' && r.result_status === 'completed_adapted' && !r.used_plan_b,
  mid_cancelled: (r) => r.origin === 'planned' && r.result_status === 'cancelled',
  mid_rest: (r) => r.result_status === 'rest_decision',
  out_rest: (r) => r.result_status === 'rest_decision',
  out_cancelled: (r) => r.origin === 'planned' && r.result_status === 'cancelled',
  out_completed: (r) => isDoneResult(r.result_status),
};

/** Séances de l'historique sur `days` jours qui correspondent à une étape, ou `null` si l'étape
 * (déplacées non terminées, à venir, en cours) ne se lit pas dans l'historique. */
export function sessionsForFlowNode(
  rows: readonly HistoryRow[],
  nodeId: string,
  days: number,
  today: string,
): HistoryRow[] | null {
  const match = MATCHERS[nodeId];
  if (!match) return null;
  const from = new Date(`${today}T12:00:00Z`);
  // Fenêtre inclusive, comme le diagramme : aujourd'hui et les `days - 1` jours précédents.
  from.setUTCDate(from.getUTCDate() - (days - 1));
  const fromDay = from.toISOString().slice(0, 10);
  return rows
    .filter((row) => row.display_date >= fromDay && row.display_date <= today && match(row))
    .sort((a, b) =>
      a.display_date === b.display_date ? 0 : a.display_date < b.display_date ? 1 : -1,
    );
}

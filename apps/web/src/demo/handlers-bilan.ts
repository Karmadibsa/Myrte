/** Chiffres clés du Bilan : les règles de la migration 0151, sur les séances de démonstration. */
import { addDays, monday, parisDay, today } from './dates';
import type { Handler } from './rpc';
import type { SessionRow, World } from './world';

const KEPT: ReadonlyArray<SessionRow['result_status']> = [
  'completed_as_planned',
  'completed_plus',
  'completed_adapted',
];
const plannedDay = (row: SessionRow) => row.planned_date ?? row.planned_week_start;
const isDue = (row: SessionRow) =>
  row.result_status !== null ||
  (row.planned_date ?? addDays(row.planned_week_start ?? today(), 6)) < today();
const sum = (rows: SessionRow[], key: 'actual_duration_minutes' | 'actual_distance_meters') =>
  rows.reduce((total, row) => total + (row[key] ?? 0), 0);
const measures = (rows: SessionRow[]) => ({
  sessions: rows.length,
  minutes: sum(rows, 'actual_duration_minutes'),
  meters: sum(rows, 'actual_distance_meters'),
});

function weekFigures(world: World, planned: SessionRow[], week_start: string) {
  const rows = planned.filter((row) => monday(plannedDay(row)!) === week_start);
  const active = rows.filter((row) => row.result_status !== 'rest_decision');
  const choice = world.week_choices.find((row) => row.week_start === week_start);
  const paused = choice?.paused ?? false;
  const target = paused
    ? 0
    : Math.max((choice?.target_count ?? rows.length) - (rows.length - active.length), 0);
  const contract =
    week_start === monday(today()) ? Math.min(target, active.filter(isDue).length) : target;
  const done = rows.filter((row) => KEPT.includes(row.result_status)).length;
  return { week_start, target, contract, done: Math.min(done, contract), paused };
}

export const bilanHandlers: Record<string, Handler> = {
  get_my_bilan_kpis: (world) => {
    const current = monday(today());
    const since = addDays(current, -21);
    const planned = world.sessions.filter((row) => row.origin === 'planned' && plannedDay(row));
    const recent = planned.filter((row) => {
      const week = monday(plannedDay(row)!);
      return week >= since && week <= current;
    });
    const adapted = recent.filter((row) => row.result_status === 'completed_adapted');
    const done = [
      ...recent.filter((row) => KEPT.includes(row.result_status)),
      ...world.sessions.filter(
        (row) =>
          row.result_status === 'completed_spontaneous' &&
          row.actual_started_at !== null &&
          parisDay(new Date(row.actual_started_at)) >= since,
      ),
    ];
    const sports = new Set(done.map((row) => row.actual_activity_type_id ?? row.activity_type_id));
    const settled = recent.filter((row) => row.result_status !== 'rest_decision' && isDue(row));
    return {
      since,
      weeks: Array.from({ length: 8 }, (_, index) =>
        weekFigures(world, planned, addDays(current, 7 * (index - 7))),
      ),
      adapted: {
        ...measures(adapted),
        kept: adapted.filter((row) => row.counterfactual_saved).length,
      },
      volumes: [...sports]
        .map((id) => ({
          activity_label: world.activities.find((row) => row.id === id)?.label ?? 'Autre',
          ...measures(
            done.filter((row) => (row.actual_activity_type_id ?? row.activity_type_id) === id),
          ),
        }))
        .sort((a, b) => b.sessions - a.sessions),
      company: (['solo', 'duo', 'group'] as const)
        .map((company) => {
          const rows = settled.filter((row) => row.company === company);
          return {
            company,
            due: rows.length,
            done: rows.filter((row) => KEPT.includes(row.result_status)).length,
          };
        })
        .filter((row) => row.due > 0),
      encouragements: {
        sent: world.encouragements_sent.length,
        received: world.encouragements.length,
      },
    };
  },
};

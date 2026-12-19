import { describe, expect, it } from 'vitest';
import type { HistoryRow } from '../history/read-contract';
import { sessionsForFlowNode } from './flow-filter';

const row = (over: Partial<HistoryRow>): HistoryRow => ({
  session_id: 'a',
  activity_label: 'Course',
  origin: 'planned',
  result_status: 'completed_as_planned',
  display_date: '2026-12-15',
  duration_minutes: null,
  distance_meters: null,
  feeling_score: null,
  was_moved: false,
  reason_labels: [],
  company: null,
  used_plan_b: false,
  ...over,
});

describe('sessionsForFlowNode', () => {
  const rows = [
    row({ session_id: 'a' }),
    row({ session_id: 'b', result_status: 'completed_adapted', display_date: '2026-12-17' }),
    row({ session_id: 'c', origin: 'spontaneous', result_status: 'completed_spontaneous' }),
    row({ session_id: 'd', result_status: 'cancelled', display_date: '2026-10-01' }),
    row({ session_id: 'e', result_status: 'completed_adapted', used_plan_b: true }),
    row({ session_id: 'f', display_date: '2026-11-21' }),
    row({ session_id: 'g', display_date: '2026-11-22' }),
  ];
  it('filtre par étape et par fenêtre', () => {
    expect(
      sessionsForFlowNode(rows, 'mid_adapted', 28, '2026-12-19')?.map((r) => r.session_id),
    ).toEqual(['b']);
    expect(sessionsForFlowNode(rows, 'out_cancelled', 28, '2026-12-19')).toEqual([]);
    expect(
      sessionsForFlowNode(rows, 'out_completed', 28, '2026-12-19')?.map((r) => r.session_id),
    ).toEqual(['b', 'a', 'c', 'e', 'g']);
  });
  it('sépare Plan B et adaptées, comme le résumé du diagramme', () => {
    expect(
      sessionsForFlowNode(rows, 'mid_plan_b', 28, '2026-12-19')?.map((r) => r.session_id),
    ).toEqual(['e']);
  });
  it('exclut le jour juste hors fenêtre (28 jours = aujourd’hui + 27)', () => {
    const ids = sessionsForFlowNode(rows, 'mid_as_planned', 28, '2026-12-19')?.map(
      (r) => r.session_id,
    );
    expect(ids).toContain('g');
    expect(ids).not.toContain('f');
  });
  it('renvoie null pour une étape absente de l’historique', () => {
    expect(sessionsForFlowNode(rows, 'mid_rescheduled', 28, '2026-12-19')).toBeNull();
  });
});

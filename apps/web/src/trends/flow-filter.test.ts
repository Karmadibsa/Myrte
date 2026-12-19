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
  ...over,
});

describe('sessionsForFlowNode', () => {
  const rows = [
    row({ session_id: 'a' }),
    row({ session_id: 'b', result_status: 'completed_adapted', display_date: '2026-12-17' }),
    row({ session_id: 'c', origin: 'spontaneous', result_status: 'completed_spontaneous' }),
    row({ session_id: 'd', result_status: 'cancelled', display_date: '2026-10-01' }),
  ];
  it('filtre par étape et par fenêtre', () => {
    expect(
      sessionsForFlowNode(rows, 'mid_adapted', 28, '2026-12-19')?.map((r) => r.session_id),
    ).toEqual(['b']);
    expect(sessionsForFlowNode(rows, 'out_cancelled', 28, '2026-12-19')).toEqual([]);
    expect(
      sessionsForFlowNode(rows, 'out_completed', 28, '2026-12-19')?.map((r) => r.session_id),
    ).toEqual(['b', 'c', 'a']);
  });
  it('renvoie null pour une étape absente de l’historique', () => {
    expect(sessionsForFlowNode(rows, 'mid_plan_b', 28, '2026-12-19')).toBeNull();
  });
});

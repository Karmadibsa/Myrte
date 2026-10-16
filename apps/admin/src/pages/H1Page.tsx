import { useEffect, useState } from 'react';
import { getAdminH1WeeklyMetrics } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';

type Row = {
  participant_code: string;
  planned_count: number;
  completed_as_planned_count: number;
  completed_adapted_count: number;
  cancelled_count: number;
  spontaneous_count: number;
  rescheduled_events_count: number;
  weekly_review_completed: boolean;
};

type WeeklyResult = {
  weekStart: string | null;
  phase: 'loading' | 'ready' | 'error';
  rows: Row[];
  error: string | null;
};

function currentMonday() {
  const value = new Date();
  const day = value.getDay() || 7;
  value.setDate(value.getDate() - day + 1);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

export function H1Page() {
  const [weekStart, setWeekStart] = useState(currentMonday);
  const [result, setResult] = useState<WeeklyResult>({
    weekStart: null, phase: 'loading', rows: [], error: null,
  });

  useEffect(() => {
    let cancelled = false;
    setResult({ weekStart, phase: 'loading', rows: [], error: null });
    void (async () => {
      try {
        const response = await getAdminH1WeeklyMetrics(supabase, weekStart);
        if (cancelled) return;
        if (response.error) {
          setResult({
            weekStart, phase: 'error', rows: [],
            error: publicErrorMessage(response.error, 'administration'),
          });
          return;
        }
        setResult({
          weekStart, phase: 'ready',
          rows: (response.data ?? []) as Row[], error: null,
        });
      } catch (cause) {
        if (!cancelled) setResult({
          weekStart, phase: 'error', rows: [],
          error: publicErrorMessage(cause, 'administration'),
        });
      }
    })();
    return () => { cancelled = true; };
  }, [weekStart]);

  // useEffect runs after the first render for a changed date. Never show last
  // week's participant-level statistics under the newly selected week.
  const current = result.weekStart === weekStart
    ? result
    : { weekStart, phase: 'loading' as const, rows: [], error: null };

  return <section>
    <h1>H1 — prévu / réel / ajustements</h1>
    <label>Semaine commençant le lundi <input type="date" value={weekStart}
      onChange={(event) => setWeekStart(event.target.value)} /></label>
    {current.error ? <p role="alert">{current.error}</p> : null}
    {current.phase === 'loading' ? <p role="status">Chargement…</p> : null}
    {current.phase === 'ready'
      ? <table><thead><tr>
        <th>Participant</th><th>Prévues</th><th>Comme prévu</th><th>Adaptées</th>
        <th>Annulées</th><th>Spontanées</th><th>Reports</th><th>Bilan</th>
      </tr></thead><tbody>{current.rows.map((row) => <tr key={row.participant_code}>
        <td>{row.participant_code}</td><td>{row.planned_count}</td>
        <td>{row.completed_as_planned_count}</td><td>{row.completed_adapted_count}</td>
        <td>{row.cancelled_count}</td><td>{row.spontaneous_count}</td>
        <td>{row.rescheduled_events_count}</td>
        <td>{row.weekly_review_completed ? 'Oui' : 'Non'}</td>
      </tr>)}</tbody></table>
      : null}
  </section>;
}

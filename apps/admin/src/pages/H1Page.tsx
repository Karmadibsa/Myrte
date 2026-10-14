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
function currentMonday() {
  const value = new Date();
  const day = value.getDay() || 7;
  value.setDate(value.getDate() - day + 1);
  return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
}

export function H1Page() {
  const [weekStart, setWeekStart] = useState(currentMonday);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  async function load(value: string) {
    setLoading(true); setError(null);
    try {
      const result = await getAdminH1WeeklyMetrics(supabase, value);
      if (result.error) setError(publicErrorMessage(result.error, 'administration'));
      else setRows((result.data ?? []) as Row[]);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'administration'));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(weekStart); }, [weekStart]);
  return <section><h1>H1 — prévu / réel / ajustements</h1>
    <label>Semaine commençant le lundi <input type="date" value={weekStart} onChange={(event) => setWeekStart(event.target.value)} /></label>
    {error ? <p role="alert">{error}</p> : null}{loading ? <p role="status">Chargement…</p> : null}
    {!loading && !error ? <table><thead><tr><th>Participant</th><th>Prévues</th><th>Comme prévu</th><th>Adaptées</th><th>Annulées</th><th>Spontanées</th><th>Reports</th><th>Bilan</th></tr></thead><tbody>{rows.map((row) => <tr key={row.participant_code}>
      <td>{row.participant_code}</td><td>{row.planned_count}</td><td>{row.completed_as_planned_count}</td><td>{row.completed_adapted_count}</td><td>{row.cancelled_count}</td><td>{row.spontaneous_count}</td><td>{row.rescheduled_events_count}</td><td>{row.weekly_review_completed ? 'Oui' : 'Non'}</td>
    </tr>)}</tbody></table> : null}
  </section>;
}

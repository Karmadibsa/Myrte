import { useEffect, useState } from 'react';
import { getAdminStudyStatus } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';

type Row = { participant_code: string; action_type: string; due_at: string | null; status: string; completed_at: string | null };
export function StudyAdminPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { void (async () => {
    try {
      const result = await getAdminStudyStatus(supabase);
      if (result.error) setError(publicErrorMessage(result.error, 'administration'));
      else setRows((result.data ?? []) as Row[]);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'administration'));
    } finally {
      setLoading(false);
    }
  })(); }, []);
  return <section><h1>Étude</h1>{error ? <p role="alert">{error}</p> : null}{loading ? <p role="status">Chargement…</p> : null}
    {!loading && !error ? <table><thead><tr><th>Participant</th><th>Action</th><th>Échéance</th><th>Statut</th><th>Terminée</th></tr></thead><tbody>{rows.map((row, index) => <tr key={`${row.participant_code}-${row.action_type}-${index}`}>
      <td>{row.participant_code}</td><td>{row.action_type}</td><td>{row.due_at ? new Date(row.due_at).toLocaleString('fr-FR') : '—'}</td><td>{row.status}</td><td>{row.completed_at ? new Date(row.completed_at).toLocaleString('fr-FR') : '—'}</td>
    </tr>)}</tbody></table> : null}
  </section>;
}

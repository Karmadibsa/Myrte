import { useEffect, useState } from 'react';
import { getAdminH2Metrics } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';

type Row = {
  participant_code: string;
  accepted_friendships_count: number;
  close_friend_flags_count: number;
  encouragements_sent_count: number;
  encouragements_received_count: number;
  support_requests_sent_count: number;
  support_requests_received_count: number;
  support_requests_responded_count: number;
};
export function H2Page() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { void (async () => {
    try {
      const result = await getAdminH2Metrics(supabase);
      if (result.error) setError(publicErrorMessage(result.error, 'administration'));
      else setRows((result.data ?? []) as Row[]);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'administration'));
    } finally {
      setLoading(false);
    }
  })(); }, []);
  return <section><h1>H2 — soutien social</h1><p>Ces volumes décrivent l’usage ; ils ne constituent ni un score social ni une mesure de réussite.</p>
    {error ? <p role="alert">{error}</p> : null}{loading ? <p role="status">Chargement…</p> : null}
    {!loading && !error ? <table><thead><tr><th>Participant</th><th>Amis</th><th>Amis proches</th><th>Encouragements envoyés</th><th>Reçus</th><th>Demandes envoyées</th><th>Reçues</th><th>Répondues</th></tr></thead><tbody>{rows.map((row) => <tr key={row.participant_code}>
      <td>{row.participant_code}</td><td>{row.accepted_friendships_count}</td><td>{row.close_friend_flags_count}</td><td>{row.encouragements_sent_count}</td><td>{row.encouragements_received_count}</td><td>{row.support_requests_sent_count}</td><td>{row.support_requests_received_count}</td><td>{row.support_requests_responded_count}</td>
    </tr>)}</tbody></table> : null}
  </section>;
}

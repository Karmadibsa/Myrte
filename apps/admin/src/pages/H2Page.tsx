import { useCallback } from 'react';
import { getAdminH2Metrics } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminRows } from '../auth/admin-read-payload';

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
  const load = useCallback(async (): Promise<Row[]> => {
    const result = await getAdminH2Metrics(supabase);
    if (result.error) throw result.error;
    return requireAdminRows<Row>(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load);

  return (
    <section>
      <h1>H2 — soutien social</h1>
      <p>
        Ces volumes décrivent l’usage ; ils ne constituent ni un score social ni une mesure de
        réussite.
      </p>
      {phase === 'loading' ? <p role="status">Chargement…</p> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de lire les données de soutien social.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data?.length === 0 ? <p>Aucune donnée pour cette analyse.</p> : null}
      {phase === 'ready' && data && data.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Participant</th>
              <th>Amis</th>
              <th>Amis proches</th>
              <th>Encouragements envoyés</th>
              <th>Reçus</th>
              <th>Demandes envoyées</th>
              <th>Reçues</th>
              <th>Répondues</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.participant_code}>
                <td>{row.participant_code}</td>
                <td>{row.accepted_friendships_count}</td>
                <td>{row.close_friend_flags_count}</td>
                <td>{row.encouragements_sent_count}</td>
                <td>{row.encouragements_received_count}</td>
                <td>{row.support_requests_sent_count}</td>
                <td>{row.support_requests_received_count}</td>
                <td>{row.support_requests_responded_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

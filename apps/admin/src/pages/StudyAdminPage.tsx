import { useCallback } from 'react';
import { getAdminStudyStatus } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminRows } from '../auth/admin-read-payload';

type Row = {
  participant_code: string;
  action_type: string;
  due_at: string | null;
  status: string;
  completed_at: string | null;
};

export function StudyAdminPage() {
  const load = useCallback(async (): Promise<Row[]> => {
    const result = await getAdminStudyStatus(supabase);
    if (result.error) throw result.error;
    return requireAdminRows<Row>(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load);

  return (
    <section>
      <h1>Étude</h1>
      {phase === 'loading' ? <p role="status">Chargement…</p> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de charger le suivi de l’étude.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data?.length === 0 ? <p>Aucune action de suivi enregistrée.</p> : null}
      {phase === 'ready' && data && data.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Participant</th>
              <th>Action</th>
              <th>Échéance</th>
              <th>Statut</th>
              <th>Terminée</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr key={`${row.participant_code}-${row.action_type}-${index}`}>
                <td>{row.participant_code}</td>
                <td>{row.action_type}</td>
                <td>{row.due_at ? new Date(row.due_at).toLocaleString('fr-FR') : '—'}</td>
                <td>{row.status}</td>
                <td>
                  {row.completed_at ? new Date(row.completed_at).toLocaleString('fr-FR') : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

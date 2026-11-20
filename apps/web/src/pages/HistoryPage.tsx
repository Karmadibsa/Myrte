import { Link } from 'react-router';
import { getSessionHistory } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';
import { requireHistoryRows, type HistoryRow } from '../history/read-contract';

type Row = HistoryRow;

const resultLabels: Record<Row['result_status'], string> = {
  completed_as_planned: 'Réalisée comme prévu',
  completed_adapted: 'Réalisée avec adaptation',
  completed_spontaneous: 'Réalisée spontanément',
  cancelled: 'Annulée',
};

async function loadHistory(): Promise<Row[]> {
  const result = await getSessionHistory(supabase, 50);
  if (result.error) throw result.error;
  return requireHistoryRows(result.data);
}

const historyError = (cause: unknown) => publicErrorMessage(cause, 'history');

export function HistoryPage() {
  const { data: rows, phase, error, retry } = usePrivateRead(loadHistory, historyError);
  const loading = phase === 'loading';

  return (
    <section>
      <h1>Historique</h1>
      <p>
        Les séances à venir restent dans la semaine. Cet historique contient uniquement les séances
        déjà renseignées.
      </p>
      {loading ? <p role="status">Chargement de l’historique…</p> : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <p>
            L’historique n’a pas pu être vérifié. Cela ne signifie pas qu’aucune séance n’existe.
          </p>
          <button type="button" onClick={retry}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      {!loading && !error && rows?.length === 0 ? <p>Aucune séance enregistrée.</p> : null}
      {!loading && !error && rows && rows.length > 0 ? (
        <ul>
          {rows.map((row) => (
            <li key={row.session_id}>
              <p>
                <strong>{row.activity_label}</strong> —{' '}
                {new Date(`${row.display_date}T12:00:00`).toLocaleDateString('fr-FR')} —{' '}
                {resultLabels[row.result_status]}
              </p>
              {row.was_moved ? <p>Cette séance a été déplacée ou replanifiée.</p> : null}
              {row.duration_minutes || row.distance_meters ? (
                <p>
                  {row.duration_minutes ? `${row.duration_minutes} min` : ''}
                  {row.duration_minutes && row.distance_meters ? ' — ' : ''}
                  {row.distance_meters
                    ? `${(row.distance_meters / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} km`
                    : ''}
                </p>
              ) : null}
              {row.feeling_score !== null ? (
                <p>Ressenti après séance : {row.feeling_score}</p>
              ) : null}
              {row.reason_labels.length > 0 ? (
                <p>Raisons renseignées : {row.reason_labels.join(', ')}</p>
              ) : null}
              <Link to={`/seances/${row.session_id}`}>Voir la séance</Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

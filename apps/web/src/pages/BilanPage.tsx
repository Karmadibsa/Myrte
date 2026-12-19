import { Link } from 'react-router';
import { LoadingState } from '@myrte/ui';
import { getSessionHistory } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';
import { requireHistoryRows, type HistoryRow } from '../history/read-contract';
import { SessionFlowSankey } from '../trends/SessionFlowSankey';
import { WeeklyBars } from '../trends/WeeklyBars';
import { buildWeeklyBars } from '../trends/weekly-bars';

async function loadRows(): Promise<HistoryRow[]> {
  const result = await getSessionHistory(supabase, 100);
  if (result.error) throw result.error;
  return requireHistoryRows(result.data);
}
const rowsError = (cause: unknown) => publicErrorMessage(cause, 'history');

/** Vue d'ensemble du Bilan : du prévu au réel, puis semaine par semaine (CDC V2 §13). */
export function BilanPage() {
  const { data, phase, error, retry } = usePrivateRead(loadRows, rowsError);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <section aria-labelledby="bilan-title">
      <h1 id="bilan-title">Bilan</h1>
      <SessionFlowSankey />
      {phase === 'loading' ? <LoadingState label="Chargement des semaines…" /> : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <button type="button" onClick={retry}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      {data ? <WeeklyBars bars={buildWeeklyBars(data, today)} /> : null}
      <p>
        <Link to="/suivi/bilans">Bilans de la semaine</Link> ·{' '}
        <Link to="/suivi/tendances">Tendances</Link> ·{' '}
        <Link to="/suivi/historique">Historique</Link>
      </p>
    </section>
  );
}

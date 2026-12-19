import { useState } from 'react';
import { Link } from 'react-router';
import { LoadingState } from '@myrte/ui';
import { getSessionHistory } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';
import { requireHistoryRows, type HistoryRow } from '../history/read-contract';
import { SessionFlowSankey, type SankeyFilter } from '../trends/SessionFlowSankey';
import { sessionsForFlowNode } from '../trends/flow-filter';
import { CompanyCompare } from '../trends/CompanyCompare';
import { buildCompanyComparison } from '../trends/company-compare';
import { WeeklyBars } from '../trends/WeeklyBars';
import { buildWeeklyBars, todayInZone } from '../trends/weekly-bars';

async function loadRows(): Promise<HistoryRow[]> {
  const result = await getSessionHistory(supabase, 100);
  if (result.error) throw result.error;
  return requireHistoryRows(result.data);
}
const rowsError = (cause: unknown) => publicErrorMessage(cause, 'history');

const dayFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const formatDay = (iso: string) => dayFormat.format(new Date(`${iso}T12:00:00Z`));

/** Vue d'ensemble du Bilan : du prévu au réel, puis semaine par semaine (CDC V2 §13). */
export function BilanPage() {
  const { data, phase, error, retry } = usePrivateRead(loadRows, rowsError);
  const today = todayInZone();
  const [filter, setFilter] = useState<SankeyFilter>({ selectedId: null, days: 28 });
  const matching =
    data && filter.selectedId
      ? sessionsForFlowNode(data, filter.selectedId, filter.days, today)
      : undefined;
  return (
    <section aria-labelledby="bilan-title">
      <h1 id="bilan-title">Bilan</h1>
      <SessionFlowSankey onFilter={setFilter} />
      {filter.selectedId && data ? (
        <section
          className="bilan-filtered"
          aria-live="polite"
          aria-label="Séances de l’étape choisie"
        >
          {matching === null ? (
            <p className="muted">
              Cette étape ne se lit pas dans l’historique : elle concerne des séances encore à venir
              ou en cours.
            </p>
          ) : matching && matching.length === 0 ? (
            <p className="muted">Aucune séance de l’historique pour cette étape.</p>
          ) : (
            <ul className="raw-list bilan-sessions">
              {matching?.map((row) => (
                <li key={row.session_id}>
                  <span>{formatDay(row.display_date)}</span>
                  <strong>{row.activity_label}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
      {phase === 'loading' ? <LoadingState label="Chargement des semaines…" /> : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <button type="button" onClick={retry}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      {data && data.length < 3 ? (
        <p className="bilan-sparse muted" role="note">
          {data.length === 0 ? 'Aucune séance pour le moment.' : 'Encore peu de séances.'} Le bilan
          se dessine au fil des semaines : notez ou prévoyez une séance pour le voir s’étoffer.
        </p>
      ) : null}
      {data ? <WeeklyBars bars={buildWeeklyBars(data, today)} /> : null}
      {data ? <CompanyCompare comparison={buildCompanyComparison(data, 28, today)} /> : null}
      <p>
        <Link to="/suivi/bilans">Bilans de la semaine</Link> ·{' '}
        <Link to="/suivi/tendances">Tendances</Link> ·{' '}
        <Link to="/suivi/historique">Historique</Link>
      </p>
    </section>
  );
}

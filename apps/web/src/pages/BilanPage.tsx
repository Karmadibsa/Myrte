import { useState } from 'react';
import { LoadingState, SegmentedControl } from '@myrte/ui';
import { getMyBilanElevation, getMyBilanKpis, getSessionHistory } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { useNarrow } from '../lib/useNarrow';
import { usePrivateRead } from '../lib/usePrivateRead';
import { requireHistoryRows, type HistoryRow } from '../history/read-contract';
import {
  requireBilanKpis,
  requireElevation,
  type BilanKpis,
  type Elevation,
} from '../kpis/bilan-kpis';
import { KeyFigures } from '../kpis/KeyFigures';
import { ShareButton } from '../share/ShareButton';
import { SessionFlowSankey, type SankeyFilter } from '../trends/SessionFlowSankey';
import { sessionsForFlowNode } from '../trends/flow-filter';
import { CompanyCompare } from '../trends/CompanyCompare';
import { buildCompanyComparison } from '../trends/company-compare';
import { WeeklyBars } from '../trends/WeeklyBars';
import { buildWeeklyBars, todayInZone } from '../trends/weekly-bars';

type View = 'figures' | 'flow' | 'weeks' | 'company';

async function loadRows(): Promise<HistoryRow[]> {
  const result = await getSessionHistory(supabase, 100);
  if (result.error) throw result.error;
  return requireHistoryRows(result.data);
}
async function loadKpis(): Promise<{ kpis: BilanKpis; elevation: Elevation }> {
  const [kpis, elevation] = await Promise.all([
    getMyBilanKpis(supabase),
    getMyBilanElevation(supabase),
  ]);
  if (kpis.error) throw kpis.error;
  if (elevation.error) throw elevation.error;
  return { kpis: requireBilanKpis(kpis.data), elevation: requireElevation(elevation.data) };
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
  const figures = usePrivateRead(loadKpis, rowsError);
  const kpis = figures.data?.kpis;
  const today = todayInZone();
  const [filter, setFilter] = useState<SankeyFilter>({ selectedId: null, days: 28 });
  // Téléphone : une vue par écran. Ordinateur : tout côte à côte.
  const narrow = useNarrow();
  const [view, setView] = useState<View>('figures');
  const shows = (id: View) => !narrow || view === id;
  const matching =
    data && filter.selectedId
      ? sessionsForFlowNode(data, filter.selectedId, filter.days, today)
      : undefined;
  return (
    <section className="ak-page ak-bilan" aria-labelledby="bilan-title">
      <div className="ak-title-row">
        <h1 id="bilan-title" className="h1">
          Bilan
        </h1>
        {data && data.length > 0 ? <ShareButton rows={data} today={today} /> : null}
      </div>
      {narrow ? (
        <SegmentedControl<View>
          label="Vue du bilan"
          value={view}
          onChange={setView}
          options={[
            { id: 'figures', label: 'Chiffres' },
            { id: 'flow', label: 'Flux' },
            { id: 'weeks', label: 'Semaines' },
            { id: 'company', label: 'Avec qui' },
          ]}
        />
      ) : null}
      {shows('figures') ? (
        <>
          {figures.data ? <KeyFigures {...figures.data} /> : null}
          {figures.phase === 'loading' ? (
            <LoadingState label="Chargement de vos chiffres…" />
          ) : null}
          {figures.error ? (
            <div>
              <p role="alert">{figures.error}</p>
              <button type="button" onClick={figures.retry}>
                Recharger les chiffres
              </button>
            </div>
          ) : null}
        </>
      ) : null}
      <div className="ak-bilan-flow" hidden={!shows('flow')}>
        <SessionFlowSankey onFilter={setFilter} />
        {filter.selectedId && data ? (
          <section
            className="bilan-filtered"
            aria-live="polite"
            aria-label="Séances de l’étape choisie"
          >
            {matching === null ? (
              <p className="muted">
                Cette étape ne se lit pas dans l’historique : elle concerne des séances encore à
                venir ou en cours.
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
      </div>
      {phase === 'loading' && shows('weeks') ? (
        <LoadingState label="Chargement des semaines…" />
      ) : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <button type="button" onClick={retry}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      {data && data.length > 0 && data.length < 3 ? (
        <p className="bilan-sparse muted" role="note">
          Encore peu de séances. Le bilan se dessine au fil des semaines : notez ou prévoyez une
          séance pour le voir s’étoffer.
        </p>
      ) : null}
      {data && data.length > 0 && (shows('weeks') || shows('company')) ? (
        <div className="ak-bilan-pair" key={narrow ? view : 'pair'}>
          {shows('weeks') ? (
            <WeeklyBars
              bars={buildWeeklyBars(data, today)}
              targets={new Map(kpis?.weeks.map((week) => [week.week_start, week.target]))}
            />
          ) : null}
          {shows('company') ? (
            <CompanyCompare comparison={buildCompanyComparison(data, 28, today, kpis?.company)} />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

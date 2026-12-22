import { useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { flip, LoadingState, SegmentedControl, StatusMark, XIcon, type MarkState } from '@myrte/ui';
import { isDoneResult } from '@myrte/domain';
import { Link } from '../app/Link';
import { getSessionHistory, setMySessionCompany, type SessionCompany } from '@myrte/database';
import { distanceText } from '../lib/distance';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';
import { CompanyPills, companyOptions } from '../session/CompanyPills';
import { HISTORY_PAGE, historyWeeks } from '../history/weeks';
import { requireHistoryRows, type HistoryRow } from '../history/read-contract';

type Row = HistoryRow;

type ResultFilter = 'all' | 'done' | 'adapted' | 'cancelled';

const resultFilterLabel: Record<Exclude<ResultFilter, 'all'>, string> = {
  done: 'Réalisées',
  adapted: 'Adaptées',
  cancelled: 'Non faites',
};

const resultFilterOptions = [
  { id: 'all', label: 'Toutes' },
  { id: 'done', label: 'Réalisées' },
  { id: 'adapted', label: 'Adaptées' },
  { id: 'cancelled', label: 'Non faites' },
] as const;

const weekFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const dayFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

const resultLabels: Record<Row['result_status'], string> = {
  completed_as_planned: 'Comme prévu',
  completed_plus: 'Plus que prévu',
  completed_adapted: 'Adaptée',
  completed_spontaneous: 'Spontanée',
  rest_decision: 'Repos choisi',
  cancelled: 'Annulée',
};

const resultMark: Record<Row['result_status'], MarkState> = {
  completed_as_planned: 'done',
  completed_plus: 'done',
  completed_adapted: 'adapted',
  completed_spontaneous: 'done',
  rest_decision: 'rest',
  cancelled: 'cancelled',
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
  const [result, setResult] = useState<ResultFilter>('all');
  const [activity, setActivity] = useState<string>('');
  // « Avec qui ? » : la valeur choisie s'affiche tout de suite, le serveur confirme ensuite.
  const [companyOverrides, setCompanyOverrides] = useState<Record<string, SessionCompany>>({});
  const [companyOpen, setCompanyOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(HISTORY_PAGE);
  const [companyError, setCompanyError] = useState<string | null>(null);
  const [companySaving, setCompanySaving] = useState(false);
  async function chooseCompany(sessionId: string, company: SessionCompany) {
    if (companySaving) return;
    setCompanySaving(true);
    setCompanyError(null);
    setCompanyOverrides((prev) => ({ ...prev, [sessionId]: company }));
    try {
      const result = await setMySessionCompany(supabase, sessionId, company);
      if (result.error) throw result.error;
    } catch (cause) {
      setCompanyOverrides((prev) => {
        const { [sessionId]: _dropped, ...rest } = prev;
        return rest;
      });
      setCompanyError(publicErrorMessage(cause, 'history'));
    } finally {
      setCompanySaving(false);
    }
  }
  const listRef = useRef<HTMLDivElement>(null);
  // Les séances restantes glissent vers leur nouvelle place au lieu de sauter (FLIP).
  const animate = (change: () => void) => {
    const list = listRef.current;
    if (!list) return change();
    flip(list, () => flushSync(change));
  };
  const changeResult = (value: ResultFilter) => animate(() => setResult(value));
  const changeActivity = (value: string) => animate(() => setActivity(value));
  const clearFilters = () =>
    animate(() => {
      setResult('all');
      setActivity('');
    });

  const activities = useMemo(
    () => Array.from(new Set((rows ?? []).map((row) => row.activity_label))).sort(),
    [rows],
  );
  const shown = useMemo(
    () =>
      (rows ?? []).filter(
        (row) =>
          (result === 'all' ||
            (result === 'adapted'
              ? row.result_status === 'completed_adapted'
              : (result === 'cancelled') === !isDoneResult(row.result_status))) &&
          (activity === '' || row.activity_label === activity),
      ),
    [rows, result, activity],
  );
  const { weeks, hidden } = useMemo(() => historyWeeks(shown, limit), [shown, limit]);
  const filtered = result !== 'all' || activity !== '';

  return (
    <section className="ak-page ak-history">
      <header className="ak-head">
        <h1 className="h1">Historique</h1>
        <p className="lead">Les séances déjà renseignées, la plus récente en premier.</p>
      </header>
      {loading ? <LoadingState label="Chargement de l’historique…" /> : null}
      {error ? (
        <div className="ak-stack">
          <p role="alert">{error}</p>
          <p>Vos séances ne sont pas perdues.</p>
          <button type="button" className="btn soft" onClick={retry}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      {!loading && !error && rows?.length === 0 ? (
        <div className="ak-card ak-empty">
          <h2 className="h2">Aucune séance enregistrée.</h2>
          <p className="muted">
            Une séance arrive ici dès que vous dites comment elle s’est passée.
          </p>
          <Link className="btn now big" to="/seances/spontanee">
            Noter une activité déjà réalisée
          </Link>
        </div>
      ) : null}
      {!loading && !error && rows && rows.length > 0 ? (
        <div className="filters">
          <SegmentedControl
            label="Afficher"
            options={resultFilterOptions}
            value={result}
            onChange={changeResult}
          />
          {activities.length > 1 ? (
            <div className="filters-activity">
              <select
                aria-label="Activité"
                value={activity}
                onChange={(event) => changeActivity(event.target.value)}
              >
                <option value="">Toutes les activités</option>
                {activities.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="filters-state">
            <p role="status" className="filters-count">
              {shown.length} séance{shown.length > 1 ? 's' : ''}
              {filtered ? ` sur ${rows.length}` : ''}
            </p>
            {filtered ? (
              <ul className="filters-chips raw-list" aria-label="Filtres actifs">
                {result !== 'all' ? (
                  <li>
                    <button
                      type="button"
                      className="filter-chip"
                      aria-label={`Retirer le filtre ${resultFilterLabel[result]}`}
                      onClick={() => changeResult('all')}
                    >
                      {resultFilterLabel[result]}
                      <XIcon size={14} />
                    </button>
                  </li>
                ) : null}
                {activity !== '' ? (
                  <li>
                    <button
                      type="button"
                      className="filter-chip"
                      aria-label={`Retirer le filtre ${activity}`}
                      onClick={() => changeActivity('')}
                    >
                      {activity}
                      <XIcon size={14} />
                    </button>
                  </li>
                ) : null}
                <li>
                  <button type="button" className="filter-clear" onClick={clearFilters}>
                    Tout effacer
                  </button>
                </li>
              </ul>
            ) : null}
          </div>
          {filtered && shown.length === 0 ? (
            <p>Aucune séance ne correspond à ces filtres. Retirez-en un pour en voir davantage.</p>
          ) : null}
        </div>
      ) : null}
      {companyError ? <p role="alert">{companyError}</p> : null}
      {!loading && !error && rows && shown.length > 0 ? (
        <div ref={listRef} className="ak-weeks">
          {weeks.map((week) => (
            <section key={week.start} data-flip aria-labelledby={`semaine-${week.start}`}>
              <h2 id={`semaine-${week.start}`}>
                Semaine du {weekFormat.format(new Date(`${week.start}T12:00:00Z`))}
              </h2>
              <ul className="ak-list">
                {week.rows.map((row) => {
                  const company = companyOverrides[row.session_id] ?? row.company;
                  const companyLabel = companyOptions.find(
                    (option) => option.id === company,
                  )?.label;
                  const open = companyOpen === row.session_id;
                  const measures = [
                    row.duration_minutes ? `${row.duration_minutes} min` : null,
                    row.distance_meters
                      ? distanceText(row.distance_meters, row.activity_label)
                      : null,
                    row.feeling_score !== null
                      ? `ressenti ${row.feeling_score > 0 ? '+' : ''}${row.feeling_score}`
                      : null,
                  ].filter(Boolean);
                  return (
                    <li key={row.session_id}>
                      <Link
                        className="ak-row"
                        to={`/seances/${row.session_id}`}
                        state={{ from: { to: '/suivi/historique', label: 'l’historique' } }}
                      >
                        <StatusMark state={resultMark[row.result_status]} />
                        <span>
                          <strong>{row.activity_label}</strong>
                          {measures.length > 0 ? <small>{measures.join(' · ')}</small> : null}
                          <small>
                            {dayFormat.format(new Date(`${row.display_date}T12:00:00Z`))} ·{' '}
                            {resultLabels[row.result_status]}
                            {row.was_moved ? ' · déplacée avant' : ''}
                          </small>
                          {row.reason_labels.length > 0 ? (
                            <small>{row.reason_labels.join(', ')}</small>
                          ) : null}
                        </span>
                      </Link>
                      {isDoneResult(row.result_status) ? (
                        <button
                          type="button"
                          className="ak-with"
                          aria-expanded={open}
                          aria-label={`Avec qui ? ${row.activity_label}${companyLabel ? ` : ${companyLabel}` : ''}`}
                          onClick={() => setCompanyOpen(open ? null : row.session_id)}
                        >
                          {companyLabel ?? 'Avec qui ?'}
                        </button>
                      ) : null}
                      {open ? (
                        <CompanyPills
                          label={`Avec qui ? ${row.activity_label}`}
                          value={company}
                          disabled={companySaving}
                          onChoose={(value) => void chooseCompany(row.session_id, value)}
                        />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {hidden > 0 ? (
            <button
              type="button"
              className="btn soft big"
              onClick={() => animate(() => setLimit((n) => n + HISTORY_PAGE))}
            >
              Voir plus ({hidden} séance{hidden > 1 ? 's' : ''})
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

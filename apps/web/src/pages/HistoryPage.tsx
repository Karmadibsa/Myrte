import { useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { flip, LoadingState, SegmentedControl, XIcon } from '@myrte/ui';
import { Link } from 'react-router';
import { getSessionHistory, setMySessionCompany, type SessionCompany } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';
import { CompanyPills } from '../session/CompanyPills';
import { requireHistoryRows, type HistoryRow } from '../history/read-contract';

type Row = HistoryRow;

type ResultFilter = 'all' | 'done' | 'adapted' | 'cancelled';

const resultFilterLabel: Record<Exclude<ResultFilter, 'all'>, string> = {
  done: 'Réalisées',
  adapted: 'Adaptées',
  cancelled: 'Annulées',
};

const resultFilterOptions = [
  { id: 'all', label: 'Toutes' },
  { id: 'done', label: 'Réalisées' },
  { id: 'adapted', label: 'Adaptées' },
  { id: 'cancelled', label: 'Annulées' },
] as const;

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
  const [result, setResult] = useState<ResultFilter>('all');
  const [activity, setActivity] = useState<string>('');
  // « Avec qui ? » : la valeur choisie s'affiche tout de suite, le serveur confirme ensuite.
  const [companyOverrides, setCompanyOverrides] = useState<Record<string, SessionCompany>>({});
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
  const listRef = useRef<HTMLUListElement>(null);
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
              : (result === 'cancelled') === (row.result_status === 'cancelled'))) &&
          (activity === '' || row.activity_label === activity),
      ),
    [rows, result, activity],
  );
  const filtered = result !== 'all' || activity !== '';

  return (
    <section>
      <h1>Historique</h1>
      <p>
        Les séances à venir restent dans la semaine. Cet historique contient uniquement les séances
        déjà renseignées.
      </p>
      {loading ? <LoadingState label="Chargement de l’historique…" /> : null}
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
        <div className="filters">
          <SegmentedControl
            label="Afficher"
            options={resultFilterOptions}
            value={result}
            onChange={changeResult}
          />
          {activities.length > 1 ? (
            <label className="filters-activity">
              Activité
              <select value={activity} onChange={(event) => changeActivity(event.target.value)}>
                <option value="">Toutes les activités</option>
                {activities.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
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
        <ul ref={listRef}>
          {shown.map((row) => (
            <li key={row.session_id} data-flip>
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
              {row.result_status !== 'cancelled' ? (
                <CompanyPills
                  label={`Avec qui ? ${row.activity_label}`}
                  value={companyOverrides[row.session_id] ?? row.company}
                  disabled={companySaving}
                  onChoose={(company) => void chooseCompany(row.session_id, company)}
                />
              ) : null}
              <Link
                to={`/seances/${row.session_id}`}
                state={{ from: { to: '/suivi/historique', label: 'l’historique' } }}
              >
                Voir la séance
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

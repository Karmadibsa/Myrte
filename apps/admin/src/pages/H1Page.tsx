import { useCallback, useState } from 'react';
import {
  getAdminH1Classification,
  getAdminH1WeeklyMetrics,
  type AdminH1Category,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminRows } from '../auth/admin-read-payload';
import { mondayForH1Date } from './h1-week-start';
import { FilterPills } from './FilterPills';
import { applyFilter, toggleInSet } from './admin-filter';

type Row = {
  participant_code: string;
  planned_count: number;
  completed_as_planned_count: number;
  completed_adapted_count: number;
  cancelled_count: number;
  spontaneous_count: number;
  rescheduled_events_count: number;
  weekly_review_completed: boolean;
};

function currentMonday() {
  const value = new Date();
  const day = value.getDay() || 7;
  value.setDate(value.getDate() - day + 1);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

import { H1_CATEGORY_LABEL, H1_VERDICT_LABEL, h1ReasonFr, parseH1 } from './admin-research-view';

function H1Classification() {
  const load = useCallback(async () => {
    const result = await getAdminH1Classification(supabase);
    if (result.error) throw result.error;
    return parseH1(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'h1-classification');
  const [categories, setCategories] = useState<ReadonlySet<AdminH1Category>>(new Set());
  return (
    <section aria-labelledby="h1-class-title">
      <h2 id="h1-class-title">Classement à J28</h2>
      {phase === 'loading' ? <p role="status">Chargement…</p> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de charger le classement.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data ? (
        <>
          <p>
            <strong>{H1_VERDICT_LABEL[data.verdict]}</strong> — {data.evaluable} cas évaluable(s) ;
            H1 est soutenue si au moins 5 cas sont évaluables et que plus de la moitié sont
            favorables.
          </p>
          <FilterPills
            legend="Filtrer par catégorie"
            options={(Object.keys(H1_CATEGORY_LABEL) as AdminH1Category[]).map((key) => ({
              value: key,
              label: H1_CATEGORY_LABEL[key],
              count: data.counts[key] ?? 0,
            }))}
            selected={categories}
            onToggle={(v) => setCategories((cur) => toggleInSet(cur, v))}
            onClear={() => setCategories(new Set())}
          />
          {data.participants.length === 0 ? (
            <p>Aucun participant à classer pour l’instant.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Participant</th>
                  <th>Catégorie</th>
                  <th>Pourquoi</th>
                </tr>
              </thead>
              <tbody>
                {applyFilter(data.participants, categories, (p) => p.category).map((p) => (
                  <tr key={p.participant_code}>
                    <td>{p.participant_code}</td>
                    <td>{H1_CATEGORY_LABEL[p.category]}</td>
                    <td>{h1ReasonFr(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      ) : null}
    </section>
  );
}

export function H1Page() {
  const [weekStart, setWeekStart] = useState(currentMonday);
  const load = useCallback(async (): Promise<Row[]> => {
    if (!weekStart || mondayForH1Date(weekStart) !== weekStart) {
      throw new Error('admin_week_start_required');
    }
    const result = await getAdminH1WeeklyMetrics(supabase, weekStart);
    if (result.error) throw result.error;
    return requireAdminRows<Row>(result.data);
  }, [weekStart]);

  // The query key is checked synchronously during render. An old week's rows
  // never appear below a newly selected date, including before useEffect runs.
  const { phase, data, error, retry } = useAdminRead(load, `h1:${weekStart}`);

  return (
    <section>
      <h1>H1 — prévu / réel / ajustements</h1>
      <label>
        Semaine commençant le lundi{' '}
        <input
          type="date"
          value={weekStart}
          onChange={(event) => setWeekStart(mondayForH1Date(event.target.value) ?? '')}
        />
      </label>
      {phase === 'loading' ? <p role="status">Chargement…</p> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de charger les données de la semaine.'}</p>
          <button type="button" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data?.length === 0 ? <p>Aucune donnée pour cette semaine.</p> : null}
      {phase === 'ready' && data && data.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Participant</th>
              <th>Prévues</th>
              <th>Comme prévu</th>
              <th>Adaptées</th>
              <th>Annulées</th>
              <th>Spontanées</th>
              <th>Reports</th>
              <th>Bilan</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.participant_code}>
                <td>{row.participant_code}</td>
                <td>{row.planned_count}</td>
                <td>{row.completed_as_planned_count}</td>
                <td>{row.completed_adapted_count}</td>
                <td>{row.cancelled_count}</td>
                <td>{row.spontaneous_count}</td>
                <td>{row.rescheduled_events_count}</td>
                <td>{row.weekly_review_completed ? 'Oui' : 'Non'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <H1Classification />
    </section>
  );
}

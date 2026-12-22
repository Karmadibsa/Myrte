import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import {
  getAdminH1Classification,
  getAdminH1WeeklyMetrics,
  type AdminH1Category,
} from '@myrte/database';
import { ChevronLeftIcon, ChevronRightIcon } from '@myrte/ui';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminRows } from '../auth/admin-read-payload';
import { Page, ReadState, TableWrap } from '../ui/Page';
import { Badge } from '../ui/StatusBits';
import { StackedBar } from '../ui/Bars';
import { mondayForH1Date, shiftH1Week } from './h1-week-start';
import { FilterPills } from './FilterPills';
import { applyFilter, toggleInSet } from './admin-filter';
import { joinFr } from './admin-followup-view';
import {
  H1_CATEGORY_LABEL,
  H1_CATEGORY_ORDER,
  H1_CATEGORY_TONE,
  H1_REQUIRED,
  H1_VERDICT_LABEL,
  h1ReasonFr,
  h1Reading,
  parseH1,
} from './admin-research-view';

type WeekRow = {
  participant_code: string;
  planned_count: number;
  completed_as_planned_count: number;
  completed_plus_count: number;
  completed_adapted_count: number;
  rest_decision_count: number;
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

function H1Classification() {
  const load = useCallback(async () => {
    const result = await getAdminH1Classification(supabase);
    if (result.error) throw result.error;
    return parseH1(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'h1-classification');
  const [categories, setCategories] = useState<ReadonlySet<AdminH1Category>>(new Set());

  if (phase !== 'ready' || !data) {
    return (
      <section aria-label="Résultat H1">
        <ReadState
          phase={phase}
          error={error}
          onRetry={retry}
          loading="Chargement du classement…"
          failed="Impossible de charger le classement."
          lines={5}
        />
      </section>
    );
  }

  const reading = h1Reading(data);
  const pending = data.participants.filter((p) => p.category === 'pending');
  // Les personnes en cours n'ont encore rien à expliquer : une phrase suffit, sauf si on les filtre.
  const listed = applyFilter(data.participants, categories, (p) => p.category)
    .filter((p) => p.category !== 'pending' || categories.has('pending'))
    .sort(
      (a, b) =>
        H1_CATEGORY_ORDER.indexOf(a.category) - H1_CATEGORY_ORDER.indexOf(b.category) ||
        a.participant_code.localeCompare(b.participant_code),
    );
  const score = (value: number | null, max: number) => (value === null ? '—' : `${value} / ${max}`);

  return (
    <>
      <section aria-labelledby="h1-verdict-title" className="verdict">
        <div className="verdict-text">
          <h2 id="h1-verdict-title" className="verdict-title">
            {H1_VERDICT_LABEL[data.verdict]}
          </h2>
          <p>
            {reading.missingCases > 0
              ? `${reading.evaluable} cas évaluables sur ${H1_REQUIRED} requis : il en manque ${reading.missingCases}.`
              : `${reading.favorable} cas ${reading.favorable > 1 ? 'favorables' : 'favorable'} sur ${reading.evaluable} évaluables. Il en faudrait au moins ${reading.majority}.`}
          </p>
          {reading.provisional ? (
            <p>
              <strong>Résultat provisoire</strong>&nbsp;: {reading.pending}{' '}
              {reading.pending > 1 ? 'personnes n’ont pas clos leur' : 'personne n’a pas clos son'}{' '}
              bilan J28.
            </p>
          ) : null}
        </div>
        <div className="verdict-chart">
          <StackedBar
            size="lg"
            label="Cas évaluables"
            segments={(['favorable', 'mixed', 'unfavorable'] as const).map((key) => ({
              key,
              label: H1_CATEGORY_LABEL[key],
              value: data.counts[key] ?? 0,
              tone: H1_CATEGORY_TONE[key],
            }))}
          />
          <ul className="legend">
            {(['favorable', 'mixed', 'unfavorable'] as const).map((key) => (
              <li key={key}>
                <span className={`dot tone-${H1_CATEGORY_TONE[key]}`} aria-hidden="true" />
                {H1_CATEGORY_LABEL[key]} <strong>{data.counts[key] ?? 0}</strong>
              </li>
            ))}
          </ul>
        </div>
        <details className="verdict-rule">
          <summary>Comment H1 est décidée</summary>
          <p>
            À partir de {H1_REQUIRED} cas évaluables, H1 est soutenue si plus de la moitié sont
            favorables, et non soutenue si les cas défavorables sont au moins aussi nombreux que les
            favorables. Sinon, elle n’est pas tranchée.
          </p>
          <p>
            Un cas est favorable avec un imprévu, un ajustement tracé (adaptée, décalée, repos
            choisi ou Plan B), un retour positif (C2a d’au moins 4, D2 « adaptée » ou D3 « oui »),
            une charge de saisie (C1) de 3 au plus et aucun retour négatif. Il est défavorable avec
            un imprévu sans ajustement et un retour négatif (C2a de 2 au plus ou D1 sous 5), ou avec
            un arrêt lié à la charge de saisie, sans aucun retour positif. Les autres dossiers
            évaluables sont mixtes.
          </p>
        </details>
      </section>

      <section aria-labelledby="h1-class-title">
        <h2 id="h1-class-title">Qui est classé où, et pourquoi</h2>
        {data.participants.length === 0 ? (
          <p>Aucun participant à classer pour l’instant.</p>
        ) : (
          <>
            <FilterPills
              legend="Filtrer par catégorie"
              options={H1_CATEGORY_ORDER.map((key) => ({
                value: key,
                label: H1_CATEGORY_LABEL[key],
                count: data.counts[key] ?? 0,
              }))}
              selected={categories}
              onToggle={(v) => setCategories((cur) => toggleInSet(cur, v))}
              onClear={() => setCategories(new Set())}
            />
            {listed.length > 0 ? (
              <TableWrap label="Classement H1 par participant">
                <table className="fit-phone">
                  <thead>
                    <tr>
                      <th scope="col">Code</th>
                      <th scope="col">Catégorie et raison</th>
                      <th scope="col" className="num wide-only">
                        Utilité C2a
                      </th>
                      <th scope="col" className="num wide-only">
                        Charge C1
                      </th>
                      <th scope="col" className="num wide-only">
                        Note D1
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {listed.map((p) => (
                      <tr key={p.participant_code}>
                        <th scope="row">
                          <Link
                            to={`/participants/${encodeURIComponent(p.participant_code)}`}
                            viewTransition
                          >
                            {p.participant_code}
                          </Link>
                        </th>
                        <td>
                          <span className="inline-row">
                            <Badge tone={H1_CATEGORY_TONE[p.category]}>
                              {H1_CATEGORY_LABEL[p.category]}
                            </Badge>
                            <span>{h1ReasonFr(p)}</span>
                          </span>
                        </td>
                        <td className="num wide-only">{score(p.c2a, 5)}</td>
                        <td className="num wide-only">{score(p.c1, 5)}</td>
                        <td className="num wide-only">{score(p.d1, 10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            ) : null}
            {listed.length === 0 && categories.size > 0 ? (
              <p>Personne dans cette catégorie pour l’instant.</p>
            ) : null}
            {pending.length > 0 && categories.size === 0 ? (
              <p className="fine">
                Encore en cours, bilan J28 pas encore clos :{' '}
                {joinFr(pending.map((p) => p.participant_code))}.
              </p>
            ) : null}
            {data.withdrawn > 0 ? (
              <p className="fine">
                {data.withdrawn}{' '}
                {data.withdrawn > 1
                  ? 'personnes retirées de l’étude, comptées à part.'
                  : 'personne retirée de l’étude, comptée à part.'}
              </p>
            ) : null}
          </>
        )}
      </section>
    </>
  );
}

function weekSegments(row: WeekRow) {
  return [
    {
      key: 'planned',
      label: 'Comme prévu ou plus',
      value: row.completed_as_planned_count + row.completed_plus_count,
      tone: 'done' as const,
    },
    {
      key: 'adapted',
      label: 'Adaptées',
      value: row.completed_adapted_count,
      tone: 'adapted' as const,
    },
    { key: 'rest', label: 'Repos choisi', value: row.rest_decision_count, tone: 'rest' as const },
    { key: 'cancelled', label: 'Annulées', value: row.cancelled_count, tone: 'cancelled' as const },
  ];
}

function H1Week() {
  const thisMonday = currentMonday();
  const [weekStart, setWeekStart] = useState(thisMonday);
  const load = useCallback(async (): Promise<WeekRow[]> => {
    if (!weekStart || mondayForH1Date(weekStart) !== weekStart) {
      throw new Error('admin_week_start_required');
    }
    const result = await getAdminH1WeeklyMetrics(supabase, weekStart);
    if (result.error) throw result.error;
    return requireAdminRows<WeekRow>(result.data);
  }, [weekStart]);

  // The query key is checked synchronously during render. An old week's rows
  // never appear below a newly selected date, including before useEffect runs.
  const { phase, data, error, retry } = useAdminRead(load, `h1:${weekStart}`);
  const largest = Math.max(1, ...(data ?? []).map((row) => row.planned_count));

  return (
    <section aria-labelledby="h1-week-title">
      <div className="section-head">
        <h2 id="h1-week-title">Semaine par semaine</h2>
        <div className="week-picker">
          <button
            type="button"
            className="iconbtn"
            aria-label="Semaine précédente"
            disabled={!weekStart}
            onClick={() => setWeekStart(shiftH1Week(weekStart, -1))}
          >
            <ChevronLeftIcon className="ic" size={18} />
          </button>
          <label>
            <span className="sr-only">Semaine commençant le lundi</span>
            <input
              type="date"
              value={weekStart}
              onChange={(event) => setWeekStart(mondayForH1Date(event.target.value) ?? '')}
            />
          </label>
          <button
            type="button"
            className="iconbtn"
            aria-label="Semaine suivante"
            disabled={!weekStart || weekStart >= thisMonday}
            onClick={() => setWeekStart(shiftH1Week(weekStart, 1))}
          >
            <ChevronRightIcon className="ic" size={18} />
          </button>
        </div>
      </div>
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement de la semaine…"
        failed="Impossible de charger les données de la semaine."
        lines={5}
      />
      {phase === 'ready' && data?.length === 0 ? (
        <p>Aucune séance suivie cette semaine-là. Essayez une autre semaine.</p>
      ) : null}
      {phase === 'ready' && data && data.length > 0 ? (
        <>
          <ul className="legend">
            <li>
              <span className="dot tone-done" aria-hidden="true" /> Comme prévu ou plus
            </li>
            <li>
              <span className="dot tone-adapted" aria-hidden="true" /> Adaptées
            </li>
            <li>
              <span className="dot tone-rest" aria-hidden="true" /> Repos choisi
            </li>
            <li>
              <span className="dot tone-cancelled" aria-hidden="true" /> Annulées
            </li>
          </ul>
          <TableWrap label="Séances de la semaine par participant">
            <table className="fit-phone">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col" className="bar-col">
                    Séances
                  </th>
                  <th scope="col" className="num">
                    Prévues
                  </th>
                  <th scope="col" className="num wide-only">
                    Comme prévu
                  </th>
                  <th scope="col" className="num wide-only">
                    Fait plus
                  </th>
                  <th scope="col" className="num wide-only">
                    Adaptées
                  </th>
                  <th scope="col" className="num wide-only">
                    Repos
                  </th>
                  <th scope="col" className="num wide-only">
                    Annulées
                  </th>
                  <th scope="col" className="num wide-only">
                    Reports
                  </th>
                  <th scope="col" className="num wide-only">
                    Spontanées
                  </th>
                  <th scope="col">Bilan</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr key={row.participant_code}>
                    <th scope="row">
                      <Link
                        to={`/participants/${encodeURIComponent(row.participant_code)}`}
                        viewTransition
                      >
                        {row.participant_code}
                      </Link>
                    </th>
                    <td className="bar-col">
                      <StackedBar size="sm" segments={weekSegments(row)} total={largest} />
                    </td>
                    <td className="num">{row.planned_count}</td>
                    <td className="num wide-only">{row.completed_as_planned_count}</td>
                    <td className="num wide-only">{row.completed_plus_count}</td>
                    <td className="num wide-only">{row.completed_adapted_count}</td>
                    <td className="num wide-only">{row.rest_decision_count}</td>
                    <td className="num wide-only">{row.cancelled_count}</td>
                    <td className="num wide-only">{row.rescheduled_events_count}</td>
                    <td className="num wide-only">{row.spontaneous_count}</td>
                    <td>{row.weekly_review_completed ? 'Fait' : 'Non'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </>
      ) : null}
    </section>
  );
}

export function H1Page() {
  return (
    <Page
      id="h1-title"
      title="H1 · Imprévus et ajustements"
      lead="Face à un imprévu, ajuster sa séance aide-t-il à garder sa régularité ?"
    >
      <H1Classification />
      <H1Week />
    </Page>
  );
}

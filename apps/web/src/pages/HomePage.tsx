import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getHomeSummary } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { useAuth } from '../auth/AuthProvider';
import { currentHomeLoadState, type HomeLoadState } from '../home/load-state';

type HomeSummary = {
  today: string;
  planned_next: Array<{ id: string; planned_date: string | null; planned_time: string | null; planned_week_start: string | null }>;
  pending_results: Array<{ id: string; planned_date: string | null; planned_time: string | null }>;
  weekly_review_completed: boolean;
  latest_new_trend: null | {
    id: string;
    title: string;
    statement: string;
    numerator: number | null;
    denominator: number | null;
  };
  study_actions: Array<{ id: string; action_type: string; due_at: string | null; status: string }>;
};

function FlexibleStartLinks() {
  return (
    <section aria-labelledby="flexible-start-title">
      <h2 id="flexible-start-title">Commencer ou reprendre à votre rythme</h2>
      <p>Pas besoin de suivre un programme. Vous pouvez simplement garder une trace de ce que vous avez fait, ou poser une intention pour la semaine, sans choisir de jour ni d’heure.</p>
      <p><Link to="/seances/spontanee">Noter une activité déjà réalisée</Link></p>
      <p><Link to="/semaine?mode=souple">Prévoir une activité sans fixer de date</Link></p>
    </section>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<HomeLoadState<HomeSummary>>({
    userId: null, data: null, error: null, loading: true,
  });
  const [attempt, setAttempt] = useState(0);
  // A new account must never inherit the previous account's private summary
  // for even one React render while its own asynchronous request is starting.
  const { data, error, loading } = currentHomeLoadState(state, userId);

  useEffect(() => {
    let active = true;
    if (!userId) return () => { active = false; };
    setState({ userId, data: null, error: null, loading: true });

    void (async () => {
      let next: HomeLoadState<HomeSummary>;
      try {
        const result = await getHomeSummary(supabase);
        next = result.error || !result.data
          ? {
            userId, data: null,
            error: publicErrorMessage(result.error ?? new Error('home_summary_unavailable'), 'home'),
            loading: false,
          }
          : { userId, data: result.data as HomeSummary, error: null, loading: false };
      } catch (cause) {
        next = { userId, data: null, error: publicErrorMessage(cause, 'home'), loading: false };
      }
      if (active) setState(next);
    })();

    return () => { active = false; };
  }, [attempt, userId]);

  return (
    <section aria-labelledby="home-title">
      <h1 id="home-title">Accueil</h1>
      {loading ? <p role="status">Chargement de l’accueil…</p> : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <button type="button" onClick={() => setAttempt((value) => value + 1)}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}

      {!loading && !data ? (
        <>
          <p>Le résumé n’est pas disponible pour le moment. Les autres rubriques restent accessibles depuis la navigation.</p>
          <p>Vous pouvez toujours commencer par une action libre. Les informations de suivi n’ont pas été chargées ; ces raccourcis ne prétendent pas qu’une activité est absente ou terminée.</p>
          <FlexibleStartLinks />
        </>
      ) : null}

      {data ? (
        <>
          <h2>À faire</h2>
          {data.pending_results.length === 0 && data.weekly_review_completed && data.study_actions.length === 0
            ? <p>Rien de particulier à renseigner pour le moment.</p>
            : (
              <ul>
                {data.pending_results.map((session) => (
                  <li key={session.id}>
                    <Link to={`/seances/${session.id}`}>Renseigner la séance du {session.planned_date}</Link>
                  </li>
                ))}
                {!data.weekly_review_completed
                  ? <li><Link to="/suivi/bilans">Faire le bilan de la semaine</Link></li>
                  : null}
                {data.study_actions.map((action) => (
                  <li key={action.id}>
                    <Link to="/etude">Action Étude : {action.action_type}
                      {action.due_at ? ` — ${new Date(action.due_at).toLocaleDateString('fr-FR')}` : ''}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

          <h2>Prévu prochainement</h2>
          {data.planned_next.length === 0
            ? <p>Aucune séance prévue dans les prochains jours.</p>
            : (
              <ul>
                {data.planned_next.map((session) => (
                  <li key={session.id}>
                    <Link to={`/seances/${session.id}`}>
                      {session.planned_date ?? session.planned_week_start} {session.planned_time ?? ''}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

          {data.planned_next.length === 0 && data.pending_results.length === 0
            ? <FlexibleStartLinks />
            : null}

          {data.latest_new_trend ? (
            <section aria-labelledby="trend-home">
              <h2 id="trend-home">Un constat à regarder</h2>
              <p>{data.latest_new_trend.statement}</p>
              <Link to="/suivi/tendances">Voir sur quoi cela repose</Link>
            </section>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

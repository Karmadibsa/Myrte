import { formatPlanned, formatPlannedWeek } from '../lib/format-planned';
import { Link } from 'react-router';
import { AnimatedNumber, LoadingState } from '@myrte/ui';
import { HomePlanBCard } from '../home/HomePlanBCard';
import { NotificationNudgeCard } from '../home/NotificationNudgeCard';
import { getHomeSummary } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { useAuth } from '../auth/AuthProvider';
import { usePrivateRead } from '../lib/usePrivateRead';
import { StudyHomeCard } from '../study/StudyHomeCard';
import { requireHomeSummary, type HomeSummary } from '../home/summary-contract';

async function loadHome(): Promise<HomeSummary> {
  const result = await getHomeSummary(supabase);
  if (result.error) throw result.error;
  return requireHomeSummary(result.data);
}

const homeError = (cause: unknown) => publicErrorMessage(cause, 'home');

function FlexibleStartLinks() {
  return (
    <section aria-labelledby="flexible-start-title">
      <h2 id="flexible-start-title">Commencer ou reprendre votre pratique</h2>
      <p>
        Pas besoin de suivre un programme. Vous pouvez simplement garder une trace de ce que vous
        avez fait, ou poser une intention pour la semaine, sans choisir de jour ni d’heure.
      </p>
      <p>
        <Link className="btn now" to="/seances/spontanee">
          Noter une activité déjà réalisée
        </Link>
      </p>
      <p>
        <Link className="btn soft" to="/semaine?mode=souple">
          Prévoir une activité sans fixer de date
        </Link>
      </p>
    </section>
  );
}

export function HomePage() {
  const { data, error, phase, retry } = usePrivateRead(loadHome, homeError);
  // Compte neuf : ni séance prévue, ni résultat à saisir, ni constat — pas de compteurs ni de bilan à proposer.
  const { user } = useAuth();
  // Compte de moins de 7 jours : pas de bilan de la semaine à proposer tant qu'aucune séance n'existe.
  const isNewAccount =
    user?.created_at && data
      ? new Date(`${data.today}T12:00:00`).getTime() - new Date(user.created_at).getTime() <
        7 * 24 * 3600 * 1000
      : false;
  const hasActivity = Boolean(
    data && (data.planned_next.length + data.pending_results.length > 0 || data.latest_new_trend),
  );
  const loading = phase === 'loading';

  return (
    <section aria-labelledby="home-title">
      <h1 id="home-title">Accueil</h1>
      <StudyHomeCard />
      {loading ? <LoadingState label="Chargement de l’accueil…" /> : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <button type="button" onClick={retry}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}

      {!loading && !data ? (
        <>
          <p>
            Le résumé n’est pas disponible pour le moment. Les autres rubriques restent accessibles
            depuis la navigation.
          </p>
          <p>
            Vous pouvez toujours commencer par une action libre. Les informations de suivi n’ont pas
            été chargées ; ces raccourcis ne prétendent pas qu’une activité est absente ou terminée.
          </p>
          <FlexibleStartLinks />
        </>
      ) : null}

      {data ? (
        <>
          {hasActivity ? <NotificationNudgeCard /> : null}
          {hasActivity ? (
            <div className="home-kpi-strip" aria-label="Vue rapide">
              <div className="home-kpi-card">
                <span className="home-kpi-label">Prochainement</span>
                <strong className="home-kpi-value">
                  <AnimatedNumber value={data.planned_next.length} />
                </strong>
              </div>
              <div className="home-kpi-card">
                <span className="home-kpi-label">À compléter</span>
                <strong className="home-kpi-value">
                  <AnimatedNumber value={data.pending_results.length} />
                </strong>
              </div>
              <div className="home-kpi-card">
                <span className="home-kpi-label">Constats</span>
                <strong className="home-kpi-value">
                  <AnimatedNumber value={data.latest_new_trend ? 1 : 0} />
                </strong>
              </div>
            </div>
          ) : null}

          <h2>À faire</h2>
          {data.pending_results.length === 0 &&
          (data.weekly_review_completed || (isNewAccount && !hasActivity)) &&
          data.study_actions.length === 0 ? (
            <p>Rien de particulier à renseigner pour le moment.</p>
          ) : (
            <ul>
              {data.pending_results.map((session) => (
                <li key={session.id}>
                  <Link
                    to={`/seances/${session.id}`}
                    state={{ from: { to: '/accueil', label: 'Aujourd’hui' } }}
                  >
                    Renseigner la séance
                    {session.activity_label
                      ? ` de ${session.activity_label.toLowerCase()}`
                      : ''} du {formatPlanned(session.planned_date, null, data.today)}
                  </Link>
                </li>
              ))}
              {!data.weekly_review_completed && !(isNewAccount && !hasActivity) ? (
                <li>
                  <Link to="/suivi/bilans">Faire le bilan de la semaine</Link>
                </li>
              ) : null}
              {data.study_actions.map((action) => (
                <li key={action.id}>
                  <Link to="/etude">
                    Action Étude : {action.action_type}
                    {action.due_at
                      ? ` — ${new Date(action.due_at).toLocaleDateString('fr-FR')}`
                      : ''}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <h2>Prévu prochainement</h2>
          {data.planned_next.length === 0 ? (
            <p>Aucune séance prévue dans les prochains jours.</p>
          ) : (
            <>
              <ul>
                {data.planned_next.map((session) => (
                  <li key={session.id}>
                    <Link
                      to={`/seances/${session.id}`}
                      state={{ from: { to: '/accueil', label: 'Aujourd’hui' } }}
                    >
                      {session.activity_label ? `${session.activity_label} · ` : ''}
                      {session.planned_date
                        ? formatPlanned(session.planned_date, session.planned_time, data.today)
                        : session.planned_week_start
                          ? formatPlannedWeek(session.planned_week_start)
                          : 'Jour libre'}
                    </Link>
                  </li>
                ))}
              </ul>
              {data.planned_next[0] ? (
                <p>
                  <Link className="btn now" to={`/seances/${data.planned_next[0].id}`}>
                    Renseigner ma prochaine séance
                  </Link>
                </p>
              ) : null}
              {data.planned_next[0] ? (
                <HomePlanBCard session={data.planned_next[0]} onUpdated={retry} />
              ) : null}
            </>
          )}

          {data.planned_next.length === 0 && data.pending_results.length === 0 ? (
            <FlexibleStartLinks />
          ) : null}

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

import { useCallback } from 'react';
import { formatPlanned, formatPlannedWeek, hourLabel } from '../lib/format-planned';
import { Link } from '../app/Link';
import {
  BerryIcon,
  CheckIcon,
  ChevronRightIcon,
  LoadingState,
  PlusIcon,
  SlidersIcon,
} from '@myrte/ui';
import { NotificationNudgeCard } from '../home/NotificationNudgeCard';
import { trendSentence } from '../trends/trend-text';
import { HomeCircleCard, HomeSos, loadHomeCircle } from '../home/HomeCircleCard';
import { HomeWeekStrip } from '../home/HomeWeekStrip';
import { getHomeSummary } from '@myrte/database';
import { dayMomentLabel } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { useAuth } from '../auth/AuthProvider';
import { usePrivateRead } from '../lib/usePrivateRead';
import { StudyHomeCard } from '../study/StudyHomeCard';
import { SessionHelpLinks } from '../session/SessionHelpLinks';
import { requireHomeSummary, type HomeSummary } from '../home/summary-contract';

async function loadHome(): Promise<HomeSummary> {
  const result = await getHomeSummary(supabase);
  if (result.error) throw result.error;
  return requireHomeSummary(result.data);
}

const homeError = (cause: unknown) => publicErrorMessage(cause, 'home');

const FROM_HOME = { from: { to: '/accueil', label: 'Aujourd’hui' } };
const PENDING_SHOWN = 2;
const LATER_SHOWN = 2;

const STUDY_ACTION_LABEL: Record<string, string> = {
  initial_form: 'Questionnaire de départ',
  interview_initial: 'Entretien de départ',
  interview_mid: 'Entretien de mi-parcours',
  interview_final: 'Entretien de fin',
};

type Planned = HomeSummary['planned_next'][number];

function whenLabel(session: Planned, today: string): string {
  if (session.planned_date) {
    const moment = dayMomentLabel(session.planned_moment).toLowerCase();
    const when = formatPlanned(session.planned_date, session.planned_time, today);
    return moment ? `${when}, ${moment}` : when;
  }
  return session.planned_week_start ? formatPlannedWeek(session.planned_week_start) : 'Jour libre';
}

function FlexibleStartLinks() {
  return (
    <div className="ak-actions">
      <Link className="btn now big" to="/semaine?mode=souple">
        Prévoir une activité sans fixer de date
      </Link>
      <Link className="btn soft big" to="/seances/spontanee">
        Noter une activité déjà réalisée
      </Link>
    </div>
  );
}

/** La prochaine séance, en grand : quoi, quand, et deux gestes. */
function NextSession({ session, today }: { session: Planned; today: string }) {
  const isToday = session.planned_date === today;
  const to = `/seances/${session.id}`;
  return (
    <section className="ak-next" aria-labelledby="next-title">
      <div className="ak-hero" data-today={isToday}>
        <p className="kick">
          {isToday
            ? [
                'Aujourd’hui',
                hourLabel(session.planned_time) || dayMomentLabel(session.planned_moment),
              ]
                .filter(Boolean)
                .join(' · ')
            : `Prochaine séance · ${whenLabel(session, today)}`}
        </p>
        <h2 id="next-title" className="poster">
          {session.activity_label ?? 'Votre séance'}
        </h2>
        {session.plan_b_description ? (
          <p className="ak-hero-planb">
            <BerryIcon size={18} />
            <span>Plan B prêt : {session.plan_b_description}</span>
          </p>
        ) : null}
      </div>
      <div className="ak-actions ak-actions-two">
        {isToday ? (
          <Link className="btn big ak-done" to={to} state={{ ...FROM_HOME, intent: 'done' }}>
            <CheckIcon />
            C’est fait
          </Link>
        ) : (
          <Link className="btn now big" to={to} state={FROM_HOME}>
            Voir la séance
          </Link>
        )}
        <Link className="btn soft big" to={to} state={{ ...FROM_HOME, intent: 'planb' }}>
          <SlidersIcon size={18} />
          Adapter
        </Link>
      </div>
      <SessionHelpLinks activityLabel={session.activity_label ?? null} isToday={isToday} />
    </section>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  // Ensemble, pour que la carte du Cercle ne décale pas « C'est fait » en arrivant après.
  const load = useCallback(async () => {
    const [summary, circle] = await Promise.all([loadHome(), loadHomeCircle(userId)]);
    return { ...summary, circle };
  }, [userId]);
  const { data, error, phase, retry } = usePrivateRead(load, homeError);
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
  // Une séance du jour passe avant une séance « à placer dans la semaine ».
  const next = data
    ? (data.planned_next.find((session) => session.planned_date === data.today) ??
      data.planned_next[0])
    : undefined;
  const later = data?.planned_next.filter((session) => session !== next) ?? [];
  const reviewDue = Boolean(
    data && !data.weekly_review_completed && !(isNewAccount && !hasActivity),
  );
  const todoCount = data
    ? data.pending_results.length + data.study_actions.length + (reviewDue ? 1 : 0)
    : 0;

  const pendingRow = (session: HomeSummary['pending_results'][number]) => (
    <li key={session.id}>
      <Link className="ak-row" to={`/seances/${session.id}`} state={FROM_HOME}>
        <span>
          <strong>Noter : {session.activity_label ?? 'séance'}</strong>
          <small>{formatPlanned(session.planned_date, session.planned_time, data?.today)}</small>
        </span>
        <ChevronRightIcon size={18} />
      </Link>
    </li>
  );

  return (
    <section className="ak-page" aria-labelledby="home-title">
      <header className="ak-head">
        <p className="lead">
          {new Intl.DateTimeFormat('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          }).format(data ? new Date(`${data.today}T12:00:00`) : new Date())}
        </p>
        <h1 id="home-title" className="h1">
          Aujourd’hui
        </h1>
      </header>
      {loading ? <LoadingState label="Chargement de l’accueil…" /> : null}
      {error ? (
        <div className="ak-stack">
          <p role="alert">{error}</p>
          <button type="button" className="btn soft" onClick={retry}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}

      {!loading && !data ? (
        <div className="ak-stack">
          <p>
            Le résumé n’est pas disponible pour le moment. Vos séances ne sont pas perdues, et vous
            pouvez déjà commencer par l’une de ces actions.
          </p>
          <FlexibleStartLinks />
        </div>
      ) : null}

      {data ? (
        <div className="ak-cols">
          <div className="ak-col">
            {data.circle ? <HomeSos support={data.circle.support} /> : null}
            <HomeWeekStrip today={data.today} />

            {next ? (
              <NextSession session={next} today={data.today} />
            ) : (
              <section className="ak-next" aria-labelledby="next-title">
                <div className="ak-card ak-empty">
                  <h2 id="next-title" className="h2">
                    Pas de séance prévue
                  </h2>
                  <p className="muted">Une intention pour la semaine suffit, sans jour ni heure.</p>
                  <FlexibleStartLinks />
                </div>
              </section>
            )}

            <StudyHomeCard />
            {data.circle ? <HomeCircleCard circle={data.circle} /> : null}
          </div>
          <div className="ak-col">
            {todoCount > 0 ? (
              <section className="ak-block" aria-labelledby="todo-title">
                <h2 id="todo-title" className="h3">
                  À faire
                </h2>
                <ul className="ak-list">
                  {data.pending_results.slice(0, PENDING_SHOWN).map(pendingRow)}
                  {data.study_actions.map((action) => (
                    <li key={action.id}>
                      <Link className="ak-row" to="/etude">
                        <span>
                          <strong>
                            Étude : {STUDY_ACTION_LABEL[action.action_type] ?? 'une étape à faire'}
                          </strong>
                          {action.due_at ? (
                            <small>
                              avant le {new Date(action.due_at).toLocaleDateString('fr-FR')}
                            </small>
                          ) : null}
                        </span>
                        <ChevronRightIcon size={18} />
                      </Link>
                    </li>
                  ))}
                  {reviewDue ? (
                    <li>
                      <Link className="ak-row" to="/suivi/bilans">
                        <span>
                          <strong>Faire le bilan de la semaine</strong>
                        </span>
                        <ChevronRightIcon size={18} />
                      </Link>
                    </li>
                  ) : null}
                </ul>
                {data.pending_results.length > PENDING_SHOWN ? (
                  <details className="more-details">
                    <summary>
                      Voir {data.pending_results.length - PENDING_SHOWN} autre
                      {data.pending_results.length - PENDING_SHOWN > 1 ? 's' : ''} séance
                      {data.pending_results.length - PENDING_SHOWN > 1 ? 's' : ''} à noter
                    </summary>
                    <ul className="ak-list">
                      {data.pending_results.slice(PENDING_SHOWN).map(pendingRow)}
                    </ul>
                  </details>
                ) : null}
              </section>
            ) : null}

            {later.length > 0 ? (
              <section className="ak-block" aria-labelledby="later-title">
                <h2 id="later-title" className="h3">
                  Ensuite
                </h2>
                <ul className="ak-list">
                  {later.slice(0, LATER_SHOWN).map((session) => (
                    <li key={session.id}>
                      <Link className="ak-row" to={`/seances/${session.id}`} state={FROM_HOME}>
                        <span>
                          <strong>{session.activity_label ?? 'Séance'}</strong>
                          <small>{whenLabel(session, data.today)}</small>
                        </span>
                        <ChevronRightIcon size={18} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {next ? (
              <p className="ak-inline">
                <Link className="link" to="/seances/spontanee">
                  <PlusIcon size={16} />
                  Noter une activité non prévue
                </Link>
              </p>
            ) : null}

            {data.latest_new_trend ? (
              <section className="ak-card" aria-labelledby="trend-home">
                <h2 id="trend-home" className="h3">
                  Un constat à regarder
                </h2>
                <p>{trendSentence(data.latest_new_trend.statement)}</p>
                <Link className="link" to="/suivi/tendances">
                  Voir sur quoi cela repose
                </Link>
              </section>
            ) : null}

            {hasActivity ? <NotificationNudgeCard /> : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

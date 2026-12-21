import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { safePostAuthDestination } from '../auth/redirect';
import { usePrivateRead } from '../lib/usePrivateRead';
import { StudyEnrollment } from '../study/StudyEnrollment';
import { markStudyOfferDeclined } from '../study/StudyOfferFirst';
import { loadStudyOverview, studyError } from '../study/overview';

/**
 * First step of the arrival path (CDC V2 section 9.2, same order as the mockup): the study is
 * offered once the account exists, before the profile. Joining leads to the profile, then to the
 * initial questionnaire J0 (the study gate keeps the rest of the app closed until it is sent);
 * declining, or a closed study, leads to the profile with nothing collected.
 */
export function StudyWelcomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const returnTo = (location.state as { returnTo?: unknown } | null)?.returnTo;
  const destination = safePostAuthDestination(returnTo);
  const { data, error, phase } = usePrivateRead(loadStudyOverview, studyError);

  if (phase === 'loading') return <p role="status">Chargement…</p>;
  // A failed check must never keep anyone out of the app.
  if (error || !data || data.enrollment !== 'open' || data.participating || data.withdrawn)
    return <Navigate to={destination} replace />;

  return (
    <section className="ak-gate ak-study-offer" aria-labelledby="study-welcome-title">
      <StudyEnrollment
        intro={
          <>
            {' '}
            <header className="ak-head">
              <h1 id="study-welcome-title" className="h1" data-screen-title tabIndex={-1}>
                Avant de commencer
              </h1>
            </header>
            <p className="ak-gate-lead">
              Myrte accompagne une étude de recherche. Elle est facultative : sans elle, vous gardez
              exactement le même accès à l’application.
            </p>
            <p>
              Si vous participez, un premier questionnaire (J0) vous est proposé juste après votre
              profil. Il garde le reste de l’application fermé tant qu’il n’est pas envoyé. Vous
              pouvez y renoncer à tout moment : l’étude s’arrête, vous gardez Myrte, et vous
              choisissez de supprimer vos données ou de les garder sous un code, sans votre nom
              (elles ne sont alors pas totalement anonymes).
            </p>
          </>
        }
        decline={
          <button
            type="button"
            className="btn line big wide"
            onClick={() => {
              if (user?.id) markStudyOfferDeclined(user.id);
              navigate('/onboarding', { replace: true, state: { returnTo, studyOffered: true } });
            }}
          >
            Continuer sans participer à l’étude
          </button>
        }
        onJoined={() =>
          navigate('/onboarding', {
            replace: true,
            state: { returnTo: '/etude/questionnaire', studyOffered: true },
          })
        }
      />
    </section>
  );
}

import { Navigate, useLocation, useNavigate } from 'react-router';
import { safePostAuthDestination } from '../auth/redirect';
import { usePrivateRead } from '../lib/usePrivateRead';
import { StudyEnrollment } from '../study/StudyEnrollment';
import { loadStudyOverview, studyError } from '../study/overview';

/**
 * Last step of the arrival path (CDC V2 section 9.2): the study is offered once the
 * account and the profile exist. Joining leads straight to the initial questionnaire
 * J0; declining, or a closed study, leads to the app with nothing collected.
 */
export function StudyWelcomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const destination = safePostAuthDestination(
    (location.state as { returnTo?: unknown } | null)?.returnTo,
  );
  const { data, error, phase } = usePrivateRead(loadStudyOverview, studyError);

  if (phase === 'loading') return <p role="status">Chargement…</p>;
  // A failed check must never keep anyone out of the app.
  if (error || !data || data.enrollment !== 'open' || data.participating || data.withdrawn)
    return <Navigate to={destination} replace />;

  return (
    <section aria-labelledby="study-welcome-title">
      <h1 id="study-welcome-title">Une dernière chose avant de commencer</h1>
      <p>
        Myrte accompagne une étude de recherche. Elle est facultative : sans elle, vous gardez
        exactement le même accès à l’application.
      </p>
      <StudyEnrollment onJoined={() => navigate('/etude/questionnaire', { replace: true })} />
      <p>
        <button
          type="button"
          className="quiet"
          onClick={() => navigate(destination, { replace: true })}
        >
          Continuer sans participer à l’étude
        </button>
      </p>
    </section>
  );
}

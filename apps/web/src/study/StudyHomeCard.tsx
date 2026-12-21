import { Link } from 'react-router';
import { usePrivateRead } from '../lib/usePrivateRead';
import { loadStudyOverview, studyError } from './overview';
import { QUESTIONNAIRE_LABEL } from './questionnaire';

/** Home reminder. Silent when the study has nothing to ask, or cannot be read. */
export function StudyHomeCard() {
  const { data } = usePrivateRead(loadStudyOverview, studyError);
  if (data?.due && !data.due.deferred) {
    const label = QUESTIONNAIRE_LABEL[data.due.kind];
    return (
      <section className="ak-card ak-study" aria-labelledby="study-home-title">
        <div>
          <h2 id="study-home-title" className="h3">
            {label.title}
          </h2>
          <p className="muted">Étude Myrte · {label.duration}</p>
        </div>
        <Link className="btn soft" to="/etude/questionnaire">
          Répondre au questionnaire
        </Link>
      </section>
    );
  }
  if (data?.enrollment === 'open') {
    return (
      <section className="ak-card" aria-labelledby="study-home-title">
        <h2 id="study-home-title" className="h3">
          Participer à l’étude Myrte
        </h2>
        <p className="muted">
          Quatre semaines d’usage normal et trois questionnaires courts. C’est facultatif.
        </p>
        <Link className="link" to="/etude">
          Voir en quoi cela consiste
        </Link>
      </section>
    );
  }
  return null;
}

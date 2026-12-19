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
      <aside aria-labelledby="study-home-title">
        <h2 id="study-home-title">{label.title}</h2>
        <p>Étude Myrte · {label.duration}</p>
        <Link className="btn now" to="/etude/questionnaire">
          Répondre au questionnaire
        </Link>
      </aside>
    );
  }
  if (data?.enrollment === 'open') {
    return (
      <aside aria-labelledby="study-home-title">
        <h2 id="study-home-title">Participer à l’étude Myrte</h2>
        <p>Quatre semaines d’usage normal et trois questionnaires courts. C’est facultatif.</p>
        <Link to="/etude">Voir en quoi cela consiste</Link>
      </aside>
    );
  }
  return null;
}

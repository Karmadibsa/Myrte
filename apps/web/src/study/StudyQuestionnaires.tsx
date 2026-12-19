import { useState } from 'react';
import { Link } from 'react-router';
import { deferMyQuestionnaire } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { usePrivateRead } from '../lib/usePrivateRead';
import { loadStudyOverview, studyError } from './overview';
import { formatStudyDay, QUESTIONNAIRE_LABEL } from './questionnaire';

/** Block of the Étude page: the questionnaire due now, and those already sent. */
export function StudyQuestionnaires() {
  const { data, error, phase, retry } = usePrivateRead(loadStudyOverview, studyError);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function onDefer(milestone: string) {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const result = await deferMyQuestionnaire(supabase, milestone);
      if (result.error) throw result.error;
      retry();
    } catch (cause) {
      setActionError(studyError(cause));
    } finally {
      setBusy(false);
    }
  }

  const due = data?.due ?? null;
  return (
    <>
      <h2>Questionnaires</h2>
      {phase === 'loading' ? <p>Chargement des questionnaires…</p> : null}
      {error ? (
        <div>
          <p>{error}</p>
          <button type="button" onClick={retry}>
            Recharger les questionnaires
          </button>
        </div>
      ) : null}
      {due ? (
        <aside aria-labelledby="study-due-title">
          <h3 id="study-due-title">{QUESTIONNAIRE_LABEL[due.kind].title}</h3>
          <p>
            {QUESTIONNAIRE_LABEL[due.kind].duration} · possible jusqu’au{' '}
            {formatStudyDay(due.available_until)}
            {due.deferred ? ' · rappel prévu demain' : ''}
          </p>
          {actionError ? <p role="alert">{actionError}</p> : null}
          <Link className="btn now" to="/etude/questionnaire">
            Répondre au questionnaire
          </Link>
          {due.can_defer ? (
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() => void onDefer(due.milestone)}
            >
              Me le rappeler demain
            </button>
          ) : null}
        </aside>
      ) : null}
      {data && !due ? <p>Aucun questionnaire à remplir pour le moment.</p> : null}
      {data && data.completed.length > 0 ? (
        <ul className="raw-list study-done">
          {data.completed.map((row) => (
            <li key={row.milestone}>
              {QUESTIONNAIRE_LABEL[row.kind].title}, envoyé le{' '}
              {new Date(row.submitted_at).toLocaleDateString('fr-FR')}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

import { TargetIcon } from '@myrte/ui';
import { useRef, useState } from 'react';
import { Link } from '../app/Link';
import { GoalForm, type Run } from '../goals/GoalForm';
import { publicErrorMessage } from '../lib/user-errors';

/** L'étape « objectif » avant le questionnaire d'arrivée : un seul suffit, rien n'est proposé d'office. */
export function GoalFirst({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const lock = useRef(false);

  const run: Run = async (action, done, after) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (result.error) throw result.error;
      after?.();
      setAdded(done);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'goals'));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  if (added && !writing)
    return (
      <section className="ak-gate" aria-labelledby="goal-first-title">
        <header className="ak-gate-head">
          <span className="ak-gate-ic" aria-hidden="true">
            <TargetIcon size={26} />
          </span>
          <h1 id="goal-first-title" className="h1">
            Objectif noté
          </h1>
          <p role="status">{added} Vous pourrez le changer plus tard.</p>
        </header>
        <button type="button" className="btn now big wide" onClick={onDone}>
          Continuer vers le questionnaire
        </button>
        <button type="button" className="btn soft big wide" onClick={() => setWriting(true)}>
          Ajouter un autre objectif
        </button>
      </section>
    );

  return (
    <section className="ak-page" aria-labelledby="goal-first-title">
      <header className="ak-head" hidden={writing}>
        <h1 id="goal-first-title" className="h1">
          D’abord, votre objectif
        </h1>
        <p className="lead">
          Un seul suffit, avec vos mots. Le questionnaire vous demandera où vous en êtes, puis
          encore après deux et quatre semaines.
        </p>
      </header>
      {error ? <p role="alert">{error}</p> : null}
      <GoalForm
        beforeStudy
        busy={busy}
        run={run}
        onStart={() => setWriting(true)}
        onDone={() => setWriting(false)}
        onCancel={added ? () => setWriting(false) : undefined}
      />
      {writing ? null : (
        <Link className="link ak-aside" to="/etude">
          Revenir à l’espace Étude
        </Link>
      )}
    </section>
  );
}

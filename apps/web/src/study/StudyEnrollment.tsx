import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { joinStudy } from '@myrte/database';
import { APP_VERSION } from '../lib/app-version';
import { supabase } from '../lib/supabase';
import { usePrivateRead } from '../lib/usePrivateRead';
import { loadStudyOverview, studyError } from './overview';

/** Version of the text below. Change it with private.study_settings.notice_version
 * each time the text changes: consent is only valid for the notice actually read. */
export const STUDY_NOTICE_VERSION = 'notice-v2';

export function StudyEnrollment({ onJoined }: { onJoined: () => void }) {
  const { data, error, phase, retry } = usePrivateRead(loadStudyOverview, studyError);
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const lock = useRef(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    if (!adult || !consent) {
      setActionError('Pour participer, les deux cases doivent être cochées.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setActionError(null);
    try {
      const result = await joinStudy(supabase, {
        adultAndInformed: adult,
        dataConsent: consent,
        noticeVersion: STUDY_NOTICE_VERSION,
        appVersion: APP_VERSION,
      });
      if (result.error) throw result.error;
      onJoined();
    } catch (cause) {
      setActionError(studyError(cause));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  if (phase === 'loading') return <p>Vérification des inscriptions…</p>;
  if (error)
    return (
      <div>
        <p role="alert">{error}</p>
        <button type="button" onClick={retry}>
          Réessayer
        </button>
      </div>
    );
  if (!data || data.enrollment === 'closed')
    return <p>Les inscriptions à l’étude ne sont pas ouvertes pour le moment.</p>;
  if (data.enrollment === 'full')
    return <p>Toutes les places de l’étude sont prises. Merci de votre intérêt.</p>;
  if (data.notice_version !== STUDY_NOTICE_VERSION)
    return (
      <p>
        Une version plus récente de Myrte est nécessaire pour participer. Fermez puis rouvrez
        l’application.
      </p>
    );

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate aria-labelledby="study-join-title">
      <h2 id="study-join-title">Participer à l’étude</h2>
      <p>
        Cette étude est menée par Axel Momper pour son mémoire de MBA2 à EPITECH. Elle cherche à
        savoir si une application souple aide à garder une activité régulière. Refuser ne change
        rien à votre compte.
      </p>
      <h3>Ce que l’on vous demande</h3>
      <ul>
        <li>Utiliser Myrte comme vous le souhaitez pendant quatre semaines.</li>
        <li>
          Répondre à trois questionnaires : à l’arrivée, à deux semaines et à quatre semaines.
        </li>
        <li>
          Ensuite, si vous continuez, un point toutes les deux semaines jusqu’à la fin de la
          collecte. Après une pause de 14 jours, une seule question.
        </li>
      </ul>
      <h3>Ce qui est utilisé</h3>
      <ul>
        <li>
          Vos réponses aux questionnaires, y compris vos phrases libres, et l’intitulé de vos caps
          sportifs et repères de bien-être.
        </li>
        <li>
          Vos séances (prévu, fait, adapté, décalé, raisons, ressenti), vos bilans et vos tendances.
        </li>
        <li>Le nombre de relations et d’encouragements de votre Cercle, jamais leur identité.</li>
        <li>Le jour de votre dernière visite, pour repérer une pause de 14 jours.</li>
      </ul>
      <p className="prose">
        Dans l’étude, un code remplace votre nom et votre e-mail. Vous pouvez arrêter à tout moment
        depuis cette page, et votre compte reste ouvert. Vous choisissez alors de supprimer vos
        réponses ou de les laisser à l’étude sous un code, sans vos phrases libres ; sans choix de
        votre part, elles sont supprimées au bout de 30 jours. Destinataires, durées de conservation
        et droits : <Link to="/confidentialite">politique de confidentialité</Link>.
      </p>
      <label className="q-check">
        <input
          type="checkbox"
          checked={adult}
          onChange={(event) => setAdult(event.target.checked)}
        />
        <span>J’ai 18 ans ou plus, j’ai lu ces informations et je participe librement.</span>
      </label>
      <label className="q-check">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
        />
        <span>
          J’accepte que les données décrites ci-dessus, dont mon ressenti et ma forme, soient
          utilisées pour l’étude.
        </span>
      </label>
      {actionError ? <p role="alert">{actionError}</p> : null}
      <button type="submit" disabled={busy}>
        {busy ? 'Enregistrement…' : 'Participer à l’étude'}
      </button>
    </form>
  );
}

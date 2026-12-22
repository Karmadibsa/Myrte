import { useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Link } from '../app/Link';
import { CalendarCheckIcon, LockIcon } from '@myrte/ui';
import { joinStudy } from '@myrte/database';
import { APP_VERSION } from '../lib/app-version';
import { supabase } from '../lib/supabase';
import { usePrivateRead } from '../lib/usePrivateRead';
import { loadStudyOverview, studyError } from './overview';

/** Version of the text below. Change it with private.study_settings.notice_version
 * each time the text changes: consent is only valid for the notice actually read. */
export const STUDY_NOTICE_VERSION = 'notice-v2';

/** Écrans de la notice quand elle est lue pas à pas (arrivée) : même texte, jamais raccourci. */
const NOTICE_SCREENS = 4;

export function StudyEnrollment({
  onJoined,
  intro,
  decline,
}: {
  onJoined: () => void;
  /** Premier écran du parcours d'arrivée. Sans lui, toute la notice tient sur une seule page. */
  intro?: ReactNode;
  /** Refus de l'étude, proposé sur chaque écran du parcours d'arrivée. */
  decline?: ReactNode;
}) {
  const paged = intro !== undefined;
  const [screen, setScreen] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const { data, error, phase, retry } = usePrivateRead(loadStudyOverview, studyError);
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const lock = useRef(false);

  function goTo(next: number) {
    setActionError(null);
    setScreen(next);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      formRef.current
        ?.querySelector<HTMLElement>('[data-screen-title]')
        ?.focus({ preventScroll: true });
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    if (paged && screen < NOTICE_SCREENS - 1) return goTo(screen + 1);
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

  const on = (index: number) => !paged || screen === index;
  const last = !paged || screen === NOTICE_SCREENS - 1;
  const used = (
    <ul className="ak-points">
      <li>
        Vos réponses aux questionnaires, y compris vos phrases libres, et l’intitulé de vos caps
        sportifs et repères de bien-être.
      </li>
      <li>
        Vos séances (prévu, fait, adapté, décalé, raisons, ressenti, et seul, à deux ou en groupe si
        vous l’indiquez), vos bilans et vos tendances.
      </li>
      <li>
        Le nombre de vos relations, encouragements et appels « Coup de mou », et votre participation
        à des sorties ou à des défis, jamais l’identité de vos proches.
      </li>
      <li>
        Les noms des étiquettes et des sports que vous créez. Le chercheur ne lit un nom que si au
        moins trois participants ont créé le même ; les autres sont seulement comptés.
      </li>
      <li>Le jour de votre dernière visite, pour repérer une pause de 14 jours.</li>
    </ul>
  );

  return (
    <form
      ref={formRef}
      className="ak-form ak-notice"
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      aria-label="Participer à l’étude"
    >
      {paged ? (
        <div className="q-progress">
          <div>
            <span>Étape 1 sur 2 · L’étude (facultative)</span>
            <span aria-label="Progression">
              {screen + 1} / {NOTICE_SCREENS}
            </span>
          </div>
          <div
            className="q-bar"
            aria-hidden="true"
            style={{ '--q-done': (screen + 1) / NOTICE_SCREENS } as CSSProperties}
          />
        </div>
      ) : null}
      {paged && screen === 0 ? intro : null}
      {on(1) ? (
        <>
          <h2 className={paged ? 'h1' : 'h2'} data-screen-title tabIndex={-1}>
            Participer à l’étude
          </h2>
          <p>
            Cette étude est menée par Axel Momper pour son mémoire de MBA2 à EPITECH. Elle cherche à
            savoir si une application souple aide à garder une activité régulière. Refuser ne change
            rien à votre compte.
          </p>
          <div className="ak-notice-part">
            <h3>
              <CalendarCheckIcon size={20} /> Ce que l’on vous demande
            </h3>
            <ul className="ak-points">
              <li>Utiliser Myrte comme vous le souhaitez pendant quatre semaines.</li>
              <li>
                Répondre à trois questionnaires : à l’arrivée, à deux semaines et à quatre semaines.
              </li>
              <li>
                Ensuite, si vous continuez, un point toutes les deux semaines jusqu’à la fin de la
                collecte. Après une pause de 14 jours, une seule question.
              </li>
            </ul>
          </div>
        </>
      ) : null}
      {!paged ? (
        <div className="ak-notice-part">
          <h3>
            <LockIcon size={20} /> Ce qui est utilisé
          </h3>
          {used}
        </div>
      ) : null}
      {paged && screen === 2 ? (
        <>
          <h2 className="h1" data-screen-title tabIndex={-1}>
            Ce qui est utilisé
          </h2>
          <div className="ak-notice-part">{used}</div>
        </>
      ) : null}
      {last ? (
        <>
          {paged ? (
            <>
              <h2 className="h1" data-screen-title tabIndex={-1}>
                Votre accord
              </h2>
              {/* La case parle des données « décrites ci-dessus » : elles restent sur cet écran. */}
              <details className="more-details">
                <summary>Ce qui est utilisé</summary>
                {used}
              </details>
            </>
          ) : null}
          <p className="prose">
            Dans l’étude, un code remplace votre nom et votre e-mail, y compris dans les fichiers
            que le chercheur télécharge. Vous pouvez arrêter à tout moment depuis cette page, et
            votre compte reste ouvert. Vous choisissez alors de supprimer vos réponses ou de les
            laisser à l’étude sous un code, sans vos phrases libres ; sans choix de votre part,
            elles sont supprimées au bout de 30 jours. Destinataires, durées de conservation et
            droits : <Link to="/confidentialite">politique de confidentialité</Link>.
          </p>
          <label className="ak-consent">
            <input
              type="checkbox"
              checked={adult}
              onChange={(event) => setAdult(event.target.checked)}
            />
            <span>J’ai 18 ans ou plus, j’ai lu ces informations et je participe librement.</span>
          </label>
          <label className="ak-consent">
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
        </>
      ) : null}
      {actionError ? <p role="alert">{actionError}</p> : null}
      <div className="ak-setup-actions">
        {paged && screen > 0 ? (
          <button
            type="button"
            className="btn soft big"
            disabled={busy}
            onClick={() => goTo(screen - 1)}
          >
            Retour
          </button>
        ) : null}
        <button type="submit" className="btn now big" disabled={busy}>
          {busy ? 'Enregistrement…' : last ? 'Participer à l’étude' : 'Lire la suite'}
        </button>
      </div>
      {decline}
    </form>
  );
}

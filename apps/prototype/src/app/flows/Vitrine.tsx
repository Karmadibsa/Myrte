/* Site vitrine : présente Myrte avec de vrais objets manipulables (carte de séance, Sankey),
   jamais une fausse capture d'écran. Liste d'attente via Netlify Forms. */
import { useMemo, useState, type JSX } from 'react';
import {
  BerryIcon,
  CheckIcon,
  ChevronDownIcon,
  MyrteFlower,
  RunIcon,
  SlidersIcon,
  UndoIcon,
} from '@myrte/ui';
import { createInitialSessions } from '../../data/cercle-axel-seed';
import { useMyrte, withViewTransition } from '../model';
import { LOGIN_URL, SHOW_LOGIN } from '../site';
import { fictionalize } from '../fiction';
import { saveWaitlistEntry } from '../research-inbox';
import { joinWaitlistRemote } from '../waitlist-remote';
import { WaitlistNotice } from './WaitlistNotice';
import { SankeySvg } from '../screens/Bilan';
import { sankeyStory, type SkNodeId } from '../sankey-model';

type RoadmapStep = { when: string; title: string; text: string; state: 'now' | 'next' };

/* Un ordre, pas un calendrier : seule l'ouverture de la liste d'attente a une échéance visée. */
const ROADMAP: RoadmapStep[] = [
  {
    when: 'Maintenant',
    title: 'Maquette à tester',
    text: 'Tu essaies Myrte avec des données fictives et tu dis ce qui coince. Rien n’est enregistré sur toi.',
    state: 'now',
  },
  {
    when: 'Début janvier (visé)',
    title: 'Ouverture de la liste d’attente',
    text: 'Tu laisses ton e-mail une seule fois : on te prévient à l’ouverture, puis il est supprimé.',
    state: 'next',
  },
  {
    when: 'Ensuite',
    title: 'Étude de quatre semaines',
    text: 'Facultative, pseudonymisée, révocable en un clic. Les inscriptions ouvrent par vagues.',
    state: 'next',
  },
  {
    when: 'Après l’étude',
    title: 'Résultats partagés',
    text: 'Ce qu’on a appris sur le Plan B et le cercle de proches, restitué aux participants.',
    state: 'next',
  },
];

export function Vitrine(): JSX.Element {
  const { setUi, ui, nm } = useMyrte();
  const axel = useMemo(() => {
    const list = createInitialSessions().filter((s) => s.personaId === 'axel');
    return ui.edition === 'public' ? fictionalize(list) : list;
  }, [ui.edition]);
  const [pick, setPick] = useState<SkNodeId | null>(null);
  const isPublic = ui.edition === 'public';
  const start = (): void => {
    if (isPublic && ui.missions) {
      const ev = new CustomEvent('myrte:open-missions', { cancelable: true });
      if (!window.dispatchEvent(ev)) return;
    }
    withViewTransition(() => setUi({ screen: 'onboarding', persona: 'new_user' }));
  };
  const demo = (): void =>
    withViewTransition(() => setUi({ screen: 'app', persona: 'axel', tab: 'today' }));

  return (
    <div className="site" data-feedback-screen="Vitrine">
      <div className="lagoon" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <header className="site-nav">
        <a className="brand" href="#top" aria-label="Myrte, accueil">
          <MyrteFlower size={34} anim="enter" />
          <span>Myrte</span>
        </a>
        <nav aria-label="Sections de la page">
          <a href="#principe">Le principe</a>
          <a href="#bilan">Le bilan</a>
          <a href="#etude">L’étude</a>
          <a href="#feuille-de-route">Feuille de route</a>
        </nav>
        <div className="site-nav-cta">
          {SHOW_LOGIN ? (
            <a className="btn line" href={LOGIN_URL}>
              Connexion
            </a>
          ) : null}
          <button type="button" className="btn now" onClick={isPublic ? start : demo}>
            {isPublic ? 'Tester Myrte' : 'Explorer la démo'}
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-txt">
            <p className="kick rv">Sport et régularité</p>
            <h1 className="display rv" style={{ ['--i' as string]: 1 }}>
              Bouger, même quand la semaine déraille.
            </h1>
            <p className="hero-sub rv" style={{ ['--i' as string]: 2 }}>
              Observer, comprendre, ajuster. Myrte garde ta semaine de sport debout quand la vie
              déborde : un Plan B préparé à froid, des séances adaptées qui comptent, un cercle de
              proches qui encourage sans classer.
            </p>
            <div className="hero-cta rv" style={{ ['--i' as string]: 3 }}>
              <button type="button" className="btn now big" onClick={isPublic ? start : demo}>
                {isPublic ? 'Tester Myrte (10 min)' : 'Explorer la démo'}
              </button>
              <a className="btn line big" href="#etude">
                Participer à l’étude
              </a>
              {SHOW_LOGIN ? (
                <a className="btn line big" href={LOGIN_URL}>
                  Connexion
                </a>
              ) : null}
              {isPublic ? null : (
                <button type="button" className="btn line big" onClick={start}>
                  Parcours d’inscription
                </button>
              )}
            </div>
            <p className="hero-proof rv" style={{ ['--i' as string]: 4 }}>
              Données fictives · 10 minutes · sans compte · sans traceur
            </p>
          </div>
          <HeroCard />
        </section>

        <section className="principles" id="principe" aria-labelledby="pr">
          <h2 className="h2 sec-title" id="pr">
            Trois idées simples
          </h2>
          <ol>
            <li className="rv" style={{ ['--i' as string]: 1 }}>
              <span className="pnum num">01</span>
              <div>
                <h3 className="h3">
                  <BerryIcon size={20} /> Un Plan B pour chaque créneau
                </h3>
                <p>
                  Préparé à froid, quand tout va bien. Le soir où le travail déborde, il est là, en
                  un geste.
                </p>
              </div>
            </li>
            <li className="rv" style={{ ['--i' as string]: 2 }}>
              <span className="pnum num">02</span>
              <div>
                <h3 className="h3">
                  <SlidersIcon className="ic" size={20} /> Adapter, c’est tenir
                </h3>
                <p>
                  Vingt minutes au lieu de quarante comptent. Un repos choisi aussi. Ailleurs, ce
                  serait un échec ; ici, c’est une séance sauvée.
                </p>
              </div>
            </li>
            <li className="rv" style={{ ['--i' as string]: 3 }}>
              <span className="pnum num">03</span>
              <div>
                <h3 className="h3">Un cercle, pas un classement</h3>
                <p>
                  Tes proches voient que tu as bougé, pas qui est premier. Un coup de mou ? Un
                  bouton, et ils t’envoient un mot.
                </p>
              </div>
            </li>
          </ol>
        </section>

        <section className="site-bilan glass" id="bilan" aria-labelledby="sb">
          <div>
            <p className="kick">Le bilan du mois, tel quel</p>
            <h2 className="h2" id="sb">
              Du prévu au réel
            </h2>
            <p className="lead">
              {sankeyStory(axel)} Lis le schéma de gauche à droite et touche un ruban : ce sont les
              données de {nm('Axel')}, personnage fictif de la démo.
            </p>
          </div>
          <SankeySvg sessions={axel} active={pick} onPick={setPick} />
        </section>

        <section className="roadmap" id="feuille-de-route" aria-labelledby="rm">
          <p className="kick">Feuille de route</p>
          <h2 className="h2" id="rm">
            Où en est Myrte
          </h2>
          <ol>
            {ROADMAP.map((step, i) => (
              <li
                key={step.title}
                className={`rv${step.state === 'now' ? ' is-now' : ''}`}
                style={{ ['--i' as string]: i + 1 }}
              >
                <span className="rm-when">{step.when}</span>
                <h3 className="h3">{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="study" id="etude" aria-labelledby="et">
          <div>
            <p className="kick">Mémoire MBA2 · Epitech</p>
            <h2 className="h2" id="et">
              Une étude de quatre semaines, facultative
            </h2>
            <p className="lead">
              Myrte cherche à savoir si un Plan B préparé à l’avance et un cercle de proches aident
              à garder un rythme. La participation est volontaire, pseudonymisée et révocable en un
              clic.
            </p>
          </div>
          <Waitlist />
        </section>
      </main>
      <footer className="site-foot">
        <div className="foot-cols">
          <div className="foot-brand">
            <a className="brand" href="#top" aria-label="Myrte, haut de page">
              <MyrteFlower size={28} />
              <span>Myrte</span>
            </a>
            <p className="small">
              Bouger, même quand la semaine déraille. Un projet de recherche du mémoire MBA2
              EPITECH.
            </p>
          </div>
          <nav aria-label="Pied de page : la page" className="foot-col">
            <h2 className="foot-h">Découvrir</h2>
            <a href="#principe">Le principe</a>
            <a href="#bilan">Le bilan</a>
            <a href="#feuille-de-route">Feuille de route</a>
            <a href="#etude">L’étude</a>
          </nav>
          <div className="foot-col">
            <h2 className="foot-h">Données et contact</h2>
            <a href="mailto:mail@axel-momper.fr">mail@axel-momper.fr</a>
            <span>Aucun traceur, aucun cookie publicitaire</span>
          </div>
        </div>
        <details className="more site-legal" id="mentions">
          <summary>
            <ChevronDownIcon className="ic" size={16} /> Mentions légales et confidentialité
          </summary>
          <div className="stack">
            <p className="small">
              <b>Éditeur :</b> projet de mémoire MBA2 EPITECH porté par Axel Momper. Les profils et
              séances présentés dans cette démonstration sont entièrement fictifs.
            </p>
            <p className="small">
              <b>Tests d’utilisabilité :</b> avec ton accord explicite, seuls les écrans visités,
              les boutons touchés, le temps passé et tes réponses aux questions sont enregistrés. Ce
              que tu saisis dans les champs de l’application n’est jamais collecté.
            </p>
            <p className="small">
              <b>Liste d’attente bêta :</b> ton e-mail sert uniquement à te prévenir du lancement de
              la bêta, puis est supprimé. Droit d’accès, de rectification et d’effacement sur
              demande à mail@axel-momper.fr (ou réclamation auprès de la CNIL).
            </p>
          </div>
        </details>
        <p className="foot-meta small">Myrte · maquette de test, données fictives</p>
      </footer>
    </div>
  );
}

/* Une vraie carte de séance, manipulable. */
function HeroCard(): JSX.Element {
  const { nm } = useMyrte();
  const [st, setSt] = useState<'pending' | 'done' | 'planb'>('pending');
  return (
    <div className="hero-obj rv" style={{ ['--i' as string]: 4 }}>
      <section className={`session s-${st}`} aria-label="Exemple de séance">
        {st !== 'pending' ? <span className="flood" aria-hidden="true" /> : null}
        <div className="txt">
          <p className="kick">
            {st === 'pending'
              ? 'Ce soir · 18 h 30'
              : st === 'done'
                ? 'Faite comme prévu'
                : 'Sauvée par le Plan B'}
          </p>
          <p className="poster">{st === 'planb' ? 'Footing 25 min' : nm('Sortie Blablarun')}</p>
          <p className="meta">
            <span>
              <RunIcon className="ic" size={15} /> Course
            </span>
            <span>7 km</span>
          </p>
        </div>
        <p className="big num">
          {st === 'planb' ? 25 : 45}
          <small>min</small>
        </p>
      </section>
      <div className="hero-act">
        {st === 'pending' ? (
          <>
            <button type="button" className="go" onClick={() => setSt('done')}>
              <i>
                <CheckIcon />
              </i>
              <span>J’ai bougé</span>
            </button>
            <button type="button" className="later glass" onClick={() => setSt('planb')}>
              <BerryIcon size={18} />
              <b>Prendre mon Plan B</b>
            </button>
          </>
        ) : (
          <button type="button" className="later glass" onClick={() => setSt('pending')}>
            <UndoIcon className="ic" size={18} />
            <b>Revenir en arrière</b>
          </button>
        )}
      </div>
      <p className="hint">Essaie : c’est la vraie carte de l’application.</p>
    </div>
  );
}

function Waitlist({ variant = 'section' }: { variant?: 'hero' | 'section' }): JSX.Element {
  const [email, setEmail] = useState('');
  const [ok, setOk] = useState(false);
  const [study, setStudy] = useState(false);
  const [state, setState] = useState<'idle' | 'sent' | 'error' | 'full' | 'invalid'>('idle');
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  return (
    <form
      className={`waitlist glass${variant === 'hero' ? ' is-hero' : ''}`}
      name="myrte-waitlist"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || !ok) return;
        const cleanEmail = email.trim().toLowerCase();
        const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
        saveWaitlistEntry(cleanEmail, isLocalHost ? 'local' : 'vitrine');
        /* Liste d'attente réelle d'abord ; le formulaire Netlify sert de secours. */
        const remote = await joinWaitlistRemote({ email: cleanEmail, studyInterest: study });
        if (remote === 'ok') {
          setState('sent');
          return;
        }
        if (remote === 'full' || remote === 'invalid') {
          setState(remote);
          return;
        }
        try {
          if (isLocalHost) {
            await fetch('/__local-waitlist', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: cleanEmail,
                consent: 'oui',
                study_interest: study ? 'oui' : 'non',
              }),
            });
          } else {
            const r = await fetch('/__forms.html', {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              body: new URLSearchParams({
                'form-name': 'myrte-waitlist',
                'bot-field': '',
                email: cleanEmail,
                consent: 'oui',
                study_interest: study ? 'oui' : 'non',
              }).toString(),
            });
            if (!r.ok) throw new Error('envoi');
          }
          setState('sent');
        } catch {
          setState('error');
        }
      }}
    >
      {state === 'sent' ? (
        <p className="note ok" role="status">
          C’est noté. Tu seras prévenu de l’ouverture de la bêta, puis ton adresse sera supprimée.
        </p>
      ) : (
        <>
          <label className="field">
            <span>
              {variant === 'hero'
                ? 'Rejoins la bêta, et peut-être l’étude'
                : 'Être prévenu de la bêta'}
            </span>
            <input
              className="input"
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="ton@email.fr"
            />
          </label>
          <label className="check small">
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
            <span>Mon e-mail sert uniquement à me prévenir de la bêta.</span>
          </label>
          <label className="check small">
            <input type="checkbox" checked={study} onChange={(e) => setStudy(e.target.checked)} />
            <span>
              Je veux bien qu’on me propose de participer à l’étude (quatre semaines, facultative).
            </span>
          </label>
          <WaitlistNotice />
          {state === 'full' ? (
            <p className="err" role="alert">
              La liste est complète pour l’instant. Reviens un peu plus tard : on rouvre des places.
            </p>
          ) : null}
          {state === 'invalid' ? (
            <p className="err" role="alert">
              Cette adresse n’a pas été acceptée. Vérifie-la, puis réessaie.
            </p>
          ) : null}
          {state === 'error' ? (
            <p className="err">L’envoi n’a pas marché. Réessaie dans un instant.</p>
          ) : null}
          <button type="submit" className="btn now" disabled={!valid || !ok}>
            Me prévenir
          </button>
        </>
      )}
    </form>
  );
}

/* Inscription J0 (CDC §9.2) : compte → étude (2 cases non cochées) → T0 si accepté →
   objectif → semaine-type avec Plan B → notifications → installation. 2 min hors étude, 4 à 5 min avec. */
import { useState, type JSX } from 'react';
import {
  BellIcon,
  BerryIcon,
  CheckIcon,
  ChoiceChips,
  MyrteFlower,
  ShieldCheckIcon,
  SmartphoneIcon,
  Stepper,
} from '@myrte/ui';
import {
  SPORTS_CATALOG,
  type GoalCategory,
  type SessionRecord,
  type SportId,
} from '../../data/cercle-axel-seed';
import {
  addGoal,
  addRoutineSlot,
  setPersonaStudyEnrollment,
  updateProfileIdentity,
  type PrototypeStoreState,
} from '../../state/prototype-store';
import { useMyrte, withViewTransition } from '../model';
import { passwordProblems } from './AccountPages';
import {
  askNotificationPermission,
  isStandalone,
  notificationState,
  platformHint,
} from '../notifications';
import { QuestionnaireSheet } from './Questionnaires';
import { InstallSteps } from './InstallGate';

type StepId = 'account' | 'study' | 't0' | 'goal' | 'week' | 'notif' | 'install';
const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const GOAL_PRESETS: Record<
  GoalCategory,
  { title: string; unit: string; cur: number; tgt: number }[]
> = {
  regularity: [{ title: 'Tenir ma semaine-type', unit: 'séances', cur: 0, tgt: 12 }],
  sport_cap: [
    { title: 'Courir 10 km', unit: 'km', cur: 5, tgt: 10 },
    { title: 'Passer 3 tractions', unit: 'tractions', cur: 0, tgt: 3 },
  ],
  wellbeing: [
    { title: 'Monter 3 étages sans être essoufflé', unit: '/ 10', cur: 4, tgt: 8 },
    { title: 'Avoir de l’énergie en fin de journée', unit: '/ 10', cur: 5, tgt: 8 },
  ],
};

export function Onboarding(): JSX.Element {
  const { apply, setUi, emit, ui, toast } = useMyrte();
  const [step, setStep] = useState<StepId>('account');
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [pwd, setPwd] = useState('');
  const [pwd2, setPwd2] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [touched, setTouched] = useState(false);
  const [c1, setC1] = useState(false);
  const [c2, setC2] = useState(false);
  const [t0Open, setT0Open] = useState(false);
  const [t0Done, setT0Done] = useState(false);
  const [cat, setCat] = useState<GoalCategory>('sport_cap');
  const [preset, setPreset] = useState(0);
  const [sports, setSports] = useState<SportId[]>(['running']);
  const [days, setDays] = useState<string[]>(['Mardi', 'Jeudi', 'Dimanche']);
  const [mins, setMins] = useState(40);
  const [planB, setPlanB] = useState('20 min de renfo à la maison');
  const [notif, setNotif] = useState(notificationState());
  const optIn = c1 && c2;
  const order: StepId[] = [
    'account',
    'study',
    ...(optIn ? (['t0'] as const) : []),
    'goal',
    'week',
    'notif',
    ...(isStandalone() ? [] : (['install'] as const)),
  ];
  const idx = order.indexOf(step);
  const next = (): void =>
    withViewTransition(() => setStep(order[Math.min(order.length - 1, idx + 1)]!), 1);
  const back = (): void =>
    idx === 0
      ? setUi({ screen: 'vitrine' })
      : withViewTransition(() => setStep(order[idx - 1]!), -1);

  const errs = {
    first: !first.trim() ? 'Ton prénom' : '',
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Une adresse e-mail valide' : '',
    pwd: passwordProblems(pwd, '').length ? 'Mot de passe trop simple' : '',
    pwd2: pwd2 !== pwd ? 'Les deux saisies sont différentes' : '',
  };
  const accountOk = !errs.first && !errs.email && !errs.pwd && !errs.pwd2;

  const finish = (): void => {
    const g = GOAL_PRESETS[cat][preset] ?? GOAL_PRESETS[cat][0]!;
    const sport = SPORTS_CATALOG.find((s) => s.id === (sports[0] ?? 'running'))!;
    apply((s0) => {
      let s: PrototypeStoreState = updateProfileIdentity(s0, 'new_user', {
        firstName: first.trim(),
        lastName: last.trim(),
        handle: first.trim().toLowerCase(),
      });
      s = setPersonaStudyEnrollment(s, 'new_user', optIn);
      s = addGoal(s, {
        personaId: 'new_user',
        category: cat,
        title: g.title,
        currentValue: g.cur,
        targetValue: g.tgt,
        unit: g.unit,
        deadlineMode: 'free',
        deadlineLabel: 'Sans date limite',
        visibility: 'friends',
      });
      for (const d of days) {
        s = addRoutineSlot(
          s,
          {
            personaId: 'new_user',
            planningMode: 'fixed_day',
            dayLabel: d,
            timeCue: 'after_work',
            sportId: sport.id,
            sportLabel: sport.label,
            title: `${sport.label.split(' / ')[0]} ${mins} min`,
            tag: sport.tags[0] ?? 'Séance',
            plannedMinutes: mins,
            plannedKm: sport.usesDistanceKm
              ? Math.round((mins / sport.defaultMinutes) * sport.defaultKm * 10) / 10
              : 0,
            plannedElevationM: 0,
            socialContext: 'solo',
            planBDescription: planB,
          },
          false,
        );
      }
      const today: SessionRecord = {
        id: `nu-today-${Date.now().toString(36)}`,
        personaId: 'new_user',
        weekIndex: 4,
        dayLabel: 'Mercredi',
        timeCueLabel: 'Après le travail',
        sportId: sport.id,
        sportLabel: sport.label,
        title: `Première séance · ${sport.label.split(' / ')[0]}`,
        tag: sport.tags[0] ?? 'Séance',
        socialContext: 'solo',
        plannedMinutes: mins,
        plannedKm: sport.usesDistanceKm
          ? Math.round((mins / sport.defaultMinutes) * sport.defaultKm * 10) / 10
          : 0,
        plannedElevationM: 0,
        planBDescription: planB,
        guideId: 'progressivity',
        status: 'planned',
        isToday: true,
        inInitialContract: true,
        obstacle: 'none',
        actualMinutes: 0,
        actualKm: 0,
        actualElevationM: 0,
      };
      s = {
        ...s,
        sessions: [...s.sessions.filter((x) => !(x.personaId === 'new_user' && x.isToday)), today],
        onboardingDemo: {
          ...s.onboardingDemo,
          completed: true,
          studyOptIn: optIn,
          firstName: first.trim(),
          lastName: last.trim(),
          t0Completed: t0Done,
        },
        authDemo: { ...s.authDemo, status: 'signed_in', email },
      };
      return s;
    });
    emit('onboarding.done');
    toast(`Bienvenue, ${first.trim()}.`);
    withViewTransition(() =>
      setUi({ screen: 'app', persona: ui.missions ? 'axel' : 'new_user', tab: 'today' }),
    );
  };

  return (
    <div className="onb" data-feedback-screen="Inscription">
      <div className="lagoon" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <header className="onb-top">
        <MyrteFlower size={32} anim="enter" />
        <ol className="dots" aria-label={`Étape ${idx + 1} sur ${order.length}`}>
          {order.map((s, i) => (
            <li key={s} className={i < idx ? 'done' : i === idx ? 'on' : ''} />
          ))}
        </ol>
        <span className="small muted">
          {idx + 1}/{order.length}
        </span>
      </header>
      <main className="onb-main" style={{ viewTransitionName: 'mv-view' }}>
        <div className="onb-card glass" key={step}>
          {step === 'account' ? (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                setTouched(true);
                if (accountOk) next();
              }}
              noValidate
            >
              <p className="kick rv">Bienvenue</p>
              <h1 className="h1 rv" style={{ ['--i' as string]: 1 }}>
                Créons ton compte.
              </h1>
              <p className="lead rv" style={{ ['--i' as string]: 2 }}>
                Maquette de test : aucune donnée ne quitte ton téléphone. N’utilise pas un vrai mot
                de passe.
              </p>
              <div className="two rv" style={{ ['--i' as string]: 3 }}>
                <label className="field">
                  <span>Prénom</span>
                  <input
                    className="input"
                    value={first}
                    onChange={(e) => setFirst(e.target.value)}
                    autoComplete="given-name"
                    aria-invalid={touched && Boolean(errs.first)}
                  />
                  {touched && errs.first ? <span className="err">{errs.first}</span> : null}
                </label>
                <label className="field">
                  <span>Nom (facultatif)</span>
                  <input
                    className="input"
                    value={last}
                    onChange={(e) => setLast(e.target.value)}
                    autoComplete="family-name"
                  />
                </label>
              </div>
              <label className="field rv" style={{ ['--i' as string]: 4 }}>
                <span>E-mail</span>
                <input
                  className="input"
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  aria-invalid={touched && Boolean(errs.email)}
                />
                {touched && errs.email ? <span className="err">{errs.email}</span> : null}
              </label>
              <label className="field rv" style={{ ['--i' as string]: 5 }}>
                <span>Mot de passe</span>
                <input
                  className="input"
                  type={showPwd ? 'text' : 'password'}
                  value={pwd}
                  onChange={(e) => setPwd(e.target.value)}
                  autoComplete="new-password"
                  aria-invalid={touched && Boolean(errs.pwd)}
                />
                <small>
                  {pwd && passwordProblems(pwd, '').length
                    ? `Il manque : ${passwordProblems(pwd, '').join(', ')}.`
                    : '12 caractères au moins, avec majuscule, minuscule et chiffre.'}
                </small>
                {touched && errs.pwd ? <span className="err">{errs.pwd}</span> : null}
              </label>
              <label className="field rv" style={{ ['--i' as string]: 6 }}>
                <span>Confirme le mot de passe</span>
                <input
                  className="input"
                  type={showPwd ? 'text' : 'password'}
                  value={pwd2}
                  onChange={(e) => setPwd2(e.target.value)}
                  autoComplete="new-password"
                  aria-invalid={touched && Boolean(errs.pwd2)}
                />
                {touched && errs.pwd2 ? <span className="err">{errs.pwd2}</span> : null}
              </label>
              <button
                type="button"
                className="link"
                aria-pressed={showPwd}
                onClick={() => setShowPwd((v) => !v)}
              >
                {showPwd ? 'Masquer le mot de passe' : 'Voir le mot de passe'}
              </button>
              <Nav back={back} nextLabel="Créer mon compte" submit />
            </form>
          ) : step === 'study' ? (
            <div className="stack">
              <p className="kick rv">Étude facultative · RGPD</p>
              <h1 className="h1 rv" style={{ ['--i' as string]: 1 }}>
                Veux-tu aider l’étude ?
              </h1>
              <p className="lead rv" style={{ ['--i' as string]: 2 }}>
                Myrte fait l’objet d’un mémoire MBA2 Epitech. Participer, c’est 3 questionnaires
                courts sur 4 semaines. Ton compte marche pareil si tu refuses.
              </p>
              <details className="more rv" style={{ ['--i' as string]: 3 }}>
                <summary>
                  <ShieldCheckIcon className="ic" size={18} /> Lire la notice d’information
                </summary>
                <div className="legal">
                  <p>
                    Responsable : Axel Momper. Réponses pseudonymisées (P01, P02…), hébergées en
                    Union européenne, conservées jusqu’à la fin du mémoire puis supprimées ou
                    anonymisées.
                  </p>
                  <p>
                    Tu peux te retirer en un clic depuis ton profil, sans justification. Réclamation
                    possible auprès de la CNIL.
                  </p>
                </div>
              </details>
              <label className="check rv" style={{ ['--i' as string]: 4 }}>
                <input type="checkbox" checked={c1} onChange={(e) => setC1(e.target.checked)} />
                <span>J’ai lu la notice d’information et j’accepte de participer à l’étude.</span>
              </label>
              <label className="check rv" style={{ ['--i' as string]: 5 }}>
                <input type="checkbox" checked={c2} onChange={(e) => setC2(e.target.checked)} />
                <span>
                  J’accepte que mes réponses et mes séances soient utilisées, pseudonymisées, pour
                  l’analyse.
                </span>
              </label>
              <p className="note rv" style={{ ['--i' as string]: 6 }}>
                {optIn
                  ? 'Merci ! Un questionnaire d’arrivée de 4 minutes suit.'
                  : 'Sans les deux cases, tu utilises Myrte sans questionnaire et rien n’est collecté pour la recherche.'}
              </p>
              <Nav
                back={back}
                next={next}
                nextLabel={optIn ? 'Participer' : 'Continuer sans l’étude'}
              />
            </div>
          ) : step === 't0' ? (
            <div className="stack">
              <p className="kick rv">Questionnaire d’arrivée · T0</p>
              <h1 className="h1 rv" style={{ ['--i' as string]: 1 }}>
                4 minutes pour démarrer.
              </h1>
              <p className="lead rv" style={{ ['--i' as string]: 2 }}>
                Quelques questions sur tes habitudes. Ce n’est pas toi qui es évalué, c’est
                l’application.
              </p>
              {t0Done ? (
                <p className="note ok rv">
                  <CheckIcon className="ic" size={18} /> Merci, c’est enregistré.
                </p>
              ) : (
                <button
                  type="button"
                  className="btn now big rv"
                  style={{ ['--i' as string]: 3 }}
                  onClick={() => setT0Open(true)}
                >
                  Commencer le questionnaire
                </button>
              )}
              <Nav back={back} next={next} nextLabel={t0Done ? 'Continuer' : 'Plus tard'} />
              <QuestionnaireSheet
                milestone={t0Open ? 't0' : null}
                onClose={() => setT0Open(false)}
                onDone={() => setT0Done(true)}
              />
            </div>
          ) : step === 'goal' ? (
            <div className="stack">
              <p className="kick rv">Ton objectif</p>
              <h1 className="h1 rv" style={{ ['--i' as string]: 1 }}>
                Qu’est-ce qui te ferait plaisir ?
              </h1>
              <div className="rv" style={{ ['--i' as string]: 2 }}>
                <ChoiceChips
                  options={[
                    { id: 'regularity', label: 'Être régulier' },
                    { id: 'sport_cap', label: 'Un cap sportif' },
                    { id: 'wellbeing', label: 'Me sentir mieux' },
                  ]}
                  value={cat}
                  onChange={(v) => {
                    setCat((v as GoalCategory) ?? 'sport_cap');
                    setPreset(0);
                  }}
                  label="Type d’objectif"
                />
              </div>
              <ul className="options rv" style={{ ['--i' as string]: 3 }}>
                {GOAL_PRESETS[cat].map((g, i) => (
                  <li key={g.title}>
                    <button
                      type="button"
                      className="option"
                      aria-pressed={preset === i}
                      onClick={() => setPreset(i)}
                    >
                      <span>
                        <b>{g.title}</b>
                        <small>
                          {cat === 'wellbeing'
                            ? `Repère noté de 1 à 10 · aujourd’hui ${g.cur}`
                            : `Objectif ${g.tgt} ${g.unit}`}{' '}
                          · sans date butoir
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="hint">
                Tu pourras en ajouter d’autres, et suivre ton poids en privé si tu le souhaites.
              </p>
              <Nav back={back} next={next} />
            </div>
          ) : step === 'week' ? (
            <div className="stack">
              <p className="kick rv">Ta semaine-type</p>
              <h1 className="h1 rv" style={{ ['--i' as string]: 1 }}>
                Quand bouges-tu, d’habitude ?
              </h1>
              <div className="field rv" style={{ ['--i' as string]: 2 }}>
                <span>Sport principal</span>
                <ChoiceChips
                  options={SPORTS_CATALOG.map((s) => ({
                    id: s.id,
                    label: s.label.split(' / ')[0]!,
                  }))}
                  value={sports}
                  onChange={(v) => setSports(((v as SportId[]) ?? []).slice(-2))}
                  label="Sports"
                  multiple
                />
              </div>
              <div className="field rv" style={{ ['--i' as string]: 3 }}>
                <span>Jours ({days.length} par semaine)</span>
                <ChoiceChips
                  options={DAYS.map((d) => ({ id: d, label: d.slice(0, 3) }))}
                  value={days}
                  onChange={(v) => setDays((v as string[]) ?? [])}
                  label="Jours"
                  multiple
                />
              </div>
              <div className="field rv" style={{ ['--i' as string]: 4 }}>
                <span>Durée habituelle</span>
                <Stepper
                  value={mins}
                  onChange={setMins}
                  min={10}
                  max={180}
                  step={5}
                  unit="min"
                  label="Durée"
                />
              </div>
              <label className="field rv" style={{ ['--i' as string]: 5 }}>
                <span>
                  <BerryIcon size={14} /> Ton Plan B, préparé à froid
                </span>
                <input className="input" value={planB} onChange={(e) => setPlanB(e.target.value)} />
                <small>
                  S’il pleut, si le travail déborde : la version courte qui sauve la séance.
                </small>
              </label>
              <Nav back={back} next={next} disabled={days.length === 0 || sports.length === 0} />
            </div>
          ) : step === 'notif' ? (
            <div className="stack">
              <p className="kick rv">Notifications</p>
              <h1 className="h1 rv" style={{ ['--i' as string]: 1 }}>
                Trois notifications, pas une de plus.
              </h1>
              <ul className="rows rv" style={{ ['--i' as string]: 2 }}>
                <li>
                  <BellIcon className="ic" size={20} />
                  <span>
                    <b>Un proche a un coup de mou</b>
                    <small className="muted block">Ou t’envoie un mot d’encouragement</small>
                  </span>
                  <span />
                </li>
                <li>
                  <BellIcon className="ic" size={20} />
                  <span>
                    <b>Rappel doux du dimanche soir</b>
                    <small className="muted block">Seulement s’il reste une séance à noter</small>
                  </span>
                  <span />
                </li>
                <li>
                  <BellIcon className="ic" size={20} />
                  <span>
                    <b>Points d’étape</b>
                    <small className="muted block">
                      {optIn ? 'J14 et J28 pour l’étude' : 'Ton bilan du mois'}
                    </small>
                  </span>
                  <span />
                </li>
              </ul>
              <p className="lead rv" style={{ ['--i' as string]: 3 }}>
                Jamais de « Tu n’as pas fait ton sport ». Jamais entre 21 h 30 et 7 h 30.
              </p>
              {notif === 'granted' ? (
                <p className="note ok">
                  <CheckIcon className="ic" size={18} /> Notifications autorisées.
                </p>
              ) : notif === 'unsupported' ? (
                <p className="note warn">
                  Sur iPhone, les notifications marchent une fois Myrte installé sur l’écran
                  d’accueil.
                </p>
              ) : notif === 'denied' ? (
                <p className="note warn">
                  Bloquées par le navigateur. Tu pourras les réactiver dans ses réglages.
                </p>
              ) : (
                <button
                  type="button"
                  className="btn now big rv"
                  style={{ ['--i' as string]: 4 }}
                  onClick={async () => {
                    setNotif(await askNotificationPermission());
                    emit('notif.asked');
                  }}
                >
                  <BellIcon className="ic" size={18} /> Autoriser les notifications
                </button>
              )}
              <Nav
                back={back}
                next={order.includes('install') ? next : finish}
                nextLabel={notif === 'granted' ? 'Continuer' : 'Plus tard'}
              />
            </div>
          ) : (
            <div className="stack">
              <p className="kick rv">Dernière étape</p>
              <h1 className="h1 rv" style={{ ['--i' as string]: 1 }}>
                Myrte s’installe comme une appli.
              </h1>
              <p className="lead rv" style={{ ['--i' as string]: 2 }}>
                <SmartphoneIcon className="ic inline" size={16} /> Sur téléphone, Myrte s’utilise
                installé sur l’écran d’accueil : plein écran, hors ligne, notifications.
              </p>
              <InstallSteps platform={platformHint()} />
              <Nav back={back} next={finish} nextLabel="Entrer dans Myrte" />
            </div>
          )}
        </div>
      </main>
      <div id="mv-sheet-host" className="sheet-host" />
    </div>
  );
}

function Nav({
  back,
  next,
  nextLabel = 'Continuer',
  submit = false,
  disabled = false,
}: {
  back: () => void;
  next?: () => void;
  nextLabel?: string;
  submit?: boolean;
  disabled?: boolean;
}): JSX.Element {
  return (
    <div className="onb-nav">
      <button type="button" className="btn soft" onClick={back}>
        Retour
      </button>
      <button
        type={submit ? 'submit' : 'button'}
        className="btn now"
        onClick={submit ? undefined : next}
        disabled={disabled}
      >
        {nextLabel}
      </button>
    </div>
  );
}

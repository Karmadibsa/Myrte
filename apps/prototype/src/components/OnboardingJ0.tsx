import { useId, useRef, useState, type JSX } from 'react';
import {
  ArrowRightIcon,
  BellIcon,
  Button,
  CheckCircleIcon,
  CheckSquareIcon,
  DisclosurePanel,
  RotateCcwIcon,
  ShieldCheckIcon,
  StatusBadge,
  TargetIcon,
  ZapIcon,
} from '@myrte/ui';
import type { PrototypeStoreState, QuietHoursWindow } from '../state/prototype-store';

export interface OnboardingJ0Props {
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
  onOpenConfiguredSpace: () => void;
}

const ONBOARDING_STEPS = [
  { id: 'account', shortLabel: '1. Profil', title: 'Votre profil et votre cadre RGPD' },
  { id: 'baseline', shortLabel: '2. Repères', title: 'Votre point de départ sans jugement' },
  { id: 'planb', shortLabel: '3. Plan B', title: 'Vos repères et votre premier Plan B' },
  { id: 'notifications', shortLabel: '4. Calme', title: 'Notifications sobres et heures calmes' },
] as const;

const VOLET_A_ITEMS: readonly string[] = [
  'A1 · J’ai l’habitude de planifier mes créneaux de sport à l’avance.',
  'A2 · J’anticipe à l’avance une solution de secours (Plan B) en cas d’imprévu.',
  'A3 · Quand une séance prévue saute, j’arrive à la décaler ou l’adapter plutôt qu’abandonner.',
  'A4 · Lorsque je manque une séance, je reste indulgent(e) plutôt que tout gâcher.',
  'A5 · Je pratique parce que cela me fait du bien, et non par contrainte.',
  'A6 · Je me sens capable de tenir mon rythme même les semaines chargées.',
  'A7 · Je me sens soutenu(e) par mes proches dans ma pratique.',
];

const STARTER_GOALS: readonly { id: string; title: string; category: string }[] = [
  {
    id: 'reg-3',
    title: 'Tenir 3 séances par semaine',
    category: 'Régularité',
  },
  {
    id: 'cap-5k',
    title: 'Courir 5 km en aisance ou réussir 3 tractions',
    category: 'Cap sportif',
  },
  {
    id: 'wb-stairs',
    title: 'Monter 3 étages d’escaliers sans essoufflement',
    category: 'Bien-être',
  },
];

const PLAN_B_PRESETS: readonly string[] = [
  'Marche rapide 20 min autour du quartier',
  'Mobilité et gainage 15 min à la maison',
  'Footing souple 20 min entre deux rendez-vous',
];

export function OnboardingJ0({
  store,
  onUpdateStore,
  onOpenConfiguredSpace,
}: OnboardingJ0Props): JSX.Element {
  const [stepIndex, setStepIndex] = useState(0);
  const [completed, setCompleted] = useState(false);

  const [firstName, setFirstName] = useState(store.onboardingDemo.firstName || 'Camille');
  const [lastName, setLastName] = useState(store.onboardingDemo.lastName || 'Laurent');
  const [city, setCity] = useState(store.onboardingDemo.city || 'Lunéville');
  const [studyMode, setStudyMode] = useState<'app_only' | 'study_opt_in'>(
    store.onboardingDemo.studyOptIn ? 'study_opt_in' : 'app_only',
  );
  const [rhythm4Weeks, setRhythm4Weeks] = useState('1 à 2 séances / sem.');
  const [voletA, setVoletA] = useState<number[]>([3, 2, 3, 3, 4, 3, 3]);
  const [b1Note, setB1Note] = useState(5);
  const [privateWeight, setPrivateWeight] = useState('');
  const [chosenGoalIds, setChosenGoalIds] = useState<string[]>(['reg-3', 'wb-stairs']);
  const [starterSport, setStarterSport] = useState('Course à pied (EF)');
  const [starterCue, setStarterCue] = useState('Après le travail');
  const [planBCue, setPlanBCue] = useState('Marche rapide 20 min autour du quartier');

  const firstId = useId();
  const lastId = useId();
  const cityId = useId();
  const weightId = useId();
  const quietId = useId();
  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);

  const studyOptIn = studyMode === 'study_opt_in';
  const currentStep = ONBOARDING_STEPS[stepIndex] ?? ONBOARDING_STEPS[0];
  const notifPrefs = store.notificationPrefs;

  const moveFocusToStep = (): void => {
    window.requestAnimationFrame(() => {
      bodyScrollRef.current?.scrollTo({ top: 0 });
      stepHeadingRef.current?.focus();
    });
  };

  const goToStep = (nextIdx: number): void => {
    setCompleted(false);
    setStepIndex(Math.max(0, Math.min(ONBOARDING_STEPS.length - 1, nextIdx)));
    moveFocusToStep();
  };

  const handleToggleGoal = (id: string): void => {
    setChosenGoalIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleFinish = (): void => {
    onUpdateStore({
      ...store,
      studyOptIn,
      onboardingDemo: {
        ...store.onboardingDemo,
        completed: true,
        studyOptIn,
        firstName: firstName.trim() || 'Camille',
        lastName: lastName.trim() || 'L.',
        city,
        t0Completed: studyOptIn,
      },
    });
    setCompleted(true);
    moveFocusToStep();
  };

  const liveNotificationCopy = notifPrefs.gentleSlotReminder
    ? `Rappel doux (${starterCue.toLowerCase()}) : si la journée se bouscule, votre Plan B « ${planBCue} » reste prêt.`
    : notifPrefs.sundayWrapUp
      ? 'Bilan du dimanche : 3 séances bouclées dont 1 via Plan B. Prenez un moment pour ajuster la semaine prochaine.'
      : notifPrefs.sosCloseFriends
        ? 'Cercle proche : Prisca vous a envoyé un encouragement sur votre créneau du jeudi.'
        : 'Toutes les relances sont désactivées : vous consultez Myrte uniquement quand vous l’ouvrez.';

  return (
    <div
      className="proto-onboarding-wizard"
      data-myrte-screen="Onboarding J0"
      data-myrte-type="form"
      data-myrte-label="Assistant Onboarding J0 à hauteur fixe"
    >
      <header className="proto-onboarding-wizard__head">
        <div className="proto-inline-between">
          <div>
            <h1 className="proto-onboarding-wizard__brand">
              Bienvenue, {firstName || 'Nouveau membre'}
            </h1>
            <p className="proto-history-meta">
              Mise en route guidée en 4 étapes · aucune donnée vendue ni partagée sans accord.
            </p>
          </div>
          {stepIndex > 0 || completed ? (
            <Button
              variant="ghost"
              size="sm"
              icon={<RotateCcwIcon size={14} />}
              onClick={() => goToStep(0)}
            >
              Recommencer
            </Button>
          ) : (
            <span className="proto-survey-counter">
              {completed ? 'Prêt' : `${stepIndex + 1} / ${ONBOARDING_STEPS.length}`}
            </span>
          )}
        </div>

        <nav aria-label="Progression de la création du compte" className="proto-mt-2">
          <ol className="proto-stepper-4">
            {ONBOARDING_STEPS.map((step, idx) => {
              const isDone = completed || idx < stepIndex;
              const isCurrent = !completed && idx === stepIndex;
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`proto-stepper-4__btn ${
                      isCurrent
                        ? 'proto-stepper-4__btn--active'
                        : isDone
                          ? 'proto-stepper-4__btn--done'
                          : ''
                    }`.trim()}
                    onClick={() => goToStep(idx)}
                  >
                    <span>{step.shortLabel}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      <div ref={bodyScrollRef} className="proto-onboarding-wizard__body">
        {completed ? (
          <div className="proto-stack">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="proto-survey-step__title">
              Espace configuré pour {firstName} {lastName} ({city})
            </h2>
            <p className="proto-card-text">
              {studyOptIn
                ? 'Compte personnel activé avec participation pseudonymisée aux repères J0, J14 et J28 (révocable dans Profil).'
                : 'Compte personnel activé sans suivi d’étude : toutes les fonctionnalités d’adaptation restent disponibles.'}
            </p>

            <div className="proto-list-group">
              <div className="proto-list-row">
                <strong>Activité &amp; moment repère</strong>
                <span className="proto-card-text">
                  {starterSport} ({starterCue})
                </span>
              </div>
              <div className="proto-list-row">
                <strong>Plan B de secours</strong>
                <span className="proto-card-text">{planBCue}</span>
              </div>
              <div className="proto-list-row">
                <strong>Objectifs sélectionnés</strong>
                <StatusBadge tone="brand">{chosenGoalIds.length} actif(s)</StatusBadge>
              </div>
              <div className="proto-list-row">
                <strong>Heures silencieuses</strong>
                <span className="proto-card-text">
                  {notifPrefs.quietHours === 'off' ? 'Désactivées' : notifPrefs.quietHours}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {!completed && stepIndex === 0 ? (
          <div className="proto-stack">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="proto-survey-step__title">
              {currentStep.title}
            </h2>
            <p className="proto-card-text">
              Commencez par indiquer ce que verront vos proches, puis choisissez si vous souhaitez
              participer au volet recherche.
            </p>

            <div className="proto-grid proto-grid--3">
              <div className="proto-field">
                <label htmlFor={firstId} className="proto-field__label">
                  Prénom (affiché entre Amis)
                </label>
                <input
                  id={firstId}
                  type="text"
                  className="proto-input"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>
              <div className="proto-field">
                <label htmlFor={lastId} className="proto-field__label">
                  Nom ou initiale
                </label>
                <input
                  id={lastId}
                  type="text"
                  className="proto-input"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
              <div className="proto-field">
                <label htmlFor={cityId} className="proto-field__label">
                  Ville repère (sans GPS)
                </label>
                <select
                  id={cityId}
                  className="proto-input"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                >
                  <option value="Lunéville">Lunéville (+15 km)</option>
                  <option value="Nancy">Nancy (+10 km)</option>
                  <option value="Toul">Toul (+15 km)</option>
                </select>
              </div>
            </div>

            <fieldset className="proto-survey-fieldset">
              <legend className="proto-field__label">
                Dissociation compte applicatif / étude pilote (RGPD)
              </legend>
              <div className="proto-choice-grid">
                <button
                  type="button"
                  aria-pressed={!studyOptIn}
                  className={`proto-choice-card ${!studyOptIn ? 'proto-choice-card--active' : ''}`.trim()}
                  onClick={() => setStudyMode('app_only')}
                >
                  <span className="proto-choice-card__lead">
                    <ShieldCheckIcon size={17} className="proto-choice-card__icon" />
                    <span>Usage personnel seul</span>
                  </span>
                  <span className="proto-choice-card__check" aria-hidden="true">
                    {!studyOptIn ? <CheckCircleIcon size={16} /> : null}
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={studyOptIn}
                  className={`proto-choice-card ${studyOptIn ? 'proto-choice-card--active' : ''}`.trim()}
                  onClick={() => setStudyMode('study_opt_in')}
                >
                  <span className="proto-choice-card__lead">
                    <CheckSquareIcon size={17} className="proto-choice-card__icon" />
                    <span>Inclure les repères d’étude (J0/J14/J28)</span>
                  </span>
                  <span className="proto-choice-card__check" aria-hidden="true">
                    {studyOptIn ? <CheckCircleIcon size={16} /> : null}
                  </span>
                </button>
              </div>
            </fieldset>

            <DisclosurePanel
              title="Notice RGPD résumée : aucun GPS ni revente de données"
              icon={<ShieldCheckIcon size={16} />}
            >
              Votre compte Myrte fonctionne à 100 % même si vous refusez l’étude. En cas d’accord,
              vos réponses sont analysées sous pseudonyme P01–P10 et vous pouvez vous retirer en un
              clic dans l’onglet Profil.
            </DisclosurePanel>
          </div>
        ) : null}

        {!completed && stepIndex === 1 ? (
          <div className="proto-stack">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="proto-survey-step__title">
              {currentStep.title}
            </h2>
            {studyOptIn ? (
              <>
                <p className="proto-card-text">
                  Consigne d’étude (T0) : il n’y a ni bonne ni mauvaise réponse. Répondez selon
                  votre réalité habituelle des quatre dernières semaines.
                </p>

                <div className="proto-field">
                  <span className="proto-field__label">
                    Rythme moyen ces 4 dernières semaines :
                  </span>
                  <div className="proto-chip-row">
                    {[
                      'Moins d’1 fois / sem.',
                      '1 à 2 séances / sem.',
                      '3 séances / sem.',
                      '4+ / sem.',
                    ].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className={`proto-chip ${rhythm4Weeks === opt ? 'proto-chip--active' : ''}`.trim()}
                        onClick={() => setRhythm4Weeks(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="proto-stack">
                  {VOLET_A_ITEMS.map((label, idx) => {
                    const currentScore = voletA[idx] ?? 3;
                    return (
                      <div key={label} className="proto-scale-row">
                        <span className="proto-card-text">{label}</span>
                        <div className="proto-scale-pills" role="group" aria-label={label}>
                          {[1, 2, 3, 4, 5].map((val) => (
                            <button
                              key={val}
                              type="button"
                              className={`proto-scale-btn ${currentScore === val ? 'proto-scale-btn--active' : ''}`.trim()}
                              onClick={() =>
                                setVoletA((prev) => prev.map((v, i) => (i === idx ? val : v)))
                              }
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="proto-grid proto-grid--2">
                  <div className="proto-field">
                    <label htmlFor="t0-b1" className="proto-field__label">
                      Tenue du rythme (2 dernières semaines) : {b1Note}/10
                    </label>
                    <input
                      id="t0-b1"
                      type="range"
                      min={1}
                      max={10}
                      value={b1Note}
                      onChange={(e) => setB1Note(Number(e.target.value))}
                    />
                  </div>
                  <div className="proto-field">
                    <label htmlFor={weightId} className="proto-field__label">
                      Repère corporel privé facultatif (kg, jamais partagé)
                    </label>
                    <input
                      id={weightId}
                      type="number"
                      className="proto-input"
                      placeholder="Facultatif"
                      value={privateWeight}
                      onChange={(e) => setPrivateWeight(e.target.value)}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="proto-stack">
                <div className="proto-consent-box">
                  <strong>Parcours libre activé (sans questionnaire d’étude)</strong>
                  <p className="proto-card-text">
                    Conformément au RGPD, vous accédez immédiatement aux mêmes outils de Plan B,
                    d’objectifs et de Cercle sans remplir les mesures de recherche T0.
                  </p>
                  <div className="proto-mt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setStudyMode('study_opt_in')}
                    >
                      Finalement, activer les repères d’étude T0
                    </Button>
                  </div>
                </div>

                <div className="proto-field">
                  <span className="proto-field__label">
                    Votre rythme de départ (uniquement pour calibrer vos créneaux) :
                  </span>
                  <div className="proto-chip-row">
                    {[
                      'Moins d’1 fois / sem.',
                      '1 à 2 séances / sem.',
                      '3 séances / sem.',
                      '4+ / sem.',
                    ].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className={`proto-chip ${rhythm4Weeks === opt ? 'proto-chip--active' : ''}`.trim()}
                        onClick={() => setRhythm4Weeks(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {!completed && stepIndex === 2 ? (
          <div className="proto-stack">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="proto-survey-step__title">
              {currentStep.title}
            </h2>
            <p className="proto-card-text">
              Choisissez un à deux repères motivants, puis associez d’avance un Plan B court à votre
              activité principale pour les jours imprévus.
            </p>

            <div className="proto-stack">
              {STARTER_GOALS.map((goal) => {
                const selected = chosenGoalIds.includes(goal.id);
                return (
                  <button
                    key={goal.id}
                    type="button"
                    className={`proto-goal-pick ${selected ? 'proto-goal-pick--active' : ''}`.trim()}
                    aria-pressed={selected}
                    onClick={() => handleToggleGoal(goal.id)}
                  >
                    <div className="proto-inline-between">
                      <span className="proto-inline-label">
                        <TargetIcon size={16} />
                        <strong>{goal.title}</strong>
                      </span>
                      <StatusBadge tone={selected ? 'brand' : 'neutral'}>
                        {goal.category}
                      </StatusBadge>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="proto-grid proto-grid--2">
              <div className="proto-field">
                <label htmlFor="j0-sport" className="proto-field__label">
                  Activité principale
                </label>
                <select
                  id="j0-sport"
                  className="proto-input"
                  value={starterSport}
                  onChange={(e) => setStarterSport(e.target.value)}
                >
                  <option value="Course à pied (EF)">Course à pied (EF)</option>
                  <option value="Renforcement musculaire">Renforcement musculaire</option>
                  <option value="Marche active">Marche active</option>
                  <option value="Trail">Trail</option>
                  <option value="Vélo">Vélo</option>
                </select>
              </div>
              <div className="proto-field">
                <label htmlFor="j0-cue" className="proto-field__label">
                  Moment habituel
                </label>
                <select
                  id="j0-cue"
                  className="proto-input"
                  value={starterCue}
                  onChange={(e) => setStarterCue(e.target.value)}
                >
                  <option value="Après le travail">Après le travail</option>
                  <option value="Pause midi">Pause midi</option>
                  <option value="Au réveil / Matin">Au réveil / Matin</option>
                </select>
              </div>
            </div>

            <div className="proto-field">
              <label htmlFor="j0-planb" className="proto-field__label">
                Votre Plan B prêt à froid (15 à 25 min sans matériel lourd)
              </label>
              <input
                id="j0-planb"
                type="text"
                className="proto-input"
                value={planBCue}
                onChange={(e) => setPlanBCue(e.target.value)}
              />
              <div className="proto-chip-row proto-mt-2">
                {PLAN_B_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`proto-chip ${planBCue === preset ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setPlanBCue(preset)}
                  >
                    <ZapIcon size={12} />
                    <span>{preset}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {!completed && stepIndex === 3 ? (
          <div className="proto-stack">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="proto-survey-step__title">
              {currentStep.title}
            </h2>
            <p className="proto-card-text">
              Myrte n’envoie jamais de rappel quotidien punitif de série perdue. Activez uniquement
              les alertes qui vous aident vraiment.
            </p>

            <div className="proto-list-group">
              <div className="proto-list-row">
                <div className="proto-settings-row__info">
                  <strong>Coup de mou d’un ami proche</strong>
                  <p className="proto-history-meta">
                    Prévenir dès qu’un binôme choisi demande un mot d’encouragement.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifPrefs.sosCloseFriends}
                  aria-label="Activer alerte coup de mou d'un ami proche"
                  className="proto-switch-btn"
                  onClick={() =>
                    onUpdateStore({
                      ...store,
                      notificationPrefs: {
                        ...notifPrefs,
                        sosCloseFriends: !notifPrefs.sosCloseFriends,
                      },
                    })
                  }
                >
                  <span
                    className={`proto-switch ${notifPrefs.sosCloseFriends ? 'proto-switch--on' : ''}`.trim()}
                  >
                    <span className="proto-switch__thumb" />
                  </span>
                </button>
              </div>

              <div className="proto-list-row">
                <div className="proto-settings-row__info">
                  <strong>Point calme du dimanche soir</strong>
                  <p className="proto-history-meta">
                    Une fois par semaine, pour ajuster sans pression le programme à venir.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifPrefs.sundayWrapUp}
                  aria-label="Activer point calme du dimanche"
                  className="proto-switch-btn"
                  onClick={() =>
                    onUpdateStore({
                      ...store,
                      notificationPrefs: {
                        ...notifPrefs,
                        sundayWrapUp: !notifPrefs.sundayWrapUp,
                      },
                    })
                  }
                >
                  <span
                    className={`proto-switch ${notifPrefs.sundayWrapUp ? 'proto-switch--on' : ''}`.trim()}
                  >
                    <span className="proto-switch__thumb" />
                  </span>
                </button>
              </div>

              <div className="proto-list-row">
                <div className="proto-settings-row__info">
                  <strong>Rappel discret avant un créneau</strong>
                  <p className="proto-history-meta">
                    Optionnel : propose le Plan B en 1 clic si la journée a dérapé.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifPrefs.gentleSlotReminder}
                  aria-label="Activer rappel discret avant un créneau"
                  className="proto-switch-btn"
                  onClick={() =>
                    onUpdateStore({
                      ...store,
                      notificationPrefs: {
                        ...notifPrefs,
                        gentleSlotReminder: !notifPrefs.gentleSlotReminder,
                      },
                    })
                  }
                >
                  <span
                    className={`proto-switch ${notifPrefs.gentleSlotReminder ? 'proto-switch--on' : ''}`.trim()}
                  >
                    <span className="proto-switch__thumb" />
                  </span>
                </button>
              </div>
            </div>

            <div className="proto-field">
              <label htmlFor={quietId} className="proto-field__label">
                Plage horaire silencieuse garantie
              </label>
              <select
                id={quietId}
                className="proto-input"
                value={notifPrefs.quietHours}
                onChange={(e) =>
                  onUpdateStore({
                    ...store,
                    notificationPrefs: {
                      ...notifPrefs,
                      quietHours: e.target.value as QuietHoursWindow,
                    },
                  })
                }
              >
                <option value="21:30 - 07:30">21h30 à 07h30 (recommandé)</option>
                <option value="22:00 - 08:00">22h00 à 08h00</option>
                <option value="off">Pas de restriction horaire</option>
              </select>
            </div>

            <div className="proto-notif-preview" aria-label="Aperçu du ton des notifications Myrte">
              <div className="proto-notif-preview__head">
                <BellIcon size={14} />
                <span>Aperçu notification Myrte</span>
              </div>
              <p className="proto-notif-preview__body">{liveNotificationCopy}</p>
            </div>
          </div>
        ) : null}
      </div>

      <footer className="proto-onboarding-wizard__footer">
        {completed ? (
          <>
            <Button
              key="onboarding-replay-btn"
              variant="secondary"
              size="sm"
              onClick={() => goToStep(0)}
            >
              Modifier mes choix
            </Button>
            <Button
              key="onboarding-open-space-btn"
              variant="primary"
              size="sm"
              icon={<ArrowRightIcon size={15} />}
              onClick={onOpenConfiguredSpace}
            >
              Ouvrir l’espace Aujourd’hui
            </Button>
          </>
        ) : (
          <>
            {stepIndex > 0 ? (
              <Button
                key="onboarding-prev-btn"
                variant="secondary"
                size="sm"
                onClick={() => goToStep(stepIndex - 1)}
              >
                Précédent
              </Button>
            ) : (
              <span className="proto-history-meta">Étape 1 / 4 · réversible</span>
            )}

            {stepIndex < ONBOARDING_STEPS.length - 1 ? (
              <Button
                key="onboarding-next-btn"
                variant="primary"
                size="sm"
                icon={<ArrowRightIcon size={15} />}
                onClick={() => goToStep(stepIndex + 1)}
              >
                Continuer
              </Button>
            ) : (
              <Button
                key="onboarding-finish-btn"
                variant="primary"
                size="sm"
                icon={<CheckCircleIcon size={15} />}
                onClick={handleFinish}
              >
                Créer mon espace
              </Button>
            )}
          </>
        )}
      </footer>
    </div>
  );
}

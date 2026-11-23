import { useId, useState, type JSX } from 'react';
import {
  ArrowRightIcon,
  Button,
  Card,
  CheckCircleIcon,
  CheckSquareIcon,
  DisclosurePanel,
  RotateCcwIcon,
  ShieldCheckIcon,
  StatusBadge,
  TargetIcon,
} from '@myrte/ui';

export interface OnboardingJ0Props {
  onOpenConfiguredSpace: () => void;
}

const VOLET_A_ITEMS: readonly string[] = [
  'A1 · J’ai l’habitude de planifier précisément mes créneaux de sport à l’avance.',
  'A2 · J’anticipe à l’avance une solution de secours (Plan B) quand j’ai un imprévu.',
  'A3 · Quand ma séance prévue saute, j’arrive à la décaler ou l’adapter plutôt qu’abandonner.',
  'A4 (inversé) · Quand je rate une séance, je culpabilise et j’ai l’impression de tout gâcher.',
  'A5 · Je pratique parce que ça me fait du bien, et non par contrainte.',
  'A6 · Je me sens capable de tenir mon rythme même les semaines chargées.',
  'A7 · Je me sens entouré(e) et soutenu(e) par mes proches dans ma pratique.',
];

const STARTER_GOALS: readonly { id: string; label: string; category: string }[] = [
  {
    id: 'reg-3',
    label: 'Catégorie A · Tenir 3 séances / semaine (liée à la Semaine-Type)',
    category: 'Régularité',
  },
  {
    id: 'cap-5k',
    label: 'Catégorie B · Courir 5 km en aisance ou réussir 3 tractions',
    category: 'Cap sportif',
  },
  {
    id: 'wb-stairs',
    label: 'Catégorie C · Monter 3 étages d’escaliers sans essoufflement (noté /10)',
    category: 'Bien-être concret',
  },
];

export function OnboardingJ0({ onOpenConfiguredSpace }: OnboardingJ0Props): JSX.Element {
  const [step, setStep] = useState<'account' | 't0' | 'setup' | 'done'>('account');
  const [firstName, setFirstName] = useState('Camille');
  const [lastName, setLastName] = useState('Laurent');
  const [city, setCity] = useState('Lunéville');
  const [consentData, setConsentData] = useState(false);
  const [consentStudyFollowup, setConsentStudyFollowup] = useState(false);
  const [rhythm4Weeks, setRhythm4Weeks] = useState('1 à 2 séances / sem.');
  const [voletA, setVoletA] = useState<number[]>([3, 2, 3, 4, 4, 3, 3]);
  const [b1Note, setB1Note] = useState(5);
  const [b3Note, setB3Note] = useState(5);
  const [privateWeight, setPrivateWeight] = useState('');
  const [chosenGoalIds, setChosenGoalIds] = useState<string[]>(['reg-3', 'wb-stairs']);
  const [starterSport, setStarterSport] = useState('Course à pied (EF)');
  const [starterCue, setStarterCue] = useState('Après le travail');
  const [planBCue, setPlanBCue] = useState('Jeudi pause midi · 25 min EF');

  const firstId = useId();
  const cityId = useId();
  const weightId = useId();

  const studyOptIn = consentData && consentStudyFollowup;

  const handleAccountSubmit = (): void => {
    if (studyOptIn) {
      setStep('t0');
    } else {
      setStep('setup');
    }
  };

  const handleToggleGoal = (id: string): void => {
    setChosenGoalIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  return (
    <div className="proto-stack" data-myrte-screen="Onboarding J0">
      <div className="proto-page-head">
        <div className="proto-inline-between">
          <StatusBadge tone="brand" icon={<ShieldCheckIcon size={14} />}>
            Parcours J0 · Dissociation Compte / Étude RGPD
          </StatusBadge>
          {step !== 'account' ? (
            <Button
              variant="ghost"
              size="sm"
              icon={<RotateCcwIcon size={14} />}
              onClick={() => setStep('account')}
            >
              Recommencer J0
            </Button>
          ) : null}
        </div>
        <h1 className="proto-page-title">Bienvenue sur Myrte, {firstName || 'Nouveau membre'}</h1>
        <p className="proto-page-subtitle">
          Testez le saut automatique du questionnaire T0 quand les 2 cases étude ne sont pas cochées
          (ou activez-les pour tester T0 complet).
        </p>
      </div>

      {step === 'account' ? (
        <Card
          padding="lg"
          variant="default"
          data-myrte-screen="Onboarding J0"
          data-myrte-type="form"
          data-myrte-label="Inscription J0 et Consentement"
        >
          <h2 className="proto-card-title">Étape 1 · Création du compte &amp; Choix étude</h2>
          <div className="proto-grid proto-grid--3 proto-mt-2">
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
              <label htmlFor="j0-lastname" className="proto-field__label">
                Nom / Initiale
              </label>
              <input
                id="j0-lastname"
                type="text"
                className="proto-input"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
            <div className="proto-field">
              <label htmlFor={cityId} className="proto-field__label">
                Ville repère manuelle (sans GPS)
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

          <div className="proto-mt-3">
            <DisclosurePanel
              title="Lire la notice d’information RGPD complète (Annexe B)"
              icon={<ShieldCheckIcon size={16} />}
              data-myrte-screen="Onboarding J0"
              data-myrte-type="disclosure"
              data-myrte-label="Notice RGPD Annexe B"
            >
              <strong>Compte applicatif (art. 6.1.b RGPD) :</strong> création et utilisation de
              Myrte avec vos proches, modifiable ou supprimable en 1 clic. <br />
              <strong>
                Participation volontaire à l’étude EPITECH (art. 6.1.a &amp; 9.2.a) :
              </strong>{' '}
              strictement facultative, pseudonymisée (P01..P10) dans les exports, sous-traitants UE
              (Supabase UE, Netlify sous CCT), zéro suivi GPS et retrait possible à tout moment.
            </DisclosurePanel>
          </div>

          <div
            className="proto-consent-box proto-mt-3"
            data-myrte-screen="Onboarding J0"
            data-myrte-type="card"
            data-myrte-label="Cases consentement study_opt_in"
          >
            <div className="proto-field__label">
              Participation volontaire à l’étude mémoire (facultatif — non pré-coché)
            </div>
            <label className="proto-checkbox-row">
              <input
                type="checkbox"
                checked={consentData}
                onChange={(e) => setConsentData(e.target.checked)}
              />
              <span>
                J’accepte volontairement que mes réponses aux questionnaires et traces d’adaptation
                soient pseudonymisées pour le mémoire MBA2 EPITECH (`study_opt_in`).
              </span>
            </label>
            <label className="proto-checkbox-row">
              <input
                type="checkbox"
                checked={consentStudyFollowup}
                onChange={(e) => setConsentStudyFollowup(e.target.checked)}
              />
              <span>
                J’accepte de recevoir les points d’étape doux intégrés à J0, J14 et J28 (retrait
                possible en 1 clic dans le Profil).
              </span>
            </label>
            <div className="proto-mt-2">
              <StatusBadge tone={studyOptIn ? 'success' : 'info'}>
                {studyOptIn
                  ? 'study_opt_in = true → Questionnaire T0 affiché à l’étape suivante'
                  : 'study_opt_in = false → Saut automatique de T0 vers Objectifs & Semaine-Type'}
              </StatusBadge>
            </div>
          </div>

          <div className="proto-actions-row proto-mt-3">
            <Button
              variant="primary"
              icon={<ArrowRightIcon size={16} />}
              data-myrte-screen="Onboarding J0"
              data-myrte-type="button"
              data-myrte-label="Valider inscription J0"
              onClick={handleAccountSubmit}
            >
              {studyOptIn ? 'Continuer vers le questionnaire T0' : 'Créer mon compte (sauter T0)'}
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 't0' ? (
        <Card
          padding="lg"
          variant="default"
          data-myrte-screen="Onboarding J0"
          data-myrte-type="form"
          data-myrte-label="Questionnaire T0"
        >
          <StatusBadge tone="brand">T0 · Questionnaire initial (study_opt_in = true)</StatusBadge>
          <h2 className="proto-card-title proto-mt-2">
            Étape 2 · Votre point de départ à J0 (4 à 5 min)
          </h2>
          <p className="proto-card-text">
            Il n’y a ni bonne ni mauvaise réponse : ce repère sert uniquement à observer votre
            propre évolution entre J0, J14 et J28.
          </p>

          <div className="proto-field proto-mt-3">
            <span className="proto-field__label">
              Q3 · Rythme moyen sur les 4 dernières semaines :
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

          <div className="proto-stack proto-mt-3">
            <span className="proto-field__label">
              Volet A · Organisation &amp; ressenti (1 Pas du tout à 5 Tout à fait)
            </span>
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

          <div className="proto-grid proto-grid--2 proto-mt-3">
            <div className="proto-field">
              <label htmlFor="t0-b1" className="proto-field__label">
                Volet B1 · Tenue du rythme sur les 2 dernières semaines ({b1Note}/10)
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
              <label htmlFor="t0-b3" className="proto-field__label">
                Volet B3 · Aisance escaliers / forme ressentie ({b3Note}/10)
              </label>
              <input
                id="t0-b3"
                type="range"
                min={1}
                max={10}
                value={b3Note}
                onChange={(e) => setB3Note(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="proto-field proto-mt-2">
            <label htmlFor={weightId} className="proto-field__label">
              Suivi corporel privé facultatif — Poids en kg (hors calcul d’IMC médical)
            </label>
            <input
              id={weightId}
              type="number"
              className="proto-input"
              placeholder="Facultatif (ex. 74.5)"
              value={privateWeight}
              onChange={(e) => setPrivateWeight(e.target.value)}
            />
          </div>

          <div className="proto-actions-row proto-mt-3">
            <Button variant="secondary" onClick={() => setStep('account')}>
              Retour
            </Button>
            <Button
              variant="primary"
              icon={<ArrowRightIcon size={16} />}
              onClick={() => setStep('setup')}
            >
              Passer au choix des objectifs &amp; Semaine-Type
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 'setup' ? (
        <Card
          padding="lg"
          variant="default"
          data-myrte-screen="Onboarding J0"
          data-myrte-type="form"
          data-myrte-label="Choix Objectifs et Semaine-Type"
        >
          <StatusBadge tone={studyOptIn ? 'success' : 'info'}>
            {studyOptIn
              ? 'T0 enregistré · Étape finale'
              : 'T0 sauté automatiquement (hors étude · ~2 min)'}
          </StatusBadge>
          <h2 className="proto-card-title proto-mt-2">
            Choisissez au moins 1 objectif et votre 1er créneau avec Plan de secours
          </h2>

          <div className="proto-stack proto-mt-2">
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
                  <TargetIcon size={18} />
                  <span>{goal.label}</span>
                  <StatusBadge tone={selected ? 'brand' : 'neutral'}>{goal.category}</StatusBadge>
                </button>
              );
            })}
          </div>

          <div className="proto-grid proto-grid--3 proto-mt-3">
            <div className="proto-field">
              <label htmlFor="j0-sport" className="proto-field__label">
                Sport principal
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
                Repère horaire relatif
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
            <div className="proto-field">
              <label htmlFor="j0-planb" className="proto-field__label">
                Plan de secours pré-configuré
              </label>
              <input
                id="j0-planb"
                type="text"
                className="proto-input"
                value={planBCue}
                onChange={(e) => setPlanBCue(e.target.value)}
              />
            </div>
          </div>

          <div className="proto-actions-row proto-mt-3">
            <Button variant="secondary" onClick={() => setStep(studyOptIn ? 't0' : 'account')}>
              Retour
            </Button>
            <Button
              variant="primary"
              icon={<CheckSquareIcon size={16} />}
              onClick={() => setStep('done')}
            >
              Finaliser mon espace Myrte
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 'done' ? (
        <Card padding="lg" variant="highlight">
          <div className="proto-inline-label">
            <CheckCircleIcon size={20} />
            <strong>
              Espace créé pour {firstName} {lastName} ({city})
            </strong>
          </div>
          <p className="proto-card-text proto-mt-2">
            {studyOptIn
              ? 'Vos deux consentements étude (study_opt_in = true) et votre T0 ont été enregistrés sous pseudonyme pour l’étude.'
              : 'Compte créé sans participation à l’étude (study_opt_in = false) : les questionnaires T0, J14, J28 et Volet E restent désactivés pour ce compte.'}
          </p>
          <p className="proto-card-text proto-mt-2">
            Routine démarrée : <strong>{starterSport}</strong> ({starterCue}) · Plan de secours :{' '}
            <strong>{planBCue}</strong> · {chosenGoalIds.length} objectif(s) actif(s).
          </p>
          <div className="proto-actions-row proto-mt-3">
            <Button variant="primary" onClick={onOpenConfiguredSpace}>
              Explorer la démo complète (Espace d’Axel)
            </Button>
            <Button variant="secondary" onClick={() => setStep('account')}>
              Rejouer J0 avec un autre choix
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}

import { useState, type JSX } from 'react';
import { Button, Card, CheckCircleIcon, StatusBadge } from '@myrte/ui';
import type { GoalRecord } from '../data/cercle-axel-seed';

export interface QuestionnairesDemoProps {
  personaGoals: readonly GoalRecord[];
  studyOptIn: boolean;
}

type JalonTab = 'j14' | 'j28' | 'volet_e';

const D2_OPTIONS: readonly string[] = [
  'Aucun imprévu rencontré',
  'Oui, séance maintenue telle que prévue malgré l’imprévu',
  'Oui, séance adaptée, décalée ou plan de secours activé',
  'Oui, séance annulée sans modification',
];

const H2_SOCIAL_MECHANISMS: readonly { id: string; label: string }[] = [
  { id: 'circle', label: '1. Cercle d’amis & encouragements' },
  { id: 'sos', label: '2. Bouton SOS « Coup de mou »' },
  { id: 'outings', label: '3. Sorties collectives locales (ville + rayon)' },
  { id: 'challenges', label: '4. Défis en binôme ou Équipe vs Équipe' },
  { id: 'coop', label: '5. Défi coopératif global' },
];

const VOLET_E_OPTIONS: readonly string[] = [
  'Manque de temps / travail / imprévus',
  'Fatigue ou baisse de motivation',
  'Vacances ou déplacement',
  'Gêne physique passagère ou besoin de repos',
  'Je continue mon sport mais sans le noter dans l’application',
  'L’application ne me convenait pas (phrase optionnelle)',
];

type D4Rating = 'Favorable' | 'Neutre' | 'Défavorable' | 'Non utilisé';

export function QuestionnairesDemo({
  personaGoals,
  studyOptIn,
}: QuestionnairesDemoProps): JSX.Element {
  const [jalon, setJalon] = useState<JalonTab>('j14');
  const [demoOverrideOpen, setDemoOverrideOpen] = useState(false);
  const [deferredMessage, setDeferredMessage] = useState(false);

  // J14 state
  const [b1Score, setB1Score] = useState(8);
  const [c1Load, setC1Load] = useState(2);
  const [c2aPlanB, setC2aPlanB] = useState('5');
  const [c4Pressure, setC4Pressure] = useState(1);

  // J28 state
  const [d1Global, setD1Global] = useState(8);
  const [d2Choice, setD2Choice] = useState(D2_OPTIONS[2]!);
  const [d4aMap, setD4aMap] = useState<Record<string, D4Rating>>({
    circle: 'Favorable',
    sos: 'Favorable',
    outings: 'Favorable',
    challenges: 'Neutre',
    coop: 'Favorable',
  });
  const [d4bMap, setD4bMap] = useState<Record<string, D4Rating>>({
    circle: 'Favorable',
    sos: 'Favorable',
    outings: 'Favorable',
    challenges: 'Non utilisé',
    coop: 'Neutre',
  });

  // Volet E state
  const [voletEChoice, setVoletEChoice] = useState(VOLET_E_OPTIONS[0]!);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const capGoal = personaGoals.find((g) => g.category === 'sport_cap');
  const wbGoal = personaGoals.find((g) => g.category === 'wellbeing');

  if (!studyOptIn && !demoOverrideOpen) {
    return (
      <Card
        padding="md"
        variant="subtle"
        data-myrte-screen="Onglet 4 : Bilan"
        data-myrte-type="form"
        data-myrte-label="Questionnaires J14 J28 Volet E"
      >
        <div className="proto-inline-between">
          <div>
            <StatusBadge tone="info">Hors étude</StatusBadge>
            <h2 className="proto-card-title proto-mt-2">Questionnaires désactivés</h2>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setDemoOverrideOpen(true)}>
            Afficher un aperçu démo
          </Button>
        </div>
        <p className="proto-card-text proto-mt-2">
          Participation à l’étude désactivée dans votre Profil. Votre Bilan et vos statistiques
          restent accessibles à 100 %.
        </p>
      </Card>
    );
  }

  return (
    <Card
      padding="md"
      variant="default"
      data-myrte-screen="Onglet 4 : Bilan"
      data-myrte-type="form"
      data-myrte-label="Questionnaires J14 J28 Volet E"
    >
      <div className="proto-inline-between">
        <div>
          <StatusBadge tone={studyOptIn ? 'brand' : 'info'}>
            {studyOptIn
              ? 'Suivi d’étude actif · Questionnaires intégrés'
              : 'Aperçu démo (suivi désactivé dans le Profil)'}
          </StatusBadge>
          <h2 className="proto-card-title proto-mt-2">Points d’étape intégrés (J14 · J28)</h2>
        </div>
        <div className="proto-actions-row">
          {!studyOptIn ? (
            <Button variant="ghost" size="sm" onClick={() => setDemoOverrideOpen(false)}>
              Masquer l’aperçu
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" onClick={() => setDeferredMessage(true)}>
            Me le rappeler demain
          </Button>
        </div>
      </div>

      <p className="proto-card-text">
        Il n’y a ni bonne ni mauvaise réponse : ces retours évaluent l’application, sans jamais
        bloquer vos séances ou votre bilan.
      </p>

      {deferredMessage ? (
        <div className="proto-mt-2">
          <StatusBadge tone="info">
            Rappel reporté de 24 h sans aucune perte d’accès au Bilan.
          </StatusBadge>
        </div>
      ) : null}

      <div className="proto-segment proto-mt-3" role="tablist" aria-label="Jalons d'étude">
        {(
          [
            ['j14', 'Point J14–J18 (A, B, C)'],
            ['j28', 'Bilan J28–J32 (Volet D)'],
            ['volet_e', 'Volet E · Pause 14 j'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={jalon === id}
            className={`proto-segment__btn ${jalon === id ? 'proto-segment__btn--active' : ''}`.trim()}
            onClick={() => {
              setSubmittedNotice(null);
              setJalon(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div key={jalon} className="proto-view-pane">
        {jalon === 'j14' ? (
          <div className="proto-stack proto-mt-3">
            <div className="proto-drawer">
              <strong>Volet B · Rappel dynamique personnalisé (fenêtre de 2 semaines)</strong>
              <div className="proto-field">
                <label htmlFor="j14-b1" className="proto-field__label">
                  B1 · Tenue de votre Semaine-Type sur les 2 dernières semaines ({b1Score}/10)
                </label>
                <input
                  id="j14-b1"
                  type="range"
                  min={1}
                  max={10}
                  value={b1Score}
                  onChange={(e) => setB1Score(Number(e.target.value))}
                />
              </div>
              {capGoal ? (
                <p className="proto-card-text">
                  <strong>Objectif suivi :</strong> {capGoal.title} — actuel {capGoal.currentValue}/
                  {capGoal.targetValue} {capGoal.unit}.
                </p>
              ) : null}
              {wbGoal ? (
                <p className="proto-card-text">
                  <strong>Repère bien-être :</strong> « {wbGoal.title} » — {wbGoal.currentValue}/10.
                </p>
              ) : null}
            </div>

            <div className="proto-grid proto-grid--3" style={{ alignItems: 'end' }}>
              <div className="proto-field">
                <label htmlFor="j14-c1" className="proto-field__label">
                  C1 · Charge de saisie ({c1Load}/5)
                </label>
                <input
                  id="j14-c1"
                  type="range"
                  min={1}
                  max={5}
                  value={c1Load}
                  onChange={(e) => setC1Load(Number(e.target.value))}
                />
              </div>
              <div className="proto-field">
                <label htmlFor="j14-c2a" className="proto-field__label">
                  C2a · Utilité Adaptation &amp; Plan B
                </label>
                <select
                  id="j14-c2a"
                  className="proto-input"
                  value={c2aPlanB}
                  onChange={(e) => setC2aPlanB(e.target.value)}
                >
                  <option value="5">5 · Tout à fait utile</option>
                  <option value="4">4 · Utile</option>
                  <option value="3">3 · Moyen</option>
                  <option value="none">Non utilisé</option>
                </select>
              </div>
              <div className="proto-field">
                <label htmlFor="j14-c4" className="proto-field__label">
                  C4 · Pression ressentie ({c4Pressure}/5)
                </label>
                <input
                  id="j14-c4"
                  type="range"
                  min={1}
                  max={5}
                  value={c4Pressure}
                  onChange={(e) => setC4Pressure(Number(e.target.value))}
                />
              </div>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setSubmittedNotice('Réponses J14 enregistrées et anonymisées.')}
            >
              Valider le point J14
            </Button>
          </div>
        ) : null}

        {jalon === 'j28' ? (
          <div className="proto-stack proto-mt-3">
            <div className="proto-field">
              <label htmlFor="j28-d1" className="proto-field__label">
                D1 · Aide globale apportée par Myrte ({d1Global} / 10)
              </label>
              <input
                id="j28-d1"
                type="range"
                min={0}
                max={10}
                value={d1Global}
                onChange={(e) => setD1Global(Number(e.target.value))}
              />
            </div>

            <div className="proto-field">
              <span className="proto-field__label">
                D2 · Situation face à un imprévu sur ces 4 semaines (H1) :
              </span>
              <div className="proto-stack">
                {D2_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`proto-goal-pick ${d2Choice === opt ? 'proto-goal-pick--active' : ''}`.trim()}
                    onClick={() => setD2Choice(opt)}
                  >
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="proto-field">
              <span className="proto-field__label">
                D4 · Effet différencié par mécanisme social (D4a Motivation / D4b Maintien) :
              </span>
              <div className="proto-stack">
                {H2_SOCIAL_MECHANISMS.map((mech) => (
                  <div key={mech.id} className="proto-friend-row">
                    <strong>{mech.label}</strong>
                    <div className="proto-actions-row">
                      <select
                        aria-label={`D4a Motivation ${mech.label}`}
                        className="proto-select"
                        value={d4aMap[mech.id] ?? 'Non utilisé'}
                        onChange={(e) =>
                          setD4aMap((prev) => ({ ...prev, [mech.id]: e.target.value as D4Rating }))
                        }
                      >
                        {(['Favorable', 'Neutre', 'Défavorable', 'Non utilisé'] as const).map(
                          (r) => (
                            <option key={r} value={r}>
                              D4a: {r}
                            </option>
                          ),
                        )}
                      </select>
                      <select
                        aria-label={`D4b Maintien ${mech.label}`}
                        className="proto-select"
                        value={d4bMap[mech.id] ?? 'Non utilisé'}
                        onChange={(e) =>
                          setD4bMap((prev) => ({ ...prev, [mech.id]: e.target.value as D4Rating }))
                        }
                      >
                        {(['Favorable', 'Neutre', 'Défavorable', 'Non utilisé'] as const).map(
                          (r) => (
                            <option key={r} value={r}>
                              D4b: {r}
                            </option>
                          ),
                        )}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                setSubmittedNotice(
                  'Bilan J28 (Volet D complet) simulé sans bloquer vos statistiques.',
                )
              }
            >
              Simuler validation Bilan J28
            </Button>
          </div>
        ) : null}

        {jalon === 'volet_e' ? (
          <div className="proto-stack proto-mt-3">
            <p className="proto-card-text">
              Déclenché en priorité (30 secondes) uniquement après 14 jours consécutifs sans
              connexion, sans aucun terme médical :
            </p>
            <div className="proto-stack">
              {VOLET_E_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`proto-goal-pick ${voletEChoice === opt ? 'proto-goal-pick--active' : ''}`.trim()}
                  onClick={() => setVoletEChoice(opt)}
                >
                  <span>{opt}</span>
                </button>
              ))}
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                setSubmittedNotice(`Volet E enregistré (« ${voletEChoice} »). Merci !`)
              }
            >
              Envoyer ce retour 30 s
            </Button>
          </div>
        ) : null}
      </div>

      {submittedNotice ? (
        <div className="proto-mt-2">
          <StatusBadge tone="success" icon={<CheckCircleIcon size={13} />}>
            {submittedNotice}
          </StatusBadge>
        </div>
      ) : null}
    </Card>
  );
}

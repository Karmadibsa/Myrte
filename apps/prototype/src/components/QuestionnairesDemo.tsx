import { useEffect, useState, type JSX } from 'react';
import { Button, Card, CheckCircleIcon, StatusBadge } from '@myrte/ui';
import type { GoalRecord } from '../data/cercle-axel-seed';
import {
  deferQuestionnaireBanner,
  saveQuestionnaireSubmission,
  type PrototypeStoreState,
} from '../state/prototype-store';
import { useTablistKeyDown } from '../utils/a11y-hooks';

export type QuestionnaireMilestoneId = 't0' | 'j14' | 'j28' | 'j42' | 'voletE';

export interface QuestionnairesDemoProps {
  personaGoals: readonly GoalRecord[];
  studyOptIn: boolean;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
  initialJalon?: QuestionnaireMilestoneId;
}

const VOLET_A_LABELS: readonly string[] = [
  'A1 · Planification des créneaux à l’avance',
  'A2 · Anticipation via un Plan B préparé à froid',
  'A3 · Capacité à adapter/décaler plutôt qu’abandonner',
  'A4 · Bienveillance sans culpabilité si une séance saute',
  'A5 · Motivation intrinsèque (plaisir et sens)',
  'A6 · Sentiment de confiance pour tenir son rythme',
  'A7 · Soutien ressenti par mes proches',
];

const D2_OPTIONS: readonly string[] = [
  'Aucun imprévu rencontré',
  'Oui, séance maintenue telle que prévue malgré l’imprévu',
  'Oui, séance adaptée, décalée ou plan de secours activé',
  'Oui, séance annulée sans modification',
];

const H2_SOCIAL_MECHANISMS: readonly { id: string; label: string }[] = [
  { id: 'circle', label: 'Cercle d’amis & encouragements' },
  { id: 'sos', label: 'Bouton SOS « Coup de mou »' },
  { id: 'outings', label: 'Sorties collectives locales' },
  { id: 'challenges', label: 'Défis en binôme ou en équipe' },
  { id: 'coop', label: 'Défi coopératif global' },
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

function buildDefaultVoletA(existing?: Record<string, number>): Record<string, number> {
  const base: Record<string, number> = { A1: 4, A2: 4, A3: 4, A4: 4, A5: 4, A6: 4, A7: 4 };
  return existing ? { ...base, ...existing } : base;
}

export function QuestionnairesDemo({
  personaGoals,
  studyOptIn,
  store,
  onUpdateStore,
  initialJalon = 'j14',
}: QuestionnairesDemoProps): JSX.Element {
  const [jalon, setJalon] = useState<QuestionnaireMilestoneId>(initialJalon);
  const [demoOverrideOpen, setDemoOverrideOpen] = useState(false);

  useEffect(() => {
    setJalon(initialJalon);
  }, [initialJalon]);

  const qState = store.questionnaires;
  const isReadOnlyPreview = !studyOptIn;
  const todayIso = new Date().toISOString().slice(0, 10);
  const isDeferredActive = Boolean(qState.deferredUntil && todayIso < qState.deferredUntil);

  // J14 state (hydrated from persisted store)
  const [j14VoletA, setJ14VoletA] = useState<Record<string, number>>(() =>
    buildDefaultVoletA(qState.j14?.voletA),
  );
  const [b1Score, setB1Score] = useState<number>(qState.j14?.b1Score ?? 8);
  const [c1Load, setC1Load] = useState<number>(qState.j14?.c1Load ?? 2);
  const [c2aPlanB, setC2aPlanB] = useState<string>(qState.j14?.c2aPlanB ?? '5');
  const [c2bGuides, setC2bGuides] = useState<string>(qState.j14?.c2bGuides ?? '4');
  const [c3Social, setC3Social] = useState<Record<string, string>>(
    qState.j14?.c3SocialEffect ?? {
      circle: '4',
      sos: '5',
      outings: '4',
      challenges: '3',
      coop: '4',
    },
  );
  const [c4Pressure, setC4Pressure] = useState<number>(qState.j14?.c4Pressure ?? 1);
  const [c5OpenNote, setC5OpenNote] = useState<string>(qState.j14?.c5OpenNote ?? '');

  // J28 state (hydrated from persisted store)
  const [j28VoletA, setJ28VoletA] = useState<Record<string, number>>(() =>
    buildDefaultVoletA(qState.j28?.voletA),
  );
  const [d1Global, setD1Global] = useState<number>(qState.j28?.d1Global ?? 8);
  const [d2Choice, setD2Choice] = useState<string>(qState.j28?.d2Choice ?? D2_OPTIONS[2]!);
  const [d2Story, setD2Story] = useState<string>(qState.j28?.d2Story ?? '');
  const [d3Adjusted, setD3Adjusted] = useState<'no' | 'yes'>(qState.j28?.d3AdjustedRoutine ?? 'no');
  const [d3Detail, setD3Detail] = useState<string>(qState.j28?.d3Detail ?? '');
  const [d4aMap, setD4aMap] = useState<Record<string, D4Rating>>(
    (qState.j28?.d4aMap as Record<string, D4Rating>) ?? {
      circle: 'Favorable',
      sos: 'Favorable',
      outings: 'Favorable',
      challenges: 'Neutre',
      coop: 'Favorable',
    },
  );
  const [d4bMap, setD4bMap] = useState<Record<string, D4Rating>>(
    (qState.j28?.d4bMap as Record<string, D4Rating>) ?? {
      circle: 'Favorable',
      sos: 'Favorable',
      outings: 'Favorable',
      challenges: 'Non utilisé',
      coop: 'Neutre',
    },
  );
  const [d4PressureAlert, setD4PressureAlert] = useState<boolean>(
    qState.j28?.d4PressureAlert ?? false,
  );
  const [d5Favorite, setD5Favorite] = useState<string>(qState.j28?.d5FavoriteFeature ?? '');
  const [d5Improve, setD5Improve] = useState<string>(qState.j28?.d5MainImprovement ?? '');

  // J42+ state
  const [j42B1, setJ42B1] = useState<number>(qState.j42?.b1Score ?? 8);
  const [j42C1, setJ42C1] = useState<number>(qState.j42?.c1Load ?? 2);
  const [j42PlanB, setJ42PlanB] = useState<string>(qState.j42?.c2aPlanB ?? '5');
  const [j42Guides, setJ42Guides] = useState<string>(qState.j42?.c2bGuides ?? '4');
  const [j42Note, setJ42Note] = useState<string>(qState.j42?.openNote ?? '');

  // Volet E state
  const [voletEReasons, setVoletEReasons] = useState<string[]>(
    qState.voletE?.selectedReasons ?? [VOLET_E_OPTIONS[0]!],
  );
  const [voletEOtherText, setVoletEOtherText] = useState<string>(
    qState.voletE?.reasonOtherText ?? '',
  );
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const handleJalonKeyDown = useTablistKeyDown<QuestionnaireMilestoneId>(
    ['t0', 'j14', 'j28', 'j42', 'voletE'],
    jalon,
    (nextId) => {
      setSubmittedNotice(null);
      setJalon(nextId);
    },
  );

  const capGoal = personaGoals.find((g) => g.category === 'sport_cap');
  const wbGoal = personaGoals.find((g) => g.category === 'wellbeing');

  const isSavedMap: Record<QuestionnaireMilestoneId, boolean> = {
    t0: Boolean(qState.t0),
    j14: Boolean(qState.j14),
    j28: Boolean(qState.j28),
    j42: Boolean(qState.j42),
    voletE: Boolean(qState.voletE),
  };

  if (!studyOptIn && !demoOverrideOpen) {
    return (
      <Card
        padding="md"
        variant="subtle"
        data-myrte-screen="Onglet 4 : Bilan"
        data-myrte-type="form"
        data-myrte-label="Questionnaires J0 J14 J28 J42 Volet E"
      >
        <div className="proto-inline-between">
          <div>
            <StatusBadge tone="info">Hors étude</StatusBadge>
            <h2 className="proto-card-title proto-mt-2">Questionnaires désactivés</h2>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setDemoOverrideOpen(true)}>
            Afficher un aperçu
          </Button>
        </div>
        <p className="proto-card-text proto-mt-2">
          Participation à l’étude désactivée dans votre Profil. Votre Bilan et vos statistiques
          restent accessibles à 100 %.
        </p>
      </Card>
    );
  }

  const renderVoletAFields = (
    values: Record<string, number>,
    onChange: (key: string, val: number) => void,
  ): JSX.Element => (
    <div className="proto-stack-sm">
      <span className="proto-field__label">Volet A (1 = Pas du tout · 5 = Tout à fait)</span>
      {VOLET_A_LABELS.map((label, idx) => {
        const key = `A${idx + 1}`;
        const cur = values[key] ?? 4;
        return (
          <div key={key} className="proto-scale-row">
            <span className="proto-card-text">{label}</span>
            <div className="proto-scale-pills" role="group" aria-label={label}>
              {[1, 2, 3, 4, 5].map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`proto-scale-btn ${cur === val ? 'proto-scale-btn--active' : ''}`.trim()}
                  onClick={() => onChange(key, val)}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );

  const toggleVoletEOption = (opt: string): void => {
    setVoletEReasons((prev) =>
      prev.includes(opt)
        ? prev.length > 1
          ? prev.filter((item) => item !== opt)
          : prev
        : [...prev, opt],
    );
  };

  return (
    <Card
      padding="md"
      variant="default"
      data-myrte-screen="Onglet 4 : Bilan"
      data-myrte-type="form"
      data-myrte-label="Questionnaires J0 J14 J28 J42 Volet E"
    >
      <div className="proto-inline-between">
        <div>
          <h2 className="proto-card-title">
            Suivi d’étude intégré (J0 · J14 · J28 · J42+ · Volet E)
          </h2>
          <p className="proto-history-meta">
            Réponses sauvegardées dans ce navigateur et incluses dans votre export RGPD.
          </p>
        </div>
        <div className="proto-actions-row">
          {!studyOptIn ? (
            <Button variant="ghost" size="sm" onClick={() => setDemoOverrideOpen(false)}>
              Masquer l’aperçu
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onUpdateStore(deferQuestionnaireBanner(store))}
            >
              Me le rappeler demain
            </Button>
          )}
        </div>
      </div>

      {isReadOnlyPreview ? (
        <div className="proto-callout proto-callout--info proto-mt-2" role="note">
          <strong>Aperçu en lecture seule (hors étude)</strong> — Aucune réponse n’est enregistrée
          tant que vous n’avez pas ré-adhéré à l’étude dans Profil.
        </div>
      ) : null}

      {isDeferredActive && qState.deferredUntil ? (
        <div className="proto-mt-2">
          <StatusBadge tone="info">
            Rappel reporté jusqu’au {qState.deferredUntil} sans bloquer l’application.
          </StatusBadge>
        </div>
      ) : null}

      <div className="proto-jalon-grid proto-mt-3" role="tablist" aria-label="Jalons d'étude">
        {(
          [
            ['t0', 'J0 (T0)', 'Initial'],
            ['j14', 'J14–J18', '4–5 min'],
            ['j28', 'J28–J32', '5–8 min'],
            ['j42', 'J42+', 'Continu'],
            ['voletE', 'Volet E', 'Pause 14 j'],
          ] as const
        ).map(([id, label, hint]) => {
          const active = jalon === id;
          const saved = isSavedMap[id];
          return (
            <button
              key={id}
              id={`jalon-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`jalon-panel-${id}`}
              tabIndex={active ? 0 : -1}
              className={`proto-jalon-card ${active ? 'proto-jalon-card--active' : ''}`.trim()}
              onKeyDown={handleJalonKeyDown}
              onClick={() => {
                setSubmittedNotice(null);
                setJalon(id);
              }}
            >
              <span className="proto-jalon-card__top">
                <strong>{label}</strong>
                {saved ? <CheckCircleIcon size={13} /> : null}
              </span>
              <span className="proto-jalon-card__sub">{saved ? 'Enregistré' : hint}</span>
            </button>
          );
        })}
      </div>

      <div
        key={jalon}
        id={`jalon-panel-${jalon}`}
        role="tabpanel"
        aria-labelledby={`jalon-tab-${jalon}`}
        className="proto-view-pane"
      >
        {jalon === 't0' ? (
          <div className="proto-stack proto-mt-3">
            {qState.t0 ? (
              <div className="proto-drawer">
                <StatusBadge tone="success">
                  Enregistré le {qState.t0.submittedAt.slice(0, 10)}
                </StatusBadge>
                <p className="proto-card-text proto-mt-2">
                  <strong>Profil initial :</strong> {qState.t0.ageBand} · {qState.t0.sportSituation}{' '}
                  · {qState.t0.rhythm4Weeks}
                </p>
                <p className="proto-card-text">
                  <strong>Note tenue initiale (B1) :</strong> {qState.t0.b1Note}/10 · Obstacles :{' '}
                  {qState.t0.habitualObstacles.join(', ') || 'Aucun'}
                </p>
              </div>
            ) : (
              <div className="proto-callout proto-callout--info">
                <p className="proto-card-text">
                  Le questionnaire T0 est rempli lors de l’accueil J0 (accessible via le sélecteur «
                  Nouvel inscrit · J0 » en barre supérieure).
                </p>
              </div>
            )}
          </div>
        ) : null}

        {jalon === 'j14' ? (
          <div className="proto-stack proto-mt-3">
            <div className="proto-drawer">
              <div className="proto-field">
                <label htmlFor="j14-b1" className="proto-field__label">
                  Volet B1 · Tenue de votre Semaine-Type sur 2 semaines ({b1Score}/10)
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
                  <strong>Objectif suivi (B2) :</strong> {capGoal.title} — actuel{' '}
                  {capGoal.currentValue}/{capGoal.targetValue} {capGoal.unit}.
                </p>
              ) : null}
              {wbGoal ? (
                <p className="proto-card-text">
                  <strong>Repère bien-être (B3) :</strong> « {wbGoal.title} » —{' '}
                  {wbGoal.currentValue}/10.
                </p>
              ) : null}
            </div>

            {renderVoletAFields(j14VoletA, (key, val) =>
              setJ14VoletA((prev) => ({ ...prev, [key]: val })),
            )}

            <div className="proto-grid proto-grid--2">
              <div className="proto-field">
                <label htmlFor="j14-c1" className="proto-field__label">
                  C1 · Charge de saisie perçue ({c1Load}/5)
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
                <label htmlFor="j14-c4" className="proto-field__label">
                  C4 · Absence de pression ({c4Pressure}/5)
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

            <div className="proto-grid proto-grid--2">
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
                  <option value="2">2 · Peu utile</option>
                  <option value="1">1 · Pas du tout utile</option>
                  <option value="none">Non utilisé</option>
                </select>
              </div>
              <div className="proto-field">
                <label htmlFor="j14-c2b" className="proto-field__label">
                  C2b · Utilité fiches repères (« Le saviez-vous ? »)
                </label>
                <select
                  id="j14-c2b"
                  className="proto-input"
                  value={c2bGuides}
                  onChange={(e) => setC2bGuides(e.target.value)}
                >
                  <option value="5">5 · Très éclairantes</option>
                  <option value="4">4 · Utiles</option>
                  <option value="3">3 · Moyennes</option>
                  <option value="2">2 · Peu utiles</option>
                  <option value="1">1 · Pas utiles</option>
                  <option value="none">Non consultées</option>
                </select>
              </div>
            </div>

            <div className="proto-field">
              <span className="proto-field__label">
                C3 · Effet perçu des 5 mécanismes sociaux :
              </span>
              <div className="proto-stack-sm">
                {H2_SOCIAL_MECHANISMS.map((m) => (
                  <div key={m.id} className="proto-friend-row">
                    <span>{m.label}</span>
                    <select
                      aria-label={`Effet C3 ${m.label}`}
                      className="proto-select"
                      value={c3Social[m.id] ?? 'none'}
                      onChange={(e) => setC3Social((prev) => ({ ...prev, [m.id]: e.target.value }))}
                    >
                      <option value="5">5 · Très aidant</option>
                      <option value="4">4 · Aidant</option>
                      <option value="3">3 · Neutre</option>
                      <option value="2">2 · Peu aidant</option>
                      <option value="1">1 · Gênant</option>
                      <option value="none">Non utilisé</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="proto-field">
              <label htmlFor="j14-c5" className="proto-field__label">
                C5 · Remarque libre à mi-parcours (facultatif)
              </label>
              <textarea
                id="j14-c5"
                rows={2}
                className="proto-textarea"
                placeholder="Ce qui aide le plus ou ce qui gêne encore…"
                value={c5OpenNote}
                onChange={(e) => setC5OpenNote(e.target.value)}
              />
            </div>

            {!isReadOnlyPreview ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onUpdateStore(
                    saveQuestionnaireSubmission(store, 'j14', {
                      submittedAt: new Date().toISOString(),
                      voletA: j14VoletA,
                      b1Score,
                      c1Load,
                      c2aPlanB,
                      c2bGuides,
                      c3SocialEffect: c3Social,
                      c4Pressure,
                      c5OpenNote: c5OpenNote.trim(),
                    }),
                  );
                  setSubmittedNotice('Réponses J14 enregistrées et persistées dans votre profil.');
                }}
              >
                Enregistrer le point J14
              </Button>
            ) : null}
          </div>
        ) : null}

        {jalon === 'j28' ? (
          <div className="proto-stack proto-mt-3">
            {renderVoletAFields(j28VoletA, (key, val) =>
              setJ28VoletA((prev) => ({ ...prev, [key]: val })),
            )}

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
                D2 · Situation face à un imprévu sur ces 4 semaines :
              </span>
              <div className="proto-stack-sm">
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
              <textarea
                rows={2}
                className="proto-textarea proto-mt-2"
                aria-label="Court récit d'imprévu D2"
                placeholder="Facultatif : décrivez brièvement un exemple d’imprévu vécu…"
                value={d2Story}
                onChange={(e) => setD2Story(e.target.value)}
              />
            </div>

            <div className="proto-field">
              <span className="proto-field__label">
                D3 · Avez-vous ajusté votre Semaine-Type au fil du mois ?
              </span>
              <div className="proto-segment" role="group" aria-label="Ajustement routine D3">
                <button
                  type="button"
                  className={`proto-segment__btn ${d3Adjusted === 'no' ? 'proto-segment__btn--active' : ''}`.trim()}
                  onClick={() => setD3Adjusted('no')}
                >
                  Non, gardée telle quelle
                </button>
                <button
                  type="button"
                  className={`proto-segment__btn ${d3Adjusted === 'yes' ? 'proto-segment__btn--active' : ''}`.trim()}
                  onClick={() => setD3Adjusted('yes')}
                >
                  Oui, ajustée
                </button>
              </div>
              {d3Adjusted === 'yes' ? (
                <input
                  type="text"
                  className="proto-input proto-mt-2"
                  aria-label="Précision sur l'ajustement de votre Semaine-Type"
                  placeholder="Précisez comment (ex. passé de 4 à 3 séances, ajouté créneau midi)"
                  value={d3Detail}
                  onChange={(e) => setD3Detail(e.target.value)}
                />
              ) : null}
            </div>

            <div className="proto-field">
              <span className="proto-field__label">
                D4a / D4b · Effet par mécanisme social (Motivation / Maintien) :
              </span>
              <div className="proto-stack-sm">
                {H2_SOCIAL_MECHANISMS.map((mech) => (
                  <div key={mech.id} className="proto-friend-row">
                    <strong>{mech.label}</strong>
                    <div className="proto-actions-row">
                      <select
                        aria-label={`Motivation ${mech.label}`}
                        className="proto-select"
                        value={d4aMap[mech.id] ?? 'Non utilisé'}
                        onChange={(e) =>
                          setD4aMap((prev) => ({ ...prev, [mech.id]: e.target.value as D4Rating }))
                        }
                      >
                        {(['Favorable', 'Neutre', 'Défavorable', 'Non utilisé'] as const).map(
                          (r) => (
                            <option key={r} value={r}>
                              Motivation : {r}
                            </option>
                          ),
                        )}
                      </select>
                      <select
                        aria-label={`Maintien ${mech.label}`}
                        className="proto-select"
                        value={d4bMap[mech.id] ?? 'Non utilisé'}
                        onChange={(e) =>
                          setD4bMap((prev) => ({ ...prev, [mech.id]: e.target.value as D4Rating }))
                        }
                      >
                        {(['Favorable', 'Neutre', 'Défavorable', 'Non utilisé'] as const).map(
                          (r) => (
                            <option key={r} value={r}>
                              Maintien : {r}
                            </option>
                          ),
                        )}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
              <label className="proto-check-row proto-mt-2">
                <input
                  type="checkbox"
                  checked={d4PressureAlert}
                  onChange={(e) => setD4PressureAlert(e.target.checked)}
                />
                <span>Signaler une pression sociale ressentie sur l’un de ces mécanismes</span>
              </label>
            </div>

            <div className="proto-two-cols">
              <div className="proto-field">
                <label htmlFor="j28-d5-fav" className="proto-field__label">
                  D5 · Fonctionnalité préférée
                </label>
                <input
                  id="j28-d5-fav"
                  type="text"
                  className="proto-input"
                  placeholder="Ex. Plan B en 1 clic, Sankey…"
                  value={d5Favorite}
                  onChange={(e) => setD5Favorite(e.target.value)}
                />
              </div>
              <div className="proto-field">
                <label htmlFor="j28-d5-imp" className="proto-field__label">
                  D5 · Amélioration principale attendue
                </label>
                <input
                  id="j28-d5-imp"
                  type="text"
                  className="proto-input"
                  placeholder="Ex. Saisie rapide, rappels…"
                  value={d5Improve}
                  onChange={(e) => setD5Improve(e.target.value)}
                />
              </div>
            </div>

            {!isReadOnlyPreview ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onUpdateStore(
                    saveQuestionnaireSubmission(store, 'j28', {
                      submittedAt: new Date().toISOString(),
                      voletA: j28VoletA,
                      d1Global,
                      d2Choice,
                      d2Story: d2Story.trim(),
                      d3AdjustedRoutine: d3Adjusted,
                      d3Detail: d3Detail.trim(),
                      d4aMap,
                      d4bMap,
                      d4PressureAlert,
                      d5FavoriteFeature: d5Favorite.trim(),
                      d5MainImprovement: d5Improve.trim(),
                    }),
                  );
                  setSubmittedNotice('Bilan J28 enregistré et persisté dans votre profil.');
                }}
              >
                Valider le bilan J28
              </Button>
            ) : null}
          </div>
        ) : null}

        {jalon === 'j42' ? (
          <div className="proto-stack proto-mt-3">
            <p className="proto-card-text">
              Suivi continu facultatif tous les 14 jours après J28 (Volets B et C) jusqu’à la
              clôture d’avril 2027.
            </p>
            <div className="proto-grid proto-grid--2">
              <div className="proto-field">
                <label htmlFor="j42-b1" className="proto-field__label">
                  Tenue sur les 2 dernières semaines ({j42B1}/10)
                </label>
                <input
                  id="j42-b1"
                  type="range"
                  min={1}
                  max={10}
                  value={j42B1}
                  onChange={(e) => setJ42B1(Number(e.target.value))}
                />
              </div>
              <div className="proto-field">
                <label htmlFor="j42-c1" className="proto-field__label">
                  Charge de saisie actuelle ({j42C1}/5)
                </label>
                <input
                  id="j42-c1"
                  type="range"
                  min={1}
                  max={5}
                  value={j42C1}
                  onChange={(e) => setJ42C1(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="proto-grid proto-grid--2">
              <div className="proto-field">
                <label htmlFor="j42-planb" className="proto-field__label">
                  Utilité Plan B / Adaptation
                </label>
                <select
                  id="j42-planb"
                  className="proto-select"
                  value={j42PlanB}
                  onChange={(e) => setJ42PlanB(e.target.value)}
                >
                  <option value="5">5 · Tout à fait utile</option>
                  <option value="4">4 · Utile</option>
                  <option value="3">3 · Moyen</option>
                  <option value="2">2 · Peu utile</option>
                  <option value="none">Non utilisé</option>
                </select>
              </div>
              <div className="proto-field">
                <label htmlFor="j42-guides" className="proto-field__label">
                  Utilité fiches repères
                </label>
                <select
                  id="j42-guides"
                  className="proto-select"
                  value={j42Guides}
                  onChange={(e) => setJ42Guides(e.target.value)}
                >
                  <option value="4">4 · Utiles</option>
                  <option value="3">3 · Moyennes</option>
                  <option value="none">Non consultées</option>
                </select>
              </div>
            </div>
            <div className="proto-field">
              <label htmlFor="j42-note" className="proto-field__label">
                Note libre post-étude (facultatif)
              </label>
              <textarea
                id="j42-note"
                rows={2}
                className="proto-textarea"
                placeholder="Comment l'outil s'intègre-t-il après le premier mois ?"
                value={j42Note}
                onChange={(e) => setJ42Note(e.target.value)}
              />
            </div>
            {!isReadOnlyPreview ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onUpdateStore(
                    saveQuestionnaireSubmission(store, 'j42', {
                      submittedAt: new Date().toISOString(),
                      b1Score: j42B1,
                      c1Load: j42C1,
                      c2aPlanB: j42PlanB,
                      c2bGuides: j42Guides,
                      openNote: j42Note.trim(),
                    }),
                  );
                  setSubmittedNotice('Suivi continu J42+ enregistré.');
                }}
              >
                Enregistrer le suivi J42+
              </Button>
            ) : null}
          </div>
        ) : null}

        {jalon === 'voletE' ? (
          <div className="proto-stack proto-mt-3">
            <p className="proto-card-text">
              Micro-formulaire prioritaire déclenché après 14 jours sans connexion (30 s, aucune
              donnée médicale) :
            </p>
            <div className="proto-stack-sm">
              {VOLET_E_OPTIONS.map((opt) => {
                const selected = voletEReasons.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    className={`proto-goal-pick ${selected ? 'proto-goal-pick--active' : ''}`.trim()}
                    aria-pressed={selected}
                    onClick={() => toggleVoletEOption(opt)}
                  >
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {voletEReasons.includes(VOLET_E_OPTIONS[5]!) ? (
              <div className="proto-field">
                <label htmlFor="volet-e-other" className="proto-field__label">
                  Précision optionnelle (pourquoi l’application ne convenait pas)
                </label>
                <textarea
                  id="volet-e-other"
                  rows={2}
                  className="proto-textarea"
                  placeholder="Facultatif : quelques mots libres…"
                  value={voletEOtherText}
                  onChange={(e) => setVoletEOtherText(e.target.value)}
                />
              </div>
            ) : null}

            {!isReadOnlyPreview ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onUpdateStore(
                    saveQuestionnaireSubmission(store, 'voletE', {
                      submittedAt: new Date().toISOString(),
                      selectedReasons: voletEReasons,
                      reasonOtherText: voletEOtherText.trim(),
                    }),
                  );
                  setSubmittedNotice('Retour Volet E enregistré et persisté.');
                }}
              >
                Envoyer ce retour
              </Button>
            ) : null}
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

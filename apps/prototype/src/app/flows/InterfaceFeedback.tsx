/* Formulaire de retour sur l'interface, en fin de test (3 étapes).
   1. Les champs : un exemple vivant de chaque type de champ du design system, à essayer,
      puis « est-ce clair ? » (les valeurs saisies ne sont ni gardées ni envoyées).
   2. Les repères : « où irais-tu pour… ? » (navigation), comparée à l'onglet attendu.
   3. L'avis global (UMUX-Lite, texte libre) et le contact facultatif.
   Les champs viennent de @myrte/ui (kit) : ils prendront seuls le style du design system. */
import { useState, type JSX } from 'react';
import {
  ActionButton,
  ChoiceChips,
  FormGroup,
  NumberStepper,
  OptionChecklist,
  OptionList,
  ProgressSteps,
  RangeSlider,
  SegmentedControl,
  TextAreaRow,
  TextFieldRow,
  Toggle,
} from '@myrte/ui';
import {
  umuxLite,
  type Clarity,
  type FieldClarity,
  type FinalAnswers,
  type FindAnswer,
  type Tester,
} from '../tracking';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CLARITY = [
  { id: 'clear', label: 'Clair' },
  { id: 'unsure', label: 'J’ai hésité' },
  { id: 'confusing', label: 'Pas clair' },
] as const;

type FieldId =
  'option_list' | 'option_checklist' | 'segmented' | 'slider' | 'stepper' | 'toggle' | 'text';

interface FieldSpec {
  id: FieldId;
  title: string;
  ask: string;
}

export const FIELD_SPECS: readonly FieldSpec[] = [
  { id: 'option_list', title: 'Liste à choix unique', ask: 'Choisis ta situation.' },
  {
    id: 'option_checklist',
    title: 'Liste à choix multiples',
    ask: 'Coche ce qui freine ta semaine.',
  },
  { id: 'segmented', title: 'Choix court (segmenté)', ask: 'Choisis une échéance.' },
  { id: 'slider', title: 'Curseur', ask: 'Indique ton ressenti, de −5 à +5.' },
  { id: 'stepper', title: 'Pas à pas', ask: 'Règle le nombre de séances par semaine.' },
  { id: 'toggle', title: 'Interrupteur', ask: 'Active ou coupe le rappel du dimanche.' },
  { id: 'text', title: 'Champ texte', ask: 'Écris un titre court (rien n’est gardé).' },
];

interface FindTask {
  id: string;
  task: string;
  expected: TabId;
}
type TabId = 'today' | 'circle' | 'goals' | 'bilan' | 'profile';

const TABS: readonly { id: TabId | 'unknown'; label: string }[] = [
  { id: 'today', label: 'Aujourd’hui' },
  { id: 'circle', label: 'Cercle' },
  { id: 'goals', label: 'Objectifs' },
  { id: 'bilan', label: 'Bilan' },
  { id: 'profile', label: 'Profil' },
  { id: 'unknown', label: 'Je ne sais pas' },
];

export const FIND_TASKS: readonly FindTask[] = [
  { id: 'move', task: 'Décaler la séance de ce soir', expected: 'today' },
  { id: 'friend', task: 'Voir si un ami a bougé aujourd’hui', expected: 'circle' },
  { id: 'weight', task: 'Noter mon poids, en privé', expected: 'goals' },
  { id: 'saved', task: 'Voir combien de séances j’ai sauvées ce mois-ci', expected: 'bilan' },
  { id: 'export', task: 'Télécharger mes données', expected: 'profile' },
];

const SITUATIONS = [
  { id: 'restart', label: 'Je reprends après une pause' },
  { id: 'irregular', label: 'Je pratique de façon irrégulière' },
  { id: 'regular', label: 'Je pratique déjà régulièrement' },
] as const;
const BRAKES = [
  { id: 'tired', label: 'Fatigue' },
  { id: 'work', label: 'Travail' },
  { id: 'weather', label: 'Météo' },
  { id: 'none', label: 'Rien de particulier' },
] as const;
const DEADLINES = [
  { id: 'own', label: 'Sans date limite' },
  { id: 'period', label: 'Période' },
  { id: 'date', label: 'Date' },
] as const;

const frSigned = (v: number): string => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '0');

export function InterfaceFeedbackForm({
  tester,
  onSend,
}: {
  tester: Tester;
  onSend: (f: FinalAnswers, extra: Partial<Tester>) => void;
}): JSX.Element {
  const [step, setStep] = useState(1);

  /* Exemples vivants : valeurs locales, jamais envoyées. */
  const [situation, setSituation] = useState<(typeof SITUATIONS)[number]['id'] | null>(null);
  const [brakes, setBrakes] = useState<Array<(typeof BRAKES)[number]['id']>>([]);
  const [deadline, setDeadline] = useState<(typeof DEADLINES)[number]['id']>('own');
  const [feeling, setFeeling] = useState<number | null>(null);
  const [sessions, setSessions] = useState(3);
  const [reminder, setReminder] = useState(true);
  const [title, setTitle] = useState('');
  const [touched, setTouched] = useState<Partial<Record<FieldId, boolean>>>({});
  const [clarity, setClarity] = useState<Partial<Record<FieldId, Clarity>>>({});
  const touch = (id: FieldId): void => setTouched((t) => (t[id] ? t : { ...t, [id]: true }));

  const [found, setFound] = useState<Partial<Record<string, string>>>({});

  const [u1, setU1] = useState<number | null>(null);
  const [u2, setU2] = useState<number | null>(null);
  const [liked, setLiked] = useState('');
  const [disliked, setDisliked] = useState('');
  const [comment, setComment] = useState('');
  const [email, setEmail] = useState('');
  const [recontact, setRecontact] = useState(false);
  const needEmail = !tester.email;
  const emailOk = !email.trim() || EMAIL.test(email.trim());

  const widget = (id: FieldId): JSX.Element => {
    switch (id) {
      case 'option_list':
        return (
          <OptionList
            label="Ta situation"
            options={SITUATIONS}
            value={situation}
            onChange={(v) => {
              touch(id);
              setSituation(v);
            }}
          />
        );
      case 'option_checklist':
        return (
          <OptionChecklist
            label="Ce qui freine ta semaine"
            options={BRAKES}
            value={brakes}
            exclusive="none"
            onChange={(v) => {
              touch(id);
              setBrakes(v);
            }}
          />
        );
      case 'segmented':
        return (
          <SegmentedControl
            label="Échéance"
            options={DEADLINES}
            value={deadline}
            onChange={(v) => {
              touch(id);
              setDeadline(v);
            }}
          />
        );
      case 'slider':
        return (
          <RangeSlider
            label="Ressenti, de −5 à +5"
            min={-5}
            max={5}
            value={feeling}
            format={frSigned}
            lowLabel="Très dur"
            highLabel="Très bien"
            onChange={(v) => {
              touch(id);
              setFeeling(v);
            }}
          />
        );
      case 'stepper':
        return (
          <NumberStepper
            label="Séances par semaine"
            value={sessions}
            min={1}
            max={7}
            unit="par semaine"
            onChange={(v) => {
              touch(id);
              setSessions(v);
            }}
          />
        );
      case 'toggle':
        return (
          <Toggle
            label="Rappel doux du dimanche"
            hint="Un seul message, jamais culpabilisant."
            checked={reminder}
            onChange={(v) => {
              touch(id);
              setReminder(v);
            }}
          />
        );
      case 'text':
        return (
          <TextFieldRow
            id="fb-sample-title"
            label="Titre court"
            value={title}
            maxLength={60}
            onChange={(v) => {
              touch(id);
              setTitle(v);
            }}
          />
        );
    }
  };

  const fieldsDone = FIELD_SPECS.every((f) => clarity[f.id] !== undefined);
  const findDone = FIND_TASKS.every((t) => found[t.id] !== undefined);
  const umuxDone = u1 !== null && u2 !== null && emailOk;

  const send = (): void => {
    const fields: FieldClarity[] = FIELD_SPECS.map((f) => ({
      field: f.id,
      clarity: clarity[f.id] ?? 'skipped',
      touched: Boolean(touched[f.id]),
    }));
    const findability: FindAnswer[] = FIND_TASKS.map((t) => ({
      task: t.task,
      answer: found[t.id] ?? 'unknown',
      expected: t.expected,
      correct: found[t.id] === t.expected,
    }));
    onSend(
      {
        umuxNeeds: u1 ?? 1,
        umuxEasy: u2 ?? 1,
        liked: liked.trim(),
        disliked: disliked.trim(),
        comment: comment.trim(),
        fields,
        findability,
      },
      needEmail && email.trim()
        ? { email: email.trim().slice(0, 120), recontactConsent: recontact }
        : {},
    );
  };

  return (
    <div className="if-form">
      <ProgressSteps current={step} total={3} label="Retour sur l’interface" />

      {step === 1 ? (
        <>
          <h3 className="h3">Les champs</h3>
          <p className="small">
            Essaie chaque champ, puis dis-nous s’il était clair. Ce que tu choisis ici n’est pas
            enregistré.
          </p>
          {FIELD_SPECS.map((f) => (
            <section key={f.id} className="if-field" aria-label={f.title}>
              <FormGroup title={f.title} titleAs="h3" footer={f.ask}>
                {widget(f.id)}
              </FormGroup>
              <ChoiceChips
                label={`${f.title} : était-ce clair ?`}
                options={CLARITY}
                value={clarity[f.id] ?? null}
                onChange={(v) => {
                  if (v && !Array.isArray(v)) setClarity((c) => ({ ...c, [f.id]: v }));
                }}
              />
            </section>
          ))}
          <ActionButton
            variant="primary"
            size="l"
            disabled={!fieldsDone}
            onClick={() => setStep(2)}
          >
            Continuer
          </ActionButton>
          {!fieldsDone ? (
            <p className="small muted">
              Il reste {FIELD_SPECS.filter((f) => clarity[f.id] === undefined).length} champ(s) à
              juger.
            </p>
          ) : null}
        </>
      ) : null}

      {step === 2 ? (
        <>
          <h3 className="h3">Les repères</h3>
          <p className="small">
            Sans rouvrir l’appli : dans quel onglet irais-tu en premier ? Il n’y a pas de mauvaise
            réponse, c’est l’appli qu’on teste.
          </p>
          {FIND_TASKS.map((t) => (
            <FormGroup key={t.id} title={t.task} titleAs="h3">
              <OptionList
                label={t.task}
                options={TABS}
                value={(found[t.id] ?? null) as TabId | 'unknown' | null}
                onChange={(v) => setFound((f) => ({ ...f, [t.id]: v }))}
                columns={2}
              />
            </FormGroup>
          ))}
          <div className="if-nav">
            <ActionButton variant="secondary" size="l" onClick={() => setStep(1)}>
              Retour
            </ActionButton>
            <ActionButton
              variant="primary"
              size="l"
              disabled={!findDone}
              onClick={() => setStep(3)}
            >
              Continuer
            </ActionButton>
          </div>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <h3 className="h3">Ton avis</h3>
          <RangeSlider
            label="Myrte répond à mes besoins"
            min={1}
            max={7}
            value={u1}
            onChange={setU1}
            lowLabel="Pas du tout d’accord"
            highLabel="Tout à fait d’accord"
          />
          <RangeSlider
            label="Myrte est facile à utiliser"
            min={1}
            max={7}
            value={u2}
            onChange={setU2}
            lowLabel="Pas du tout d’accord"
            highLabel="Tout à fait d’accord"
          />
          {u1 !== null && u2 !== null ? (
            <p className="small muted">Ta note globale : {umuxLite(u1, u2)} sur 100.</p>
          ) : null}
          <FormGroup title="En quelques mots" titleAs="h3">
            <TextAreaRow
              id="fb-liked"
              label="Ce qui t’a plu (facultatif)"
              value={liked}
              onChange={setLiked}
              maxLength={600}
            />
            <TextAreaRow
              id="fb-disliked"
              label="Ce qui t’a gêné ou manqué (facultatif)"
              value={disliked}
              onChange={setDisliked}
              maxLength={600}
            />
            <TextAreaRow
              id="fb-comment"
              label="Autre chose ? (facultatif)"
              value={comment}
              onChange={setComment}
              maxLength={600}
            />
          </FormGroup>
          {needEmail ? (
            <FormGroup title="Pour la bêta" titleAs="h3">
              <TextFieldRow
                id="fb-email"
                label="Ton e-mail (facultatif)"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={setEmail}
                maxLength={120}
                {...(!emailOk ? { error: 'Cette adresse ne semble pas valide.' } : {})}
              />
              {email.trim() ? (
                <Toggle
                  label="On peut me recontacter"
                  hint="Pour la bêta ou un court échange."
                  checked={recontact}
                  onChange={setRecontact}
                />
              ) : null}
            </FormGroup>
          ) : null}
          <div className="if-nav">
            <ActionButton variant="secondary" size="l" onClick={() => setStep(2)}>
              Retour
            </ActionButton>
            <ActionButton variant="primary" size="l" disabled={!umuxDone} onClick={send}>
              Envoyer mes réponses
            </ActionButton>
          </div>
        </>
      ) : null}
    </div>
  );
}

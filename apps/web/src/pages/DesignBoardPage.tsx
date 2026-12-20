import { useState, type ReactNode } from 'react';
import {
  ActionButton as Button,
  ChoiceChips,
  EmptyState,
  FormGroup,
  InfoRow,
  InlineNotice,
  LargeTitle,
  NavRow,
  NumberStepper,
  OptionChecklist,
  OptionList,
  ProgressSteps,
  RangeSlider,
  ScaleSlider,
  Segmented,
  SegmentedControl,
  Stepper,
  Switch,
  TargetIcon,
  TextAreaRow,
  TextFieldRow,
  Toggle,
  TopBar,
  BellIcon,
  ShieldCheckIcon,
  CalendarCheckIcon,
  SunIcon,
} from '@myrte/ui';
import { setThemePreference, useThemePreference, type ThemePreference } from '../app/useWebTheme';

/* Board where Axel compares the current components with the proposed "calm" kit,
   on the same data, and comments with "Bug ou idée ?". Not linked from the menu. */

const SITUATIONS = [
  { id: 'restarting', label: 'Je reprends après une pause' },
  { id: 'irregular', label: 'Je pratique de façon irrégulière' },
  { id: 'regular', label: 'Je pratique déjà régulièrement' },
] as const;
type Situation = (typeof SITUATIONS)[number]['id'];

const AGES = [
  { id: '18_24', label: '18 à 24 ans' },
  { id: '25_34', label: '25 à 34 ans' },
  { id: '35_44', label: '35 à 44 ans' },
  { id: '45_54', label: '45 à 54 ans' },
] as const;
type Age = (typeof AGES)[number]['id'];

const BRAKES = [
  { id: 'tired', label: 'Fatigue' },
  { id: 'work', label: 'Travail' },
  { id: 'time', label: 'Manque de temps' },
  { id: 'weather', label: 'Météo' },
  { id: 'none', label: 'Rien de particulier' },
] as const;
type Brake = (typeof BRAKES)[number]['id'];

const DEADLINES = [
  { id: 'own_pace', label: 'Sans date limite' },
  { id: 'period', label: 'Période' },
  { id: 'date', label: 'Date' },
] as const;
type Deadline = (typeof DEADLINES)[number]['id'];

const THEMES = [
  { id: 'system', label: 'Appareil' },
  { id: 'light', label: 'Clair' },
  { id: 'dark', label: 'Sombre' },
] as const;

function Pair({
  title,
  use,
  before,
  after,
}: {
  title: string;
  use: string;
  before: ReactNode;
  after: ReactNode;
}) {
  return (
    <article className="board-pair" aria-label={title}>
      <header>
        <h2>{title}</h2>
        <p>{use}</p>
      </header>
      <div className="board-cols">
        <div className="board-col" data-side="before">
          <p className="board-tag">Actuel</p>
          {before}
        </div>
        <div className="board-col" data-side="after">
          <p className="board-tag">Proposé</p>
          {after}
        </div>
      </div>
    </article>
  );
}

export function DesignBoardPage() {
  const preference = useThemePreference();
  const [situation, setSituation] = useState<Situation | null>('irregular');
  const [age, setAge] = useState<Age | null>(null);
  const [brakes, setBrakes] = useState<Brake[]>(['work']);
  const [deadline, setDeadline] = useState<Deadline>('own_pace');
  const [agree, setAgree] = useState<number | null>(null);
  const [agreeOld, setAgreeOld] = useState<number | null>(null);
  const [distance, setDistance] = useState<number | null>(6.5);
  const [sessions, setSessions] = useState(3);
  const [remind, setRemind] = useState(true);
  const [quiet, setQuiet] = useState(false);
  const [title, setTitle] = useState('Courir 10 km en une sortie');
  const [today, setToday] = useState('6,5');
  const [target, setTarget] = useState('1O');
  const [note, setNote] = useState('');

  return (
    <div className="board">
      <div className="board-intro">
        <LargeTitle eyebrow="Planche des composants">Myrte calme</LargeTitle>
        <p>
          À gauche, les composants d’aujourd’hui. À droite, la version proposée, sur les mêmes
          données. Touche, fais glisser, passe en sombre, puis dis ce que tu en penses avec « Bug ou
          idée ? » directement sur l’élément.
        </p>
        <SegmentedControl
          label="Thème de la planche"
          options={THEMES}
          value={preference}
          onChange={(next) => setThemePreference(next as ThemePreference)}
        />
      </div>

      <Pair
        title="Choix unique"
        use="Une seule réponse possible : situation, tranche d’âge."
        before={
          <div className="q-choices" role="radiogroup" aria-label="Ta situation (actuel)">
            {SITUATIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={situation === item.id}
                className="q-choice"
                onClick={() => setSituation(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        }
        after={
          <>
            <OptionList
              label="Ta situation avec le sport"
              options={SITUATIONS}
              value={situation}
              onChange={setSituation}
            />
            <OptionList
              label="Ta tranche d’âge"
              options={AGES}
              value={age}
              onChange={setAge}
              columns={2}
            />
          </>
        }
      />

      <Pair
        title="Choix multiples"
        use="Plusieurs réponses : ce qui te freine, ce qui aide, ce qui bloque."
        before={
          <ChoiceChips
            label="Ce qui te freine (actuel)"
            options={BRAKES}
            value={brakes}
            multiple
            onChange={(next) => setBrakes((next as Brake[] | null) ?? [])}
          />
        }
        after={
          <OptionChecklist
            label="Qu’est-ce qui te freine d’habitude ?"
            options={BRAKES}
            value={brakes}
            onChange={setBrakes}
            exclusive="none"
          />
        }
      />

      <Pair
        title="Sélecteur segmenté"
        use="2 à 4 options courtes et exclusives : échéance, période, thème."
        before={
          <Segmented
            label="Échéance (actuel)"
            options={DEADLINES}
            value={deadline}
            onChange={setDeadline}
          />
        }
        after={
          <SegmentedControl
            label="Échéance"
            options={DEADLINES}
            value={deadline}
            onChange={setDeadline}
          />
        }
      />

      <Pair
        title="Curseur"
        use="Une note sur une échelle, ou une valeur d’objectif. Il part vide pour ne rien suggérer."
        before={
          <ScaleSlider
            min={1}
            max={5}
            value={agreeOld}
            onChange={setAgreeOld}
            label="Je planifie mes séances (actuel)"
            lowLabel="Pas du tout d’accord"
            highLabel="Tout à fait d’accord"
          />
        }
        after={
          <>
            <RangeSlider
              min={1}
              max={5}
              value={agree}
              onChange={setAgree}
              label="Je planifie précisément mes jours et créneaux de sport"
              lowLabel="Pas du tout d’accord"
              highLabel="Tout à fait d’accord"
              emptyHint="Fais glisser ou touche un chiffre"
            />
            <RangeSlider
              min={0}
              max={12.5}
              step={0.5}
              value={distance}
              onChange={setDistance}
              label="Ta plus longue sortie"
              lowLabel="0 km"
              highLabel="Cap : 10 km"
              marks={false}
              format={(value) => `${value.toLocaleString('fr-FR')} km`}
            />
          </>
        }
      />

      <Pair
        title="Nombre"
        use="Un petit nombre à régler : séances par semaine."
        before={
          <Stepper
            value={sessions}
            onChange={setSessions}
            min={1}
            max={7}
            unit="séances"
            label="Séances par semaine (actuel)"
          />
        }
        after={
          <FormGroup title="Ta semaine-type">
            <NumberStepper
              value={sessions}
              onChange={setSessions}
              min={1}
              max={7}
              label="Séances par semaine"
            />
          </FormGroup>
        }
      />

      <Pair
        title="Interrupteurs"
        use="Activer ou couper un réglage, avec son effet expliqué."
        before={
          <Switch
            checked={remind}
            onChange={setRemind}
            title="Rappel avant la séance (actuel)"
            hint="Une heure avant"
          />
        }
        after={
          <FormGroup title="Rappels" footer="Les rappels restent sur ton téléphone.">
            <Toggle
              checked={remind}
              onChange={setRemind}
              label="Rappel avant la séance"
              hint="Une heure avant"
            />
            <Toggle checked={quiet} onChange={setQuiet} label="Heures calmes la nuit" />
          </FormGroup>
        }
      />

      <Pair
        title="Champs"
        use="Saisir un titre, un nombre avec son unité, une phrase facultative. Exemple d’erreur inclus."
        before={
          <div className="board-old-fields">
            <label htmlFor="old-title">Ton objectif (actuel)</label>
            <input id="old-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <label htmlFor="old-today">Aujourd’hui</label>
            <input id="old-today" value={today} onChange={(e) => setToday(e.target.value)} />
          </div>
        }
        after={
          <FormGroup title="Ton objectif">
            <TextFieldRow
              id="new-title"
              label="Objectif"
              value={title}
              onChange={setTitle}
              maxLength={120}
            />
            <TextFieldRow
              id="new-today"
              label="Aujourd’hui"
              value={today}
              onChange={setToday}
              inputMode="decimal"
              suffix="km"
            />
            <TextFieldRow
              id="new-target"
              label="Visé"
              value={target}
              onChange={setTarget}
              inputMode="decimal"
              suffix="km"
              error="Écris un nombre, par exemple 10."
            />
            <TextAreaRow
              id="new-note"
              label="Un mot (facultatif)"
              value={note}
              onChange={setNote}
              maxLength={400}
              placeholder="Pourquoi cet objectif compte pour toi"
            />
          </FormGroup>
        }
      />

      <Pair
        title="Listes et réglages"
        use="Aller vers une page de réglage, lire une valeur."
        before={
          <nav className="board-old-links" aria-label="Réglages (actuel)">
            <a href="#activites">Mes activités</a>
            <a href="#confidentialite">Confidentialité</a>
            <a href="#affichage">Affichage</a>
          </nav>
        }
        after={
          <>
            <FormGroup title="Paramètres">
              <NavRow
                label="Mes activités"
                detail="4"
                icon={<CalendarCheckIcon size={16} />}
                href="#activites"
              />
              <NavRow
                label="Confidentialité"
                icon={<ShieldCheckIcon size={16} />}
                href="#confidentialite"
              />
              <NavRow
                label="Notifications"
                detail="Activées"
                icon={<BellIcon size={16} />}
                href="#notifications"
              />
              <NavRow
                label="Affichage"
                detail="Appareil"
                icon={<SunIcon size={16} />}
                href="#affichage"
              />
            </FormGroup>
            <FormGroup title="Ton étude">
              <InfoRow label="Code participant" value="P07" />
              <InfoRow label="Jour" value="J14" />
            </FormGroup>
          </>
        }
      />

      <Pair
        title="Boutons"
        use="Un seul bouton principal par écran ; les autres restent discrets."
        before={
          <div className="board-row">
            <button type="button" className="btn">
              Fait comme prévu
            </button>
            <button type="button" className="quiet">
              Décaler
            </button>
          </div>
        }
        after={
          <div className="board-stack">
            <Button variant="primary" size="l" block>
              Fait comme prévu
            </Button>
            <div className="board-row">
              <Button variant="secondary">Activer mon plan de secours</Button>
              <Button variant="plain">Décaler</Button>
            </div>
            <Button variant="danger">Quitter l’étude</Button>
          </div>
        }
      />

      <Pair
        title="Repères et états"
        use="Barre du haut, avancement, messages, écran vide."
        before={
          <div className="board-stack">
            <div className="q-progress">
              <div>
                <span>Vos habitudes</span>
                <span>3 / 10</span>
              </div>
              <div className="q-bar" style={{ ['--q-done' as string]: 0.3 }} />
            </div>
            <p role="status">Tes réponses sont bien enregistrées.</p>
          </div>
        }
        after={
          <div className="board-stack">
            <TopBar title="Questionnaire J14" trailing={<Button variant="plain">Quitter</Button>} />
            <ProgressSteps current={3} total={10} label="Avancement du questionnaire" />
            <InlineNotice tone="success">Tes réponses sont bien enregistrées.</InlineNotice>
            <InlineNotice tone="error" title="Envoi impossible">
              Vérifie ta connexion. Tes réponses restent sur cet écran.
            </InlineNotice>
            <EmptyState
              icon={<TargetIcon size={24} />}
              title="Aucun objectif pour l’instant"
              action={<Button variant="secondary">Ajouter un objectif</Button>}
            >
              Un seul suffit pour commencer.
            </EmptyState>
          </div>
        }
      />
    </div>
  );
}

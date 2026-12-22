import { GoalCurve } from '../goals/GoalCurve';
import { lazy, Suspense, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { Tabs, tabPanel } from '../app/Tabs';
import {
  CheckIcon,
  Collapse,
  LoadingState,
  PlusIcon,
  ScaleSlider,
  TargetIcon,
  useUndo,
} from '@myrte/ui';
import {
  createMyGoal,
  deleteMyGoal,
  getMyGoals,
  recordMyGoalProgress,
  setMyGoalStatus,
  type GoalRow,
} from '@myrte/database';
import {
  emptyGoalDraft,
  FLEXIBLE_PERIODS,
  formatGoalValue,
  GOAL_CATEGORIES,
  GOAL_IDEAS,
  goalDeadlineLabel,
  goalProgress,
  MAX_ACTIVE_GOALS,
  parseGoalNumber,
  readGoalDraft,
  requireGoals,
  type GoalDraft,
} from '../goals/goals';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';

const RoutinePanel = lazy(() =>
  import('../routine/RoutinePanel').then((module) => ({ default: module.RoutinePanel })),
);

type Panel = 'goals' | 'week';
const PANELS = [
  { id: 'goals', label: 'Objectifs' },
  { id: 'week', label: 'Semaine-type' },
] as const;

/** Onglet « Objectifs et routine » du cahier des charges (§9.4) : un volet à la fois. */
export function GoalsPage() {
  const [params, setParams] = useSearchParams();
  const panel: Panel = params.get('volet') === 'semaine' ? 'week' : 'goals';
  // Pendant une saisie, le titre et les volets s'effacent : une seule chose à l'écran.
  const [focused, setFocused] = useState(false);
  return (
    <section className="ak-page ak-goals" aria-labelledby="goals-title">
      <header className="ak-head" hidden={focused}>
        <h1 id="goals-title" className="h1">
          {panel === 'week' ? 'Ma semaine-type' : 'Objectifs'}
        </h1>
        <p className="lead">
          {panel === 'week'
            ? 'Vos séances habituelles, et leur Plan B.'
            : 'Des repères pour vous. Aucun autre utilisateur ne les voit.'}
        </p>
      </header>
      <div hidden={focused}>
        <Tabs
          name="goals"
          label="Objectifs et semaine-type"
          items={PANELS}
          value={panel}
          onChange={(next) =>
            setParams(next === 'week' ? { volet: 'semaine' } : {}, { replace: true })
          }
        />
      </div>
      <div {...tabPanel<Panel>('goals', 'goals', panel)}>
        <GoalList onEditing={setFocused} />
      </div>
      <div {...tabPanel<Panel>('goals', 'week', panel)}>
        {panel === 'week' ? (
          <Suspense fallback={<LoadingState label="Chargement de votre semaine-type…" />}>
            <RoutinePanel onEditing={setFocused} />
          </Suspense>
        ) : null}
      </div>
    </section>
  );
}

async function loadGoals(): Promise<GoalRow[]> {
  const result = await getMyGoals(supabase);
  if (result.error) throw result.error;
  return requireGoals(result.data);
}
const goalError = (cause: unknown) => publicErrorMessage(cause, 'goals');

type Run = (
  action: () => PromiseLike<{ error: unknown }>,
  done: string,
  after?: () => void,
) => Promise<void>;

function GoalCard({
  goal,
  busy,
  run,
  onDelete,
}: {
  goal: GoalRow;
  busy: boolean;
  run: Run;
  onDelete: (goal: GoalRow) => void;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const progress = goalProgress(goal);
  const category = GOAL_CATEGORIES.find((item) => item.id === goal.category);
  const wellbeing = goal.category === 'wellbeing';

  const [note, setNote] = useState<number | null>(null);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const number = wellbeing ? note : parseGoalNumber(value);
    if (number === null || number === undefined || (wellbeing && (number < 1 || number > 10))) {
      setError(
        wellbeing
          ? 'Faites glisser le curseur ou touchez un chiffre.'
          : 'Indiquez un nombre, par exemple 6,5.',
      );
      return;
    }
    setError(null);
    void run(
      () => recordMyGoalProgress(supabase, goal.id, number),
      `« ${goal.title} » est à jour.`,
      () => {
        setValue('');
        setNote(null);
        setOpen(false);
      },
    );
  }

  const active = goal.status === 'active';
  return (
    <li className="ak-card ak-goal" data-user-content>
      <div className="ak-goal-top">
        <div>
          <h3 className="h3">{goal.title}</h3>
          <p className="ak-fine">
            {category?.label} · {goalDeadlineLabel(goal)}
          </p>
        </div>
        {active ? (
          <button
            type="button"
            className="btn soft"
            aria-expanded={open}
            aria-controls={`goal-panel-${goal.id}`}
            onClick={() => setOpen(!open)}
          >
            {open ? 'Fermer' : 'Noter'}
          </button>
        ) : null}
      </div>
      {goal.current_value !== null ? (
        <p className="ak-goal-figures">
          <strong className="num">
            {wellbeing
              ? `${formatGoalValue(goal.current_value, null)} / 10`
              : formatGoalValue(goal.current_value, goal.unit)}
          </strong>
          {!wellbeing && goal.target_value !== null ? (
            <span> sur {formatGoalValue(goal.target_value, goal.unit)}</span>
          ) : null}
          {goal.start_value !== null && goal.start_value !== goal.current_value ? (
            <span>
              {' '}
              · départ à {formatGoalValue(goal.start_value, wellbeing ? null : goal.unit)}
            </span>
          ) : null}
        </p>
      ) : (
        <p className="ak-fine">Pas encore de point de départ noté.</p>
      )}
      {progress !== null ? (
        <progress max={100} value={progress} aria-label={`Progression : ${goal.title}`}>
          {progress} %
        </progress>
      ) : null}

      {active ? (
        <Collapse open={open} id={`goal-panel-${goal.id}`}>
          <div className="ak-goal-panel">
            <form className="ak-form" onSubmit={onSubmit} noValidate>
              {wellbeing ? (
                <ScaleSlider
                  min={1}
                  max={10}
                  value={note}
                  onChange={setNote}
                  label={`${goal.title} : votre note du jour`}
                  lowLabel="Très difficile"
                  highLabel="Très facile"
                />
              ) : (
                <div className="ak-field">
                  <label htmlFor={`goal-value-${goal.id}`}>Où en êtes-vous aujourd’hui ?</label>
                  <input
                    id={`goal-value-${goal.id}`}
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={9}
                    placeholder={goal.unit ?? ''}
                    value={value}
                    disabled={busy}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `goal-error-${goal.id}` : undefined}
                    onChange={(event) => setValue(event.target.value)}
                  />
                </div>
              )}
              {error ? (
                <p id={`goal-error-${goal.id}`} role="alert">
                  {error}
                </p>
              ) : null}
              <button type="submit" className="btn now" disabled={busy}>
                {wellbeing ? 'Enregistrer ma note' : 'Mettre à jour'}
              </button>
            </form>
            {goal.entries.length > 1 ? (
              <GoalCurve
                entries={goal.entries}
                target={goal.target_value}
                wellbeing={wellbeing}
                label={goal.title}
              />
            ) : null}
            <div className="ak-quiet">
              <button
                type="button"
                className="link"
                disabled={busy}
                onClick={() =>
                  void run(
                    () => setMyGoalStatus(supabase, goal.id, 'achieved'),
                    `« ${goal.title} » est atteint.`,
                  )
                }
              >
                <CheckIcon size={18} /> Objectif atteint
              </button>
              <button
                type="button"
                className="link"
                disabled={busy}
                onClick={() =>
                  void run(
                    () => setMyGoalStatus(supabase, goal.id, 'archived'),
                    `« ${goal.title} » est mis de côté.`,
                  )
                }
              >
                Mettre de côté
              </button>
            </div>
          </div>
        </Collapse>
      ) : (
        <div className="ak-quiet">
          <button
            type="button"
            className="link"
            disabled={busy}
            onClick={() =>
              void run(
                () => setMyGoalStatus(supabase, goal.id, 'active'),
                `« ${goal.title} » est repris.`,
              )
            }
          >
            Reprendre
          </button>
          <button type="button" className="link" disabled={busy} onClick={() => onDelete(goal)}>
            Supprimer
          </button>
        </div>
      )}
    </li>
  );
}

const DEADLINES: readonly { id: GoalDraft['deadlineMode']; label: string }[] = [
  { id: 'own_pace', label: 'Sans date limite' },
  { id: 'flexible_period', label: 'Période souple' },
  { id: 'fixed_date', label: 'Date précise' },
];

/** Three short steps instead of one long form: type, wording, then numbers. */
function GoalForm({
  busy,
  run,
  onStart,
  onDone,
  onCancel,
}: {
  busy: boolean;
  run: Run;
  onStart: () => void;
  onDone: () => void;
  /** Absent quand il n'y a encore aucun objectif : rien vers quoi revenir. */
  onCancel?: (() => void) | undefined;
}) {
  const [picked, setPicked] = useState(false);
  const [draft, setDraft] = useState<GoalDraft>(emptyGoalDraft);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const wellbeing = draft.category === 'wellbeing';
  const patch = (change: Partial<GoalDraft>) =>
    setDraft((previous) => ({ ...previous, ...change }));
  const current = parseGoalNumber(draft.current);

  function goTo(next: number) {
    setError(null);
    setStep(next);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      titleRef.current?.focus({ preventScroll: true });
    });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (step === 1 && draft.title.trim().length < 3) {
      setError('Décrivez votre objectif en quelques mots, ou touchez une idée.');
      return;
    }
    if (step < 2) return goTo(step + 1);
    const read = readGoalDraft(draft);
    setError(read.error);
    if (!read.input) return;
    const input = read.input;
    void run(
      () => createMyGoal(supabase, input),
      `« ${input.title} » est ajouté.`,
      () => {
        setDraft(emptyGoalDraft);
        setPicked(false);
        setStep(0);
        onDone();
      },
    );
  }

  const titles = [
    'Quel type d’objectif ?',
    'Votre objectif, avec vos mots',
    wellbeing ? 'Où en êtes-vous aujourd’hui ?' : 'Vos repères et l’échéance',
  ];

  return (
    <form
      className="ak-form ak-goal-form"
      onSubmit={onSubmit}
      noValidate
      aria-labelledby="goal-form-title"
    >
      <div className="q-progress">
        <div>
          <span>Ajouter un objectif</span>
          <span>{step + 1} / 3</span>
        </div>
        <div
          className="q-bar"
          aria-hidden="true"
          style={{ '--q-done': (step + 1) / 3 } as CSSProperties}
        />
      </div>
      <h2 id="goal-form-title" className="h1" ref={titleRef} tabIndex={-1}>
        {titles[step]}
      </h2>

      {step === 0 ? (
        <div className="q-choices" role="radiogroup" aria-labelledby="goal-form-title">
          {GOAL_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={picked && draft.category === item.id}
              className="q-choice"
              onClick={() => {
                patch({ category: item.id, title: '', unit: '', current: '', target: '' });
                setPicked(true);
                onStart();
                goTo(1);
              }}
            >
              <span>
                <strong>{item.label}</strong>
                <br />
                <small>{item.hint}</small>
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {step === 1 ? (
        <>
          <div className="q-choices" role="group" aria-label="Idées d’objectifs">
            {GOAL_IDEAS[draft.category].map((idea) => (
              <button
                key={idea.title}
                type="button"
                className="q-choice"
                aria-pressed={draft.title === idea.title}
                onClick={() => patch({ title: idea.title, unit: idea.unit ?? '' })}
              >
                {idea.title}
              </button>
            ))}
          </div>
          <div className="ak-field">
            <label htmlFor="goal-title">Ou écrivez le vôtre</label>
            <input
              id="goal-title"
              maxLength={120}
              autoComplete="off"
              value={draft.title}
              onChange={(event) => patch({ title: event.target.value })}
            />
          </div>
        </>
      ) : null}

      {step === 2 ? (
        <>
          {wellbeing ? (
            <ScaleSlider
              min={1}
              max={10}
              value={typeof current === 'number' ? current : null}
              onChange={(next) => patch({ current: String(next) })}
              label={`${draft.title} : votre note aujourd’hui`}
              lowLabel="Très difficile"
              highLabel="Très facile"
              emptyHint="Facultatif : faites glisser ou touchez un chiffre"
            />
          ) : (
            <>
              <p>Chiffres facultatifs : ils servent à tracer votre courbe.</p>
              <div className="goal-numbers">
                <div className="ak-field">
                  <label htmlFor="goal-current">Aujourd’hui</label>
                  <input
                    id="goal-current"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={9}
                    value={draft.current}
                    onChange={(event) => patch({ current: event.target.value })}
                  />
                </div>
                <div className="ak-field">
                  <label htmlFor="goal-target">Visé</label>
                  <input
                    id="goal-target"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={9}
                    value={draft.target}
                    onChange={(event) => patch({ target: event.target.value })}
                  />
                </div>
                <div className="ak-field">
                  <label htmlFor="goal-unit">Unité</label>
                  <input
                    id="goal-unit"
                    maxLength={20}
                    autoComplete="off"
                    placeholder="km, séances…"
                    value={draft.unit}
                    onChange={(event) => patch({ unit: event.target.value })}
                  />
                </div>
              </div>
            </>
          )}
          <p id="goal-deadline-label">
            <strong>Échéance</strong>
          </p>
          <div
            className="q-choices is-three"
            role="radiogroup"
            aria-labelledby="goal-deadline-label"
          >
            {DEADLINES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={draft.deadlineMode === item.id}
                className="q-choice"
                onClick={() => patch({ deadlineMode: item.id })}
              >
                {item.label}
              </button>
            ))}
          </div>
          {draft.deadlineMode === 'flexible_period' ? (
            <div className="q-choices is-two" role="radiogroup" aria-label="Période souple">
              {FLEXIBLE_PERIODS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={draft.flexiblePeriod === item.id}
                  className="q-choice"
                  onClick={() => patch({ flexiblePeriod: item.id })}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
          {draft.deadlineMode === 'fixed_date' ? (
            <div className="ak-field">
              <label htmlFor="goal-due">Date visée</label>
              <input
                id="goal-due"
                type="date"
                value={draft.dueOn}
                onChange={(event) => patch({ dueOn: event.target.value })}
              />
            </div>
          ) : null}
        </>
      ) : null}

      {error ? <p role="alert">{error}</p> : null}
      {step === 0 && onCancel ? (
        <button type="button" className="btn soft big" onClick={onCancel}>
          Annuler
        </button>
      ) : null}
      {step > 0 ? (
        <div className="ak-setup-actions">
          <button type="button" className="btn soft big" onClick={() => goTo(step - 1)}>
            Retour
          </button>
          <button type="submit" className="btn now big" disabled={busy}>
            {busy ? 'Un instant…' : step === 2 ? 'Ajouter cet objectif' : 'Continuer'}
          </button>
        </div>
      ) : null}
    </form>
  );
}

function GoalList({ onEditing }: { onEditing: (editing: boolean) => void }) {
  const { data, error, phase, retry } = usePrivateRead(loadGoals, goalError);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [adding, setAddingState] = useState(false);
  const setAdding = (next: boolean) => {
    setAddingState(next);
    onEditing(next);
  };
  const [hiddenIds, setHiddenIds] = useState<readonly string[]>([]);
  const undo = useUndo();
  const lock = useRef(false);

  const run: Run = async (action, done, after) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setStatus(null);
    setActionError(null);
    try {
      const result = await action();
      if (result.error) throw result.error;
      after?.();
      setStatus(done);
      retry();
    } catch (cause) {
      setActionError(goalError(cause));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  function onDelete(goal: GoalRow) {
    // L'objectif disparaît tout de suite ; il n'est supprimé pour de bon qu'au bout de 5 secondes.
    const show = () => setHiddenIds((ids) => ids.filter((id) => id !== goal.id));
    setStatus(null);
    setActionError(null);
    setHiddenIds((ids) => [...ids, goal.id]);
    undo({
      message: `« ${goal.title} » est supprimé.`,
      onUndo: show,
      commit: async () => {
        try {
          const result = await deleteMyGoal(supabase, goal.id);
          if (result.error) throw result.error;
          retry();
        } catch (cause) {
          show();
          setActionError(goalError(cause));
        }
      },
    });
  }

  const active = data?.filter((goal) => goal.status === 'active') ?? [];
  const others =
    data?.filter((goal) => goal.status !== 'active' && !hiddenIds.includes(goal.id)) ?? [];
  const full = active.length >= MAX_ACTIVE_GOALS;
  // Sans objectif, la page s'ouvre directement sur le choix : un appui de moins.
  const formOpen = Boolean(data) && !full && (adding || active.length === 0);
  const showForm = formOpen || (adding && !data);

  return (
    <>
      {status ? <p role="status">{status}</p> : null}
      {actionError ? <p role="alert">{actionError}</p> : null}
      {phase === 'loading' && !data && !adding ? (
        <LoadingState label="Chargement de vos objectifs…" />
      ) : null}
      {error ? (
        <div className="ak-stack">
          <p role="alert">{error}</p>
          <button type="button" className="btn soft" onClick={retry}>
            Réessayer le chargement des objectifs
          </button>
        </div>
      ) : null}

      {data && !showForm ? (
        <>
          <ul className="ak-goal-list">
            {active.map((goal) => (
              <GoalCard key={goal.id} goal={goal} busy={busy} run={run} onDelete={onDelete} />
            ))}
          </ul>
          {full ? (
            <p className="ak-fine">
              Vous avez {MAX_ACTIVE_GOALS} objectifs en cours, c’est le maximum. Terminez-en un ou
              mettez-le de côté pour en ajouter un autre.
            </p>
          ) : (
            <button
              type="button"
              className="btn soft big"
              onClick={() => {
                setStatus(null);
                setAdding(true);
              }}
            >
              <PlusIcon size={18} /> Ajouter un objectif
            </button>
          )}
        </>
      ) : null}
      {showForm ? (
        // Gardé monté pendant un rechargement : la saisie n'est jamais perdue.
        <GoalForm
          busy={busy || !data}
          run={run}
          onStart={() => setAdding(true)}
          onDone={() => setAdding(false)}
          onCancel={active.length > 0 ? () => setAdding(false) : undefined}
        />
      ) : null}
      {data && others.length > 0 && !adding ? (
        <details className="more-details">
          <summary>
            <span>
              <TargetIcon size={18} /> Atteints ou mis de côté ({others.length})
            </span>
          </summary>
          <ul className="ak-goal-list">
            {others.map((goal) => (
              <GoalCard key={goal.id} goal={goal} busy={busy} run={run} onDelete={onDelete} />
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}

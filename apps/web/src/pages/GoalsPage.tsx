import { GoalCurve } from '../goals/GoalCurve';
import { useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ScaleSlider } from '@myrte/ui';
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

function GoalCard({ goal, busy, run }: { goal: GoalRow; busy: boolean; run: Run }) {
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
      },
    );
  }

  return (
    <li className="goal-card" data-user-content>
      <div>
        <h3>{goal.title}</h3>
        <p>
          {category?.label} · {goalDeadlineLabel(goal)}
        </p>
      </div>
      {goal.current_value !== null ? (
        <p className="goal-figures">
          <strong>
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
        <p>Pas encore de point de départ noté.</p>
      )}
      {goal.entries.length > 0 ? (
        <details className="more-details">
          <summary>Voir l’évolution</summary>
          <GoalCurve
            entries={goal.entries}
            target={goal.target_value}
            wellbeing={wellbeing}
            label={goal.title}
          />
        </details>
      ) : null}
      {progress !== null ? (
        <progress max={100} value={progress} aria-label={`Progression : ${goal.title}`}>
          {progress} %
        </progress>
      ) : null}

      {goal.status === 'active' ? (
        <>
          <form onSubmit={onSubmit} noValidate>
            {wellbeing ? (
              <>
                <ScaleSlider
                  min={1}
                  max={10}
                  value={note}
                  onChange={setNote}
                  label={`${goal.title} : votre note du jour`}
                  lowLabel="Très difficile"
                  highLabel="Très facile"
                />
                <button type="submit" disabled={busy}>
                  Enregistrer ma note
                </button>
              </>
            ) : (
              <>
                <label htmlFor={`goal-value-${goal.id}`}>Où en êtes-vous aujourd’hui ?</label>
                <div className="planb-input-row">
                  <input
                    id={`goal-value-${goal.id}`}
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={9}
                    value={value}
                    disabled={busy}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `goal-error-${goal.id}` : undefined}
                    onChange={(event) => setValue(event.target.value)}
                  />
                  <button type="submit" disabled={busy}>
                    Mettre à jour
                  </button>
                </div>
              </>
            )}
            {error ? (
              <p id={`goal-error-${goal.id}`} role="alert">
                {error}
              </p>
            ) : null}
          </form>
          <div className="goal-actions">
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() =>
                void run(
                  () => setMyGoalStatus(supabase, goal.id, 'achieved'),
                  `« ${goal.title} » est atteint.`,
                )
              }
            >
              Objectif atteint
            </button>
            <button
              type="button"
              className="quiet"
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
        </>
      ) : (
        <div className="goal-actions">
          <button
            type="button"
            className="quiet"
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
          <button
            type="button"
            className="quiet"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  `Supprimer « ${goal.title} » et toute sa progression ? C’est définitif.`,
                )
              )
                void run(() => deleteMyGoal(supabase, goal.id), `« ${goal.title} » est supprimé.`);
            }}
          >
            Supprimer
          </button>
        </div>
      )}
    </li>
  );
}

const DEADLINES: readonly { id: GoalDraft['deadlineMode']; label: string }[] = [
  { id: 'own_pace', label: 'À mon rythme' },
  { id: 'flexible_period', label: 'Période souple' },
  { id: 'fixed_date', label: 'Date précise' },
];

/** Three short steps instead of one long form: type, wording, then numbers. */
function GoalForm({ busy, run }: { busy: boolean; run: Run }) {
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
    requestAnimationFrame(() => titleRef.current?.focus());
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
        setStep(0);
      },
    );
  }

  const titles = [
    'Quel type d’objectif ?',
    'Votre objectif, avec vos mots',
    wellbeing ? 'Où en êtes-vous aujourd’hui ?' : 'Vos repères et l’échéance',
  ];

  return (
    <form className="goal-form" onSubmit={onSubmit} noValidate aria-labelledby="goal-form-title">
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
      <h2 id="goal-form-title" ref={titleRef} tabIndex={-1}>
        {titles[step]}
      </h2>

      {step === 0 ? (
        <div className="q-choices" role="radiogroup" aria-labelledby="goal-form-title">
          {GOAL_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={draft.category === item.id}
              className="q-choice"
              onClick={() => {
                patch({ category: item.id, title: '', unit: '', current: '', target: '' });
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
          <label htmlFor="goal-title">Ou écrivez le vôtre</label>
          <input
            id="goal-title"
            maxLength={120}
            autoComplete="off"
            value={draft.title}
            onChange={(event) => patch({ title: event.target.value })}
          />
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
                <div>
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
                <div>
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
                <div>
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
            <>
              <label htmlFor="goal-due">Date visée</label>
              <input
                id="goal-due"
                type="date"
                value={draft.dueOn}
                onChange={(event) => patch({ dueOn: event.target.value })}
              />
            </>
          ) : null}
        </>
      ) : null}

      {error ? <p role="alert">{error}</p> : null}
      {step > 0 ? (
        <div className="q-actions">
          <button type="button" className="quiet" onClick={() => goTo(step - 1)}>
            Retour
          </button>
          <button type="submit" disabled={busy}>
            {busy ? 'Un instant…' : step === 2 ? 'Ajouter cet objectif' : 'Continuer'}
          </button>
        </div>
      ) : null}
    </form>
  );
}

export function GoalsPage() {
  const { data, error, phase, retry } = usePrivateRead(loadGoals, goalError);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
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

  const active = data?.filter((goal) => goal.status === 'active') ?? [];
  const others = data?.filter((goal) => goal.status !== 'active') ?? [];

  return (
    <section aria-labelledby="goals-title">
      <h1 id="goals-title">Objectifs</h1>
      <p>Des repères pour vous, à votre rythme. Aucun autre utilisateur ne les voit.</p>
      {status ? <p role="status">{status}</p> : null}
      {actionError ? <p role="alert">{actionError}</p> : null}
      {phase === 'loading' ? <p>Chargement de vos objectifs…</p> : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <button type="button" onClick={retry}>
            Réessayer le chargement des objectifs
          </button>
        </div>
      ) : null}

      {data ? (
        <>
          <h2>En cours</h2>
          {active.length === 0 ? (
            <p>Aucun objectif en cours. Un seul suffit pour commencer.</p>
          ) : (
            <ul className="raw-list goal-list">
              {active.map((goal) => (
                <GoalCard key={goal.id} goal={goal} busy={busy} run={run} />
              ))}
            </ul>
          )}
          {others.length > 0 ? (
            <details>
              <summary>Atteints ou mis de côté ({others.length})</summary>
              <ul className="raw-list goal-list">
                {others.map((goal) => (
                  <GoalCard key={goal.id} goal={goal} busy={busy} run={run} />
                ))}
              </ul>
            </details>
          ) : null}
        </>
      ) : null}
      {data && active.length >= MAX_ACTIVE_GOALS ? (
        <p>
          Vous avez {MAX_ACTIVE_GOALS} objectifs en cours, c’est le maximum. Terminez-en un ou
          mettez-le de côté pour en ajouter un autre.
        </p>
      ) : (
        // Kept mounted while the list reloads, so that a draft is never lost.
        <GoalForm busy={busy || !data} run={run} />
      )}
    </section>
  );
}

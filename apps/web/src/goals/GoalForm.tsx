import { useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { ScaleSlider } from '@myrte/ui';
import { createMyGoal } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { DeadlineFields } from './DeadlineFields';
import {
  emptyGoalDraft,
  GOAL_CATEGORIES,
  GOAL_IDEAS,
  parseGoalNumber,
  readGoalDraft,
  RHYTHM_IDEAS,
  SPORT_IDEAS,
  type GoalDraft,
} from './goals';

export type Run = (
  action: () => PromiseLike<{ error: unknown }>,
  done: string,
  after?: () => void,
) => Promise<void>;

/** Three short steps instead of one long form: type, wording, then numbers. */
export function GoalForm({
  busy,
  run,
  onStart,
  onDone,
  onCancel,
  beforeStudy = false,
}: {
  busy: boolean;
  run: Run;
  onStart: () => void;
  onDone: () => void;
  /** Absent quand il n'y a encore aucun objectif : rien vers quoi revenir. */
  onCancel?: (() => void) | undefined;
  /** Juste avant le questionnaire d'arrivée : pas d'idée qui chiffre un rythme. */
  beforeStudy?: boolean;
}) {
  const [picked, setPicked] = useState(false);
  const [sport, setSport] = useState<string | null>(null);
  const [draft, setDraft] = useState<GoalDraft>(emptyGoalDraft);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const wellbeing = draft.category === 'wellbeing';
  const patch = (change: Partial<GoalDraft>) =>
    setDraft((previous) => ({ ...previous, ...change }));
  const current = parseGoalNumber(draft.current);
  const ideas: readonly { title: string; unit?: string }[] =
    (beforeStudy && draft.category === 'regularity' && RHYTHM_IDEAS) ||
    (draft.category === 'sport_cap' && SPORT_IDEAS.find((item) => item.sport === sport)?.ideas) ||
    GOAL_IDEAS[draft.category];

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
          {draft.category === 'sport_cap' ? (
            <div className="ak-pills" role="group" aria-label="Idées par sport">
              {SPORT_IDEAS.map((item) => (
                <button
                  key={item.sport}
                  type="button"
                  className="ak-pill"
                  aria-pressed={sport === item.sport}
                  onClick={() => setSport(sport === item.sport ? null : item.sport)}
                >
                  {item.sport}
                </button>
              ))}
            </div>
          ) : null}
          <div className="q-choices" role="group" aria-label="Idées d’objectifs">
            {ideas.map((idea) => (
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
          <DeadlineFields draft={draft} patch={patch} />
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

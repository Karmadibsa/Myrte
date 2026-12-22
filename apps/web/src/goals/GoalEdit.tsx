import { useState, type FormEvent } from 'react';
import type { GoalRow, GoalVisibility, updateMyGoal } from '@myrte/database';
import { SubView } from '../circle-feed/SubView';
import { DeadlineFields } from './DeadlineFields';
import { draftFromGoal, GOAL_VISIBILITIES, readGoalDraft, type GoalDraft } from './goals';

type Changes = Parameters<typeof updateMyGoal>[2];

/** Modifier un objectif : son but, son échéance, et qui peut le voir. */
export function GoalEdit({
  goal,
  busy,
  onBack,
  onSave,
}: {
  goal: GoalRow;
  busy: boolean;
  onBack: () => void;
  onSave: (input: Changes) => void;
}) {
  const [draft, setDraft] = useState(() => draftFromGoal(goal));
  const [visibility, setVisibility] = useState<GoalVisibility>(goal.visibility);
  const [error, setError] = useState<string | null>(null);
  const wellbeing = goal.category === 'wellbeing';
  // Une courbe compare la même chose dans le temps : l'intitulé se fige à la première valeur.
  const locked = goal.entries.length > 0;
  const patch = (change: Partial<GoalDraft>) => {
    setError(null);
    setDraft((current) => ({ ...current, ...change }));
  };

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const read = readGoalDraft(draft);
    setError(read.error);
    if (!read.input) return;
    const { title, unit, targetValue, deadlineMode, flexiblePeriod, dueOn } = read.input;
    onSave({
      title,
      unit,
      targetValue: wellbeing ? goal.target_value : targetValue,
      deadlineMode,
      flexiblePeriod,
      dueOn,
      visibility,
    });
  }

  return (
    <SubView
      back="Mes objectifs"
      onBack={onBack}
      title={locked ? goal.title : 'Modifier l’objectif'}
    >
      <form className="ak-form ak-goal-form" onSubmit={onSubmit} noValidate aria-busy={busy}>
        {locked ? (
          <p className="ak-fine">
            L’intitulé ne change plus, car des valeurs sont déjà notées. Pour suivre autre chose,
            ajoutez un objectif.
          </p>
        ) : (
          <div className="ak-field">
            <label htmlFor="goal-edit-title">Objectif</label>
            <input
              id="goal-edit-title"
              maxLength={120}
              autoComplete="off"
              value={draft.title}
              onChange={(event) => patch({ title: event.target.value })}
            />
          </div>
        )}
        {wellbeing ? null : (
          <div className="ak-pair">
            <div className="ak-field">
              <label htmlFor="goal-edit-target">
                Visé{locked && draft.unit ? ` (${draft.unit})` : ''}
              </label>
              <input
                id="goal-edit-target"
                inputMode="decimal"
                autoComplete="off"
                maxLength={9}
                value={draft.target}
                onChange={(event) => patch({ target: event.target.value })}
              />
            </div>
            {locked ? null : (
              <div className="ak-field">
                <label htmlFor="goal-edit-unit">Unité</label>
                <input
                  id="goal-edit-unit"
                  maxLength={20}
                  autoComplete="off"
                  value={draft.unit}
                  onChange={(event) => patch({ unit: event.target.value })}
                />
              </div>
            )}
          </div>
        )}
        <DeadlineFields draft={draft} patch={patch} />
        <p id="goal-visibility-label">
          <strong>Qui peut le voir ?</strong>
        </p>
        <div className="ak-pills" role="group" aria-labelledby="goal-visibility-label">
          {GOAL_VISIBILITIES.map((item) => (
            <button
              key={item.id}
              type="button"
              className="ak-pill"
              aria-pressed={visibility === item.id}
              onClick={() => setVisibility(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        {visibility === 'private' ? null : (
          <p className="ak-fine">
            Ils voient l’intitulé et où vous en êtes, jamais l’historique de vos valeurs.
          </p>
        )}
        <div className="ak-save">
          {error ? <p role="alert">{error}</p> : null}
          <button type="submit" className="btn now big" disabled={busy}>
            {busy ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </SubView>
  );
}

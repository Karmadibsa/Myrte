import { FLEXIBLE_PERIODS, type GoalDraft } from './goals';

const DEADLINES: readonly { id: GoalDraft['deadlineMode']; label: string }[] = [
  { id: 'own_pace', label: 'Sans date limite' },
  { id: 'flexible_period', label: 'Période souple' },
  { id: 'fixed_date', label: 'Date précise' },
];

/** Les trois échéances possibles, partagées par la création et la modification. */
export function DeadlineFields({
  draft,
  patch,
}: {
  draft: GoalDraft;
  patch: (change: Partial<GoalDraft>) => void;
}) {
  return (
    <>
      <p id="goal-deadline-label">
        <strong>Échéance</strong>
      </p>
      <div className="q-choices is-three" role="radiogroup" aria-labelledby="goal-deadline-label">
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
  );
}

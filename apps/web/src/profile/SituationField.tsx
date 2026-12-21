import type { PracticeProfileRow } from './situations';
import { SITUATIONS } from './situations';

type Situation = PracticeProfileRow['current_situation'];

/** Situation actuelle : cinq réponses visibles d'un coup, aucune choisie d'avance. */
export function SituationField({
  value,
  onChange,
  error,
}: {
  value: Situation | '';
  onChange: (next: Situation) => void;
  error?: string | undefined;
}) {
  return (
    <fieldset className="ak-outcomes" aria-describedby={error ? 'situation-error' : undefined}>
      <legend>Situation actuelle</legend>
      {SITUATIONS.map((item) => (
        <label key={item.id} className="ak-choice">
          <input
            type="radio"
            name="currentSituation"
            value={item.id}
            checked={value === item.id}
            onChange={() => onChange(item.id)}
          />
          <span>{item.label}</span>
        </label>
      ))}
      {error ? (
        <span role="alert" id="situation-error" className="field-error">
          {error}
        </span>
      ) : null}
    </fieldset>
  );
}

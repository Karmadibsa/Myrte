import { useId, type KeyboardEvent } from 'react';
import { elevationFieldsOf, labelsOf, type LabelGroup } from '@myrte/domain';
import type { CustomTagRow } from '@myrte/database';
import './labels.css';
import { toggle, type LabelsDraft } from './labels';

const MAX = 6;

/** Étiquettes du sport, étiquettes personnelles et dénivelé. Rien n'est coché d'avance. */
export function LabelPicker({
  group,
  tags,
  value,
  onChange,
  onLeaveField,
}: {
  group: LabelGroup;
  tags: readonly CustomTagRow[];
  value: LabelsDraft;
  onChange: (change: Partial<LabelsDraft>) => void;
  /** Le champ de dénivelé perd le focus : l'appelant peut enregistrer. */
  onLeaveField?: () => void;
}) {
  const id = useId();
  const fields = elevationFieldsOf(group);
  // Dans la fiche de séance, « Entrée » ne doit pas envoyer la réponse à la séance.
  const leaveOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    event.currentTarget.blur();
  };
  return (
    <div className="ak-stack ak-labels">
      <div className="ak-pills" role="group" aria-label="Type de séance">
        {labelsOf(group).map((label) => (
          <button
            key={label.key}
            type="button"
            className="ak-pill"
            aria-pressed={value.labels.includes(label.key)}
            onClick={() => onChange({ labels: toggle(value.labels, label.key) })}
          >
            {label.label}
          </button>
        ))}
      </div>
      {tags.length > 0 ? (
        <div className="ak-pills" role="group" aria-label="Mes étiquettes" data-user-content>
          {tags.map((tag) => {
            const chosen = value.tags.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                className="ak-pill"
                aria-pressed={chosen}
                disabled={!chosen && value.tags.length >= MAX}
                onClick={() => onChange({ tags: toggle(value.tags, tag.id) })}
              >
                {tag.label}
              </button>
            );
          })}
        </div>
      ) : null}
      {fields.gain ? (
        <div className="ak-pair">
          <div className="ak-field">
            <label htmlFor={`${id}-gain`}>Dénivelé montant (m D+)</label>
            <input
              id={`${id}-gain`}
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={value.gain}
              onChange={(event) => onChange({ gain: event.target.value })}
              onBlur={onLeaveField}
              onKeyDown={leaveOnEnter}
            />
          </div>
          {fields.loss ? (
            <div className="ak-field">
              <label htmlFor={`${id}-loss`}>Dénivelé descendant (m D−)</label>
              <input
                id={`${id}-loss`}
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={value.loss}
                onChange={(event) => onChange({ loss: event.target.value })}
                onBlur={onLeaveField}
                onKeyDown={leaveOnEnter}
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

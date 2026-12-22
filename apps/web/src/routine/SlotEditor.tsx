import { useState, type FormEvent } from 'react';
import { DAY_MOMENTS } from '@myrte/domain';
import type { RoutineSlot } from '@myrte/database';
import { CompanyPills, companyOptions } from '../session/CompanyPills';
import { readSlotDraft, WEEKDAYS, type SlotDraft } from './routine';

const PLAN_B_IDEAS = ['20 min à la maison', 'Une marche', 'Le lendemain matin'];

/** Un créneau : quoi, quel jour, quel moment, et le repli préparé. Rien n'est choisi d'avance. */
export function SlotEditor({
  initial,
  activities,
  busy,
  onSave,
  onDelete,
}: {
  initial: SlotDraft;
  activities: readonly { id: string; label: string }[];
  busy: boolean;
  onSave: (slot: Omit<RoutineSlot, 'activity_label'>) => void;
  onDelete?: (() => void) | undefined;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const patch = (change: Partial<SlotDraft>) => {
    setError(null);
    setDraft((current) => ({ ...current, ...change }));
  };

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const read = readSlotDraft(draft);
    setError(read.error);
    if (read.slot) onSave(read.slot);
  }

  const company = companyOptions.find((option) => option.id === draft.company)?.label;
  const details = [
    draft.duration && `${draft.duration} min`,
    draft.distance && `${draft.distance} km`,
    company,
  ].filter(Boolean);

  return (
    <form className="ak-form ak-slot-form" onSubmit={onSubmit} noValidate aria-busy={busy}>
      <div className="ak-field">
        <label htmlFor="slot-activity">Activité</label>
        <select
          id="slot-activity"
          value={draft.activityTypeId}
          onChange={(event) => patch({ activityTypeId: event.target.value })}
        >
          <option value="" disabled>
            Choisir une activité
          </option>
          {activities.map((activity) => (
            <option key={activity.id} value={activity.id}>
              {activity.label}
            </option>
          ))}
        </select>
      </div>

      <div role="group" aria-labelledby="slot-day" className="ak-slot-group">
        <p id="slot-day">Quel jour ?</p>
        <div className="ak-slot-days">
          {WEEKDAYS.map((day) => (
            <button
              key={day.id}
              type="button"
              className="ak-pill"
              aria-pressed={draft.day === day.id}
              aria-label={day.label}
              onClick={() => patch({ day: day.id })}
            >
              {day.short}
            </button>
          ))}
          <button
            type="button"
            className="ak-pill ak-slot-free"
            aria-pressed={draft.day === 'free'}
            onClick={() => patch({ day: 'free' })}
          >
            Selon la semaine
          </button>
        </div>
      </div>

      {typeof draft.day === 'number' ? (
        <div role="group" aria-labelledby="slot-moment" className="ak-slot-group">
          <p id="slot-moment">À quel moment ? (facultatif)</p>
          <div className="ak-pills">
            {[...DAY_MOMENTS, { value: 'time' as const, label: 'Heure précise' }].map((item) => (
              <button
                key={item.value}
                type="button"
                className="ak-pill"
                aria-pressed={draft.when === item.value}
                onClick={() => patch({ when: draft.when === item.value ? null : item.value })}
              >
                {item.label}
              </button>
            ))}
          </div>
          {draft.when === 'time' ? (
            <div className="ak-field">
              <label htmlFor="slot-time">Heure</label>
              <input
                id="slot-time"
                type="time"
                value={draft.time}
                onChange={(event) => patch({ time: event.target.value })}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="ak-field">
        <label htmlFor="slot-planb">Et si ce n’est pas possible ? Mon Plan B</label>
        <input
          id="slot-planb"
          maxLength={200}
          autoComplete="off"
          value={draft.planB}
          onChange={(event) => patch({ planB: event.target.value })}
        />
      </div>
      <div className="ak-pills" role="group" aria-label="Idées de Plan B">
        {PLAN_B_IDEAS.map((idea) => (
          <button
            key={idea}
            type="button"
            className="ak-pill"
            aria-pressed={draft.planB === idea}
            onClick={() => patch({ planB: idea })}
          >
            {idea}
          </button>
        ))}
      </div>

      <details className="more-details">
        <summary>
          {details.length > 0 ? details.join(' · ') : 'Durée, distance, avec qui (facultatif)'}
        </summary>
        <div className="ak-pair">
          <div className="ak-field">
            <label htmlFor="slot-duration">Durée (min)</label>
            <input
              id="slot-duration"
              inputMode="numeric"
              autoComplete="off"
              maxLength={5}
              value={draft.duration}
              onChange={(event) => patch({ duration: event.target.value })}
            />
          </div>
          <div className="ak-field">
            <label htmlFor="slot-distance">Distance (km)</label>
            <input
              id="slot-distance"
              inputMode="decimal"
              autoComplete="off"
              maxLength={9}
              value={draft.distance}
              onChange={(event) => patch({ distance: event.target.value })}
            />
          </div>
        </div>

        <CompanyPills
          label="Avec qui, d’habitude ?"
          value={draft.company}
          onChoose={(company) => patch({ company: draft.company === company ? null : company })}
        />
      </details>

      <div className="ak-save">
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit" className="btn now big" disabled={busy}>
          {busy ? 'Enregistrement…' : 'Enregistrer ce créneau'}
        </button>
      </div>
      {onDelete ? (
        <button
          type="button"
          className="link ak-aside ak-danger"
          disabled={busy}
          onClick={onDelete}
        >
          Retirer ce créneau
        </button>
      ) : null}
    </form>
  );
}

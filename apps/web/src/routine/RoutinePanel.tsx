import { useRef, useState } from 'react';
import { labelGroupOf } from '@myrte/domain';
import { ChevronRightIcon, LoadingState, PlusIcon, useUndo } from '@myrte/ui';
import {
  deleteMyRoutineSlot,
  getMyCustomTags,
  getMyRoutine,
  getMyRoutineDetails,
  getSystemAndOwnActivityTypes,
  saveMyRoutineSlot,
  setMyRoutineSlotDetails,
  type CustomTagRow,
  type Routine,
  type RoutineSlot,
  type RoutineSlotDetails,
  type SessionDetailsInput,
} from '@myrte/database';
import { SubView } from '../circle-feed/SubView';
import { requireCustomTags } from '../activities/custom-tags';
import {
  describeLabels,
  draftFromDetails,
  emptyLabels,
  requireRoutineDetails,
} from '../labels/labels';
import { formatDayLabel } from '../lib/format-planned';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';
import {
  draftFromSlot,
  MAX_SLOTS,
  newSlotDraft,
  requireRoutine,
  routineActivitiesSchema,
  slotMeasures,
  slotWhen,
  type RoutineActivity,
  type SlotDraft,
} from './routine';
import { SlotEditor } from './SlotEditor';
import './routine.css';

type Loaded = Routine & {
  activities: RoutineActivity[];
  details: RoutineSlotDetails[];
  tags: CustomTagRow[];
};

async function loadRoutine(): Promise<Loaded> {
  const [routine, activities, details, tags] = await Promise.all([
    getMyRoutine(supabase),
    getSystemAndOwnActivityTypes(supabase),
    getMyRoutineDetails(supabase),
    getMyCustomTags(supabase),
  ]);
  if (routine.error) throw routine.error;
  for (const result of [activities, details, tags]) if (result.error) throw result.error;
  return {
    ...requireRoutine(routine.data),
    activities: routineActivitiesSchema.parse(activities.data),
    details: requireRoutineDetails(details.data),
    tags: requireCustomTags(tags.data),
  };
}
const routineError = (cause: unknown) => publicErrorMessage(cause, 'session');

/** La semaine habituelle (CDC V2 §4) : ses créneaux deviennent les séances des semaines à venir. */
export function RoutinePanel({ onEditing }: { onEditing: (editing: boolean) => void }) {
  const { data, error, phase, retry } = usePrivateRead(loadRoutine, routineError);
  // L'écran garde sa dernière lecture pendant un rechargement : rien ne clignote.
  const kept = useRef<Loaded | null>(null);
  if (data) kept.current = data;
  const shown = data ?? (phase === 'loading' ? kept.current : null);
  const [draft, setDraft] = useState<SlotDraft | null>(null);
  const [sports, setSports] = useState<readonly string[]>([]);
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const undo = useUndo();

  function edit(next: SlotDraft | null) {
    setStatus(null);
    setActionError(null);
    setDraft(next);
    onEditing(next !== null);
  }

  async function save(slot: Omit<RoutineSlot, 'activity_label'>, details: SessionDetailsInput) {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const result = await saveMyRoutineSlot(supabase, slot);
      if (result.error) throw result.error;
      // Un second envoi remplace le premier : réessayer après une coupure ne double rien.
      const precise = await setMyRoutineSlotDetails(supabase, slot.id, details);
      if (precise.error) throw precise.error;
      setSports((list) => list.filter((id) => id !== slot.activity_type_id));
      edit(null);
      setStatus('Créneau enregistré.');
      retry();
    } catch (cause) {
      setActionError(routineError(cause));
    } finally {
      setBusy(false);
    }
  }

  function remove(slot: RoutineSlot) {
    const show = () => setHidden((ids) => ids.filter((id) => id !== slot.id));
    edit(null);
    setHidden((ids) => [...ids, slot.id]);
    undo({
      message: 'Créneau retiré.',
      onUndo: show,
      commit: async () => {
        try {
          const result = await deleteMyRoutineSlot(supabase, slot.id);
          if (result.error) throw result.error;
          retry();
        } catch (cause) {
          show();
          setActionError(routineError(cause));
        }
      },
    });
  }

  if (error)
    return (
      <div className="ak-stack">
        <p role="alert">{error}</p>
        <button type="button" className="btn soft" onClick={retry}>
          Réessayer le chargement de la semaine-type
        </button>
      </div>
    );
  if (!shown) return <LoadingState label="Chargement de votre semaine-type…" />;

  if (draft) {
    const existing = shown.slots.find((slot) => slot.id === draft.id);
    const details = shown.details.find((row) => row.slot_id === draft.id);
    return (
      <SubView
        back="Ma semaine-type"
        onBack={() => edit(null)}
        title={existing ? 'Modifier un créneau' : 'Nouveau créneau'}
      >
        {actionError ? <p role="alert">{actionError}</p> : null}
        <SlotEditor
          key={draft.id}
          initial={draft}
          initialLabels={details ? draftFromDetails(details) : emptyLabels}
          tags={shown.tags}
          activities={shown.activities}
          busy={busy}
          onSave={(slot, details) => void save(slot, details)}
          onDelete={existing ? () => remove(existing) : undefined}
        />
      </SubView>
    );
  }

  const labelsOfSlot = (slot: RoutineSlot) => {
    const row = shown.details.find((item) => item.slot_id === slot.id);
    const sport = shown.activities.find((item) => item.id === slot.activity_type_id);
    return row
      ? describeLabels(draftFromDetails(row), labelGroupOf(sport?.canonical_key), shown.tags)
      : '';
  };
  const slots = shown.slots.filter((slot) => !hidden.includes(slot.id));
  const waiting = shown.activities.filter((activity) => sports.includes(activity.id));

  if (slots.length === 0 && waiting.length === 0)
    return <SportsChoice activities={shown.activities} onChoose={setSports} />;

  return (
    <>
      {status ? <p role="status">{status}</p> : null}
      {actionError ? <p role="alert">{actionError}</p> : null}
      {slots.length > 0 ? (
        <ul className="ak-list" aria-label="Créneaux de la semaine-type">
          {slots.map((slot) => (
            <li key={slot.id}>
              <button
                type="button"
                className="ak-row"
                onClick={() => edit(draftFromSlot(slot))}
                data-user-content
              >
                <span>
                  <strong>{slot.activity_label}</strong>
                  <small>
                    {[slotWhen(slot), slotMeasures(slot), labelsOfSlot(slot)]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                  {slot.plan_b_description ? (
                    <small className="ak-slot-planb">Plan B : {slot.plan_b_description}</small>
                  ) : null}
                </span>
                <ChevronRightIcon size={18} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {waiting.length > 0 ? (
        <div className="ak-slot-group" role="group" aria-labelledby="routine-waiting">
          <p id="routine-waiting">Placez vos sports, dans l’ordre que vous voulez.</p>
          <div className="ak-pills">
            {waiting.map((activity) => (
              <button
                key={activity.id}
                type="button"
                className="ak-pill"
                onClick={() => edit(newSlotDraft(activity.id))}
              >
                <PlusIcon size={16} />
                {activity.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {slots.length < MAX_SLOTS ? (
        <button type="button" className="btn soft big" onClick={() => edit(newSlotDraft())}>
          <PlusIcon size={18} /> Ajouter un créneau
        </button>
      ) : (
        <p className="ak-fine">Votre semaine-type a {MAX_SLOTS} créneaux, c’est le maximum.</p>
      )}
      <p className="ak-fine">
        Vos séances se préparent toutes seules, à partir du {formatDayLabel(shown.starts_on)}. Une
        semaine déjà commencée ne change pas.
      </p>
    </>
  );
}

/** Premier passage : les sports seulement. Ni nombre de séances ni jours suggérés. */
function SportsChoice({
  activities,
  onChoose,
}: {
  activities: Loaded['activities'];
  onChoose: (ids: string[]) => void;
}) {
  const [chosen, setChosen] = useState<readonly string[]>([]);
  return (
    <section className="ak-stack" aria-labelledby="routine-sports">
      <h2 id="routine-sports" className="h2">
        Quels sports voulez-vous planifier&nbsp;?
      </h2>
      <p>Vous choisirez ensuite les jours et les moments.</p>
      <div className="ak-pills" role="group" aria-labelledby="routine-sports">
        {activities.map((activity) => (
          <button
            key={activity.id}
            type="button"
            className="ak-pill"
            aria-pressed={chosen.includes(activity.id)}
            onClick={() =>
              setChosen((ids) =>
                ids.includes(activity.id)
                  ? ids.filter((id) => id !== activity.id)
                  : [...ids, activity.id],
              )
            }
          >
            {activity.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="btn now big"
        disabled={chosen.length === 0}
        onClick={() => onChoose([...chosen])}
      >
        Continuer
      </button>
    </section>
  );
}

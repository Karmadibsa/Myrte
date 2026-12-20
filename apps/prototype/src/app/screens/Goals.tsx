/* Objectifs (CDC §7.1 point 3, §8.4) : objectifs choisis, suivi du corps privé et masqué,
   semaine-type avec un Plan B préparé à froid pour chaque créneau. */
import { useState, type JSX } from 'react';
import {
  BerryIcon,
  ChoiceChips,
  EditIcon,
  EyeIcon,
  LockIcon,
  PlusIcon,
  Segmented,
  Sheet,
  Stepper,
  Switch,
  TrashIcon,
} from '@myrte/ui';
import {
  SPORTS_CATALOG,
  TIME_CUE_OPTIONS,
  type GoalCategory,
  type GoalRecord,
  type RoutineSlot,
  type SportId,
  type TimeCueId,
  type VisibilityScope,
} from '../../data/cercle-axel-seed';
import {
  addBodyMetricEntry,
  addGoal,
  addRoutineSlot,
  deleteGoal,
  deleteRoutineSlot,
  setBodyMetricsConsent,
  updateGoalProgress,
  updateGoalVisibility,
  updateRoutineSlot,
} from '../../state/prototype-store';
import { useMyrte } from '../model';

type Pane = 'goals' | 'body' | 'week';
const CAT: Record<GoalCategory, string> = {
  regularity: 'Régularité',
  sport_cap: 'Cap sportif',
  wellbeing: 'Bien-être sur 10',
};
const VIS: readonly { id: VisibilityScope; label: string }[] = [
  { id: 'private', label: 'Moi seul' },
  { id: 'close_friends', label: 'Amis proches' },
  { id: 'friends', label: 'Tous mes amis' },
];

export function GoalsScreen(): JSX.Element {
  const { store, persona } = useMyrte();
  const [pane, setPane] = useState<Pane>('goals');
  const [shownGoal, setShownGoal] = useState(0);
  const [edit, setEdit] = useState<GoalRecord | 'new' | null>(null);
  const goals = store.goals.filter((g) => g.personaId === persona);
  const pc = (p: Pane): string => `pane${pane === p ? ' on' : ''}`;
  const current = Math.min(shownGoal, Math.max(0, goals.length - 1));
  return (
    <div className="goals">
      <header className="head rv" style={{ ['--i' as string]: 0 }}>
        <div>
          <p className="lead">Choisis par toi</p>
          <h1 className="h1">Ce que tu vises.</h1>
        </div>
        <button type="button" className="btn now only-d" onClick={() => setEdit('new')}>
          <PlusIcon className="ic" size={18} /> Nouvel objectif
        </button>
      </header>
      <Segmented
        className="only-m rv"
        value={pane}
        onChange={setPane}
        label="Vue des objectifs"
        options={[
          { id: 'goals', label: 'Objectifs' },
          { id: 'week', label: 'Semaine-type' },
          { id: 'body', label: 'Corps' },
        ]}
      />
      <div className={`tanks ${pc('goals')}`} data-defile="ajuste">
        {goals.map((g, i) => (
          <div key={g.id} className={`tank-slot${i === current ? ' on' : ''}`}>
            <Tank g={g} i={i} onEdit={() => setEdit(g)} />
          </div>
        ))}
        {goals.length > 1 ? (
          <div className="goal-nav only-m">
            <button
              type="button"
              className="btn soft"
              onClick={() => setShownGoal((current + goals.length - 1) % goals.length)}
            >
              Précédent
            </button>
            <span className="num" aria-live="polite">
              {current + 1} sur {goals.length}
            </span>
            <button
              type="button"
              className="btn soft"
              onClick={() => setShownGoal((current + 1) % goals.length)}
            >
              Suivant
            </button>
          </div>
        ) : null}
        <button type="button" className="tank add glass rv only-m" onClick={() => setEdit('new')}>
          <PlusIcon className="ic" /> Nouvel objectif
        </button>
      </div>
      <WeekType cls={pc('week')} />
      <Body cls={pc('body')} />
      <GoalSheet target={edit} onClose={() => setEdit(null)} />
    </div>
  );
}

function Tank({ g, i, onEdit }: { g: GoalRecord; i: number; onEdit: () => void }): JSX.Element {
  const { apply } = useMyrte();
  const pct =
    g.targetValue > 0 ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100)) : 0;
  const step = g.unit === 'km' ? 0.5 : 1;
  return (
    <section
      className="tank glass rv"
      style={{ ['--i' as string]: i + 1 }}
      aria-label={`${g.title} : ${g.currentValue} sur ${g.targetValue} ${g.unit}`}
      data-myrte-label={`Objectif ${g.title}`}
    >
      <p className="kick">{CAT[g.category]}</p>
      <h2 className="h3">{g.title}</h2>
      <p className="v num">
        {String(g.currentValue).replace('.', ',')}
        <small> / {g.targetValue}</small>
      </p>
      <p className="u">
        {g.unit} · {g.deadlineLabel || 'sans date butoir'}
      </p>
      <span className="water" aria-hidden="true">
        <i style={{ ['--h' as string]: `${pct}%`, ['--i' as string]: i }} />
        <b>{pct} %</b>
      </span>
      <div className="tank-act">
        {g.category !== 'regularity' ? (
          <button
            type="button"
            className="btn soft"
            onClick={() =>
              apply(
                (s) =>
                  updateGoalProgress(
                    s,
                    g.id,
                    Math.min(g.targetValue * 2, Math.round((g.currentValue + step) * 10) / 10),
                  ),
                { toast: 'Progression notée.', undo: true, event: 'goal.progress' },
              )
            }
          >
            <PlusIcon className="ic" size={16} /> {String(step).replace('.', ',')}{' '}
            {step <= 1 && /[a-zé]s$/.test(g.unit) ? g.unit.slice(0, -1) : g.unit}
          </button>
        ) : (
          <span className="hint">Suit tes séances tout seul</span>
        )}
        <button
          type="button"
          className="iconbtn"
          onClick={onEdit}
          aria-label={`Modifier ${g.title}`}
        >
          <EditIcon className="ic" size={18} />
        </button>
      </div>
    </section>
  );
}

function GoalSheet({
  target,
  onClose,
}: {
  target: GoalRecord | 'new' | null;
  onClose: () => void;
}): JSX.Element {
  const { apply, persona } = useMyrte();
  const isNew = target === 'new';
  const g = target && target !== 'new' ? target : null;
  const [cat, setCat] = useState<GoalCategory>('sport_cap');
  const [title, setTitle] = useState('');
  const [cur, setCur] = useState(0);
  const [tgt, setTgt] = useState(10);
  const [unit, setUnit] = useState('km');
  const [vis, setVis] = useState<VisibilityScope>('friends');
  const [err, setErr] = useState(false);
  return (
    <Sheet
      open={Boolean(target)}
      onClose={onClose}
      kicker={isNew ? 'Nouvel objectif' : CAT[g?.category ?? 'sport_cap']}
      title={isNew ? 'Que veux-tu atteindre ?' : (g?.title ?? '')}
      footer={
        isNew ? (
          <button
            type="button"
            className="btn now"
            onClick={() => {
              if (!title.trim()) {
                setErr(true);
                return;
              }
              apply(
                (s) =>
                  addGoal(s, {
                    personaId: persona,
                    category: cat,
                    title: title.trim(),
                    currentValue: cur,
                    targetValue: tgt,
                    unit: cat === 'wellbeing' ? '/ 10' : unit,
                    deadlineMode: 'free',
                    deadlineLabel: 'Sans date limite',
                    visibility: vis,
                  }),
                { toast: 'Objectif ajouté.', undo: true, event: 'goal.added' },
              );
              setTitle('');
              setErr(false);
              onClose();
            }}
          >
            <PlusIcon className="ic" size={18} /> Ajouter
          </button>
        ) : (
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              if (g) apply((s) => deleteGoal(s, g.id), { toast: 'Objectif retiré.', undo: true });
              onClose();
            }}
          >
            <TrashIcon className="ic" size={18} /> Retirer cet objectif
          </button>
        )
      }
    >
      {isNew ? (
        <>
          <div className="field">
            <span>Type</span>
            <ChoiceChips
              options={(['regularity', 'sport_cap', 'wellbeing'] as const).map((id) => ({
                id,
                label: CAT[id],
              }))}
              value={cat}
              onChange={(v) => setCat((v as GoalCategory) ?? 'sport_cap')}
              label="Type d’objectif"
            />
          </div>
          <label className="field">
            <span>Intitulé</span>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                cat === 'wellbeing' ? 'Monter 3 étages sans être essoufflé' : 'Courir 10 km'
              }
              aria-invalid={err}
            />
            {err ? <span className="err">Écris ton objectif en quelques mots.</span> : null}
          </label>
          <div className="steps">
            <div className="field">
              <span>Aujourd’hui</span>
              <Stepper
                value={cur}
                onChange={setCur}
                min={0}
                max={999}
                unit={cat === 'wellbeing' ? '/10' : unit}
                label="Valeur actuelle"
              />
            </div>
            <div className="field">
              <span>Objectif</span>
              <Stepper
                value={tgt}
                onChange={setTgt}
                min={1}
                max={999}
                unit={cat === 'wellbeing' ? '/10' : unit}
                label="Valeur visée"
              />
            </div>
          </div>
          {cat === 'sport_cap' ? (
            <div className="field">
              <span>Unité</span>
              <ChoiceChips
                options={['km', 'tractions', 'm D+', 'min'].map((u) => ({ id: u, label: u }))}
                value={unit}
                onChange={(v) => setUnit((v as string) ?? 'km')}
                label="Unité"
              />
            </div>
          ) : null}
          <div className="field">
            <span>Qui peut le voir ?</span>
            <ChoiceChips
              options={VIS}
              value={vis}
              onChange={(v) => setVis((v as VisibilityScope) ?? 'private')}
              label="Visibilité"
            />
          </div>
        </>
      ) : g ? (
        <div className="field">
          <span>Qui peut le voir ?</span>
          <ChoiceChips
            options={VIS}
            value={g.visibility}
            onChange={(v) =>
              apply((s) => updateGoalVisibility(s, g.id, (v as VisibilityScope) ?? 'private'), {
                toast: 'Visibilité mise à jour.',
              })
            }
            label="Visibilité"
          />
          <small>Sans date butoir : un objectif n’expire jamais.</small>
        </div>
      ) : null}
    </Sheet>
  );
}

/* Suivi du corps : facultatif, consentement dédié, masqué à chaque ouverture. */
function Body({ cls }: { cls: string }): JSX.Element {
  const { store, persona, apply, emit } = useMyrte();
  const consent = store.questionnaires.bodyMetricsConsentByPersona[persona];
  const track = store.bodyMetrics[persona];
  const [shown, setShown] = useState(false);
  const [kg, setKg] = useState(track.weightKg.at(-1)?.value ?? 75);
  const last = (a: { value: number }[]): string =>
    a.length ? String(a.at(-1)!.value).replace('.', ',') : '—';
  const first = (a: { value: number }[]): string =>
    a.length ? String(a[0]!.value).replace('.', ',') : '—';
  return (
    <section
      className={`body glass rv ${cls}`}
      data-defile="ajuste"
      style={{ ['--i' as string]: 5 }}
      aria-labelledby="bd"
      data-myrte-label="Suivi du corps"
    >
      <p className="kick">Facultatif · toi seul</p>
      <h2 className="h2" id="bd">
        Suivi du corps
      </h2>
      <Switch
        checked={consent}
        onChange={(v) =>
          apply((s) => setBodyMetricsConsent(s, persona, v), {
            toast: v ? 'Suivi activé.' : 'Suivi désactivé, mesures effacées.',
            undo: true,
          })
        }
        title="Suivre mon poids"
        hint="Révocable à tout moment. Jamais partagé, jamais dans l’étude."
      />
      {consent ? (
        <>
          <div className={`vals${shown ? '' : ' hidden'}`} aria-hidden={!shown}>
            <div>
              <b className="num">{last(track.weightKg)} kg</b>
              <span>départ {first(track.weightKg)}</span>
            </div>
          </div>
          <button
            type="button"
            className="btn soft"
            aria-pressed={shown}
            onClick={() => {
              setShown(!shown);
              if (!shown) emit('body.revealed');
            }}
          >
            {shown ? <LockIcon className="ic" size={18} /> : <EyeIcon className="ic" size={18} />}
            {shown ? 'Masquer' : 'Afficher mes valeurs'}
          </button>
          {shown ? (
            <details className="more">
              <summary>
                <PlusIcon className="ic" size={18} /> Nouvelle mesure
              </summary>
              <div>
                <div className="steps">
                  <div className="field">
                    <span>Poids</span>
                    <Stepper
                      value={kg}
                      onChange={setKg}
                      min={30}
                      max={250}
                      step={0.5}
                      unit="kg"
                      label="Poids"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    apply(
                      (s) =>
                        addBodyMetricEntry(s, persona, {
                          label: 'Aujourd’hui',
                          weightKg: kg,
                        }),
                      { toast: 'Mesure enregistrée.', undo: true },
                    )
                  }
                >
                  Enregistrer
                </button>
              </div>
            </details>
          ) : null}
        </>
      ) : null}
      <p className="fine">
        <LockIcon className="ic" size={16} /> Vu seulement par toi, jamais par le cercle. Masqué à
        chaque ouverture.
      </p>
    </section>
  );
}

/* Semaine-type : chaque créneau a son Plan B, préparé à froid. */
function WeekType({ cls }: { cls: string }): JSX.Element {
  const { store, persona } = useMyrte();
  const slots = store.routineSlots.filter((s) => s.personaId === persona);
  const [edit, setEdit] = useState<RoutineSlot | 'new' | null>(null);
  return (
    <section
      className={`weektype glass rv ${cls}`}
      data-defile
      style={{ ['--i' as string]: 4 }}
      aria-labelledby="wt"
      data-myrte-label="Semaine-type"
    >
      <div className="hd">
        <div>
          <p className="kick">{slots.length} séances par semaine</p>
          <h2 className="h2" id="wt">
            Ta semaine-type
          </h2>
        </div>
        <button type="button" className="btn soft" onClick={() => setEdit('new')}>
          <PlusIcon className="ic" size={16} /> Créneau
        </button>
      </div>
      <ul className="rows">
        {slots.map((s) => (
          <li key={s.id}>
            <span className="daychip">{s.dayLabel.slice(0, 3)}</span>
            <span>
              <b>{s.title}</b>
              <small className="muted block">
                {TIME_CUE_OPTIONS.find((t) => t.id === s.timeCue)?.label ?? s.fixedTime} ·{' '}
                {s.plannedMinutes} min
              </small>
              <small className="tag st-planb">
                <BerryIcon size={13} /> Plan B : {s.planBDescription}
              </small>
            </span>
            <button
              type="button"
              className="iconbtn"
              onClick={() => setEdit(s)}
              aria-label={`Modifier le créneau ${s.title}`}
            >
              <EditIcon className="ic" size={18} />
            </button>
          </li>
        ))}
      </ul>
      <SlotSheet target={edit} onClose={() => setEdit(null)} />
    </section>
  );
}

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
function SlotSheet({
  target,
  onClose,
}: {
  target: RoutineSlot | 'new' | null;
  onClose: () => void;
}): JSX.Element {
  const { apply, persona } = useMyrte();
  const base = target && target !== 'new' ? target : null;
  const [day, setDay] = useState(base?.dayLabel ?? 'Jeudi');
  const [cue, setCue] = useState<TimeCueId>(base?.timeCue ?? 'after_work');
  const [sport, setSport] = useState<SportId>(base?.sportId ?? 'running');
  const [mins, setMins] = useState(base?.plannedMinutes ?? 40);
  const [planB, setPlanB] = useState(base?.planBDescription ?? '20 min de renfo à la maison');
  const key = base?.id ?? 'new';
  const [lastKey, setLastKey] = useState(key);
  if (lastKey !== key) {
    setLastKey(key);
    setDay(base?.dayLabel ?? 'Jeudi');
    setCue(base?.timeCue ?? 'after_work');
    setSport(base?.sportId ?? 'running');
    setMins(base?.plannedMinutes ?? 40);
    setPlanB(base?.planBDescription ?? '20 min de renfo à la maison');
  }
  const def = SPORTS_CATALOG.find((x) => x.id === sport)!;
  const save = (): void => {
    const patch = {
      dayLabel: day,
      timeCue: cue,
      sportId: sport,
      sportLabel: def.label,
      plannedMinutes: mins,
      planBDescription: planB.trim() || 'Version courte de 15 min',
    };
    if (base)
      apply((s) => updateRoutineSlot(s, base.id, patch), {
        toast: 'Créneau mis à jour.',
        undo: true,
        event: 'slot.saved',
      });
    else
      apply(
        (s) =>
          addRoutineSlot(s, {
            ...patch,
            personaId: persona,
            planningMode: 'fixed_day',
            title: `${def.label.split(' / ')[0]} ${mins} min`,
            tag: def.tags[0] ?? 'Séance',
            plannedKm: def.usesDistanceKm
              ? Math.round((mins / def.defaultMinutes) * def.defaultKm * 10) / 10
              : 0,
            plannedElevationM: 0,
            socialContext: 'solo',
          }),
        { toast: 'Créneau ajouté à ta semaine-type.', undo: true, event: 'slot.saved' },
      );
    onClose();
  };
  return (
    <Sheet
      open={Boolean(target)}
      onClose={onClose}
      kicker="Semaine-type"
      title={base ? 'Modifier le créneau' : 'Nouveau créneau'}
      footer={
        <>
          {base ? (
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                apply((s) => deleteRoutineSlot(s, base.id), {
                  toast: 'Créneau retiré.',
                  undo: true,
                });
                onClose();
              }}
            >
              <TrashIcon className="ic" size={18} /> Retirer
            </button>
          ) : null}
          <button type="button" className="btn now" onClick={save}>
            Enregistrer
          </button>
        </>
      }
    >
      <div className="field">
        <span>Jour</span>
        <ChoiceChips
          options={DAYS.map((d) => ({ id: d, label: d.slice(0, 3) }))}
          value={day}
          onChange={(v) => setDay((v as string) ?? 'Jeudi')}
          label="Jour"
        />
      </div>
      <div className="field">
        <span>Moment</span>
        <ChoiceChips
          options={TIME_CUE_OPTIONS.filter((t) => t.id !== 'fixed_time')}
          value={cue}
          onChange={(v) => setCue((v as TimeCueId) ?? 'after_work')}
          label="Moment"
        />
      </div>
      <div className="field">
        <span>Sport</span>
        <ChoiceChips
          options={SPORTS_CATALOG.map((x) => ({ id: x.id, label: x.label.split(' / ')[0]! }))}
          value={sport}
          onChange={(v) => setSport((v as SportId) ?? 'running')}
          label="Sport"
        />
      </div>
      <div className="field">
        <span>Durée</span>
        <Stepper
          value={mins}
          onChange={setMins}
          min={10}
          max={240}
          step={5}
          unit="min"
          label="Durée"
        />
      </div>
      <label className="field">
        <span>
          <BerryIcon size={14} /> Mon Plan B pour ce créneau
        </span>
        <input className="input" value={planB} onChange={(e) => setPlanB(e.target.value)} />
        <small>Préparé à froid, il sera proposé en premier si ce créneau saute.</small>
      </label>
    </Sheet>
  );
}

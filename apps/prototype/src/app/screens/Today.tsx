/* Aujourd'hui (CDC §12, niveau 1 en 3 secondes) :
   un geste principal « J'ai bougé » (1 clic, enregistré « comme prévu »), puis une question
   non bloquante dans la carte ; « Pas ce soir » regroupe Plan B, Décaler, Repos choisi, Annuler. */
import { useState, type JSX } from 'react';
import {
  BerryIcon,
  CheckIcon,
  ChoiceChips,
  ClockIcon,
  LeafIcon,
  MoonRestIcon,
  PlusIcon,
  PlusMoreIcon,
  Ring,
  RunIcon,
  ScalePicker,
  Sheet,
  ShiftIcon,
  SlidersIcon,
  StatusMark,
  Stepper,
  UndoIcon,
  XCircleIcon,
  ChevronDownIcon,
  HeartIcon,
} from '@myrte/ui';
import {
  ADAPTATION_OPTIONS,
  OBSTACLE_OPTIONS,
  SPORTS_CATALOG,
  findKnowledgeGuide,
  type AdaptationType,
  type ObstacleKind,
  type SessionRecord,
  type SportId,
} from '../../data/cercle-axel-seed';
import {
  activatePlanB,
  adaptSession,
  addSundaySession,
  computeWeeklyKpis,
  markSessionRestOrCancel,
  rescheduleSession,
  revertSessionToPlanned,
  sendSosBoostToMember,
  setWeekMode,
  updateSessionFeeling,
  validateSessionAsPlanned,
  validateSessionPlus,
  type WeekMode,
} from '../../state/prototype-store';
import { computeSankeyFlows } from '../../analytics/bilan-metrics';
import {
  DEMO_DAY,
  MARK_LABEL,
  WEEKDAYS,
  dayIndexOf,
  fmtMinutes,
  initials,
  isDone,
  markOf,
  sessionsOf,
  todayOf,
  useMyrte,
} from '../model';
import { ShareButton } from '../../share/ShareSheet';
import { sessionCard } from '../../share/share-card';

type Obstacle = Exclude<ObstacleKind, 'none'>;
const CONDITION_CHIPS = OBSTACLE_OPTIONS.map((o) => ({
  id: o.id,
  label:
    o.id === 'work_time'
      ? 'Retard travail'
      : o.id === 'weather'
        ? 'Météo'
        : o.id === 'mild_discomfort'
          ? 'Légère gêne'
          : o.label,
}));

export function TodayScreen(): JSX.Element {
  const { store, persona, apply, openSheet, sheet } = useMyrte();
  const all = sessionsOf(store, persona);
  const today = todayOf(store, persona);
  const week = all.filter((s) => s.weekIndex === 4);
  const weekMode = store.weekModes[persona];
  const kpi = computeWeeklyKpis(all, weekMode, 4);
  const flows = computeSankeyFlows(all);
  const total = all.filter(isDone).reduce((n, s) => n + s.actualMinutes, 0);
  const me = store.profileOverrides[persona];
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = pickedId ? all.find((s) => s.id === pickedId) : undefined;
  const nextUp = week.find(
    (s) => s.status === 'planned' && !s.isToday && dayIndexOf(s.dayLabel) >= DEMO_DAY.dayIndex,
  );

  const status = today ? markOf(today) : 'off';
  const pending = today?.status === 'planned';
  const headline = !today
    ? 'Pas de séance ce soir. Profite.'
    : pending
      ? today.usedPlanB
        ? 'Ce soir, ton Plan B t’attend.'
        : today.socialContext === 'group'
          ? 'Ce soir, on bouge ensemble.'
          : 'Ce soir, c’est ta séance.'
      : status === 'rest'
        ? 'Repos choisi. C’est aussi tenir.'
        : status === 'cancelled'
          ? 'Ce sera pour une autre fois.'
          : `C’est noté. Belle soirée, ${me.firstName}.`;

  const [weekOpen, setWeekOpen] = useState(false);
  const sos = store.sosAlerts.find((a) => a.senderId !== persona && !a.boostedByMe);

  const weekCard = (titleId: string): JSX.Element => (
    <section
      className="typ glass rv"
      style={{ ['--i' as string]: 5 }}
      aria-labelledby={titleId}
      data-myrte-label="Semaine-type"
    >
      <div className="hd">
        <div>
          <p className="kick">Semaine 4 · {DEMO_DAY.weekRange}</p>
          <h2 className="h2" id={titleId}>
            Ta semaine-type
          </h2>
        </div>
      </div>
      <div className="mini">
        <div className="pot">
          <Ring
            value={kpi.completedCount}
            max={Math.max(1, kpi.activeDenominator)}
            label={`${kpi.completedCount} séances sur ${kpi.activeDenominator} cette semaine`}
          />
        </div>
        <p className="mt">
          <b>
            {kpi.completedCount} séance{kpi.completedCount > 1 ? 's' : ''} sur{' '}
            {kpi.activeDenominator}
          </b>
          <span>
            {weekMode === 'pause'
              ? 'Semaine en pause : rien ne compte contre toi.'
              : kpi.plannedRemainingCount > 0
                ? `Encore ${kpi.plannedRemainingCount} possible${kpi.plannedRemainingCount > 1 ? 's' : ''}, chacune avec un Plan B.`
                : 'Semaine tenue.'}
          </span>
        </p>
      </div>
      <ul className="tally">
        <li>
          <StatusMark state="done" />
          <span>Faites</span>
          <b className="num">{kpi.completedCount - kpi.adaptedCount}</b>
        </li>
        <li>
          <StatusMark state="planb" />
          <span>Sauvées par le Plan B</span>
          <b className="num">{kpi.planBCount}</b>
        </li>
        <li>
          <StatusMark state="adapted" />
          <span>Adaptées</span>
          <b className="num">{kpi.adaptedCount - kpi.planBCount}</b>
        </li>
        <li>
          <StatusMark state="rest" />
          <span>Repos choisi</span>
          <b className="num">{kpi.restCount}</b>
        </li>
      </ul>
      <div className="typ-actions">
        <button
          type="button"
          className="link"
          onClick={() => {
            setWeekOpen(false);
            openSheet('lighten');
          }}
        >
          Alléger ma semaine
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setWeekOpen(false);
            openSheet('add');
          }}
        >
          <PlusIcon className="ic" size={16} /> Ajouter une séance
        </button>
      </div>
    </section>
  );

  return (
    <div className="today">
      <header className="head rv" style={{ ['--i' as string]: 0 }}>
        <div>
          <p className="lead">
            {DEMO_DAY.label} · <span className="n">jour {DEMO_DAY.studyDay} sur 28</span>
          </p>
          <h1 className="h1">{headline}</h1>
        </div>
        <div className="kpis only-d">
          <p className="kpi glass">
            <b className="num">{fmtMinutes(total)}</b>
            <span>en mouvement</span>
          </p>
          <p className="kpi glass planb">
            <b className="num">
              <BerryIcon size={20} />
              {flows.savedFromObstacleCount}
            </b>
            <span>séances sauvées</span>
          </p>
        </div>
      </header>

      <ol className="strip only-m rv" style={{ ['--i' as string]: 1 }} aria-label="Ta semaine">
        {WEEKDAYS.map((d, i) => {
          const s = week.find((x) => dayIndexOf(x.dayLabel) === i);
          const m = s ? markOf(s) : 'off';
          return (
            <li key={d} className={i === DEMO_DAY.dayIndex ? 'now' : ''}>
              <span aria-hidden="true">{d}</span>
              {s ? (
                <button
                  type="button"
                  className="daybtn"
                  onClick={() => setPickedId(s.id)}
                  aria-label={`${d} : ${s.title}, ${MARK_LABEL[m]}`}
                >
                  <StatusMark state={m} />
                </button>
              ) : (
                <StatusMark state="off" />
              )}
            </li>
          );
        })}
      </ol>

      {today ? <SessionCard s={today} /> : <NoSession next={nextUp} />}

      <section
        className="week glass rv only-d"
        style={{ ['--i' as string]: 4 }}
        aria-labelledby="wk"
        data-myrte-label="Ta semaine"
      >
        <div className="hd">
          <h2 className="h2" id="wk">
            Ta semaine
          </h2>
          <p className="kick">{DEMO_DAY.weekRange}</p>
        </div>
        <ol>
          {WEEKDAYS.map((d, i) => {
            const s = week.find((x) => dayIndexOf(x.dayLabel) === i);
            if (!s)
              return (
                <li key={d} className={`off${i === DEMO_DAY.dayIndex ? ' now' : ''}`}>
                  <span className="d">{d}</span>
                  <StatusMark state="off" />
                  <span className="t">Libre</span>
                </li>
              );
            const m = markOf(s);
            return (
              <li key={d} className={i === DEMO_DAY.dayIndex ? 'now' : ''}>
                <button
                  type="button"
                  className="daytile"
                  onClick={() => setPickedId(s.id)}
                  aria-label={`${d}, ${s.title} : ${MARK_LABEL[m]}. Ouvrir`}
                >
                  <span className="d">{d}</span>
                  <StatusMark state={m} />
                  <span className="t">
                    {s.title}
                    <small>
                      {s.plannedMinutes} min · {s.sportLabel}
                    </small>
                  </span>
                  {m === 'planned' || m === 'now' ? (
                    <span className="pb">
                      <b>
                        <BerryIcon size={12} />
                        Plan B
                      </b>
                      {s.planBDescription}
                    </span>
                  ) : (
                    <span className={`ok tag st-${m}`}>{MARK_LABEL[m]}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="side only-d">
        {weekCard('typ')}
        {sos ? <FriendSos id={sos.id} /> : null}
      </div>

      {/* Téléphone : la même semaine et le même mot d'un proche, à un geste, sans défiler. */}
      <button
        type="button"
        className="weekrow glass only-m rv"
        style={{ ['--i' as string]: 4 }}
        onClick={() => setWeekOpen(true)}
        data-myrte-label="Ma semaine"
      >
        <span>
          <b>
            {kpi.completedCount} séance{kpi.completedCount > 1 ? 's' : ''} sur{' '}
            {kpi.activeDenominator}
          </b>
          <small>{sos ? 'Un proche a un coup de mou' : 'Ma semaine et ma semaine-type'}</small>
        </span>
        <ChevronDownIcon className="ic" size={18} />
      </button>
      <Sheet open={weekOpen} onClose={() => setWeekOpen(false)} title="Ma semaine">
        <p className="lead">
          {fmtMinutes(total)} en mouvement · {flows.savedFromObstacleCount} séances sauvées
        </p>
        {weekCard('typ-m')}
        {sos ? <FriendSos id={sos.id} /> : null}
      </Sheet>

      <DayEditor s={picked} onClose={() => setPickedId(null)} />
      <AddSessionSheet open={sheet === 'add'} onClose={() => openSheet(null)} />
      <LightenSheet
        open={sheet === 'lighten'}
        mode={weekMode}
        onClose={() => openSheet(null)}
        onPick={(m) =>
          apply((s) => setWeekMode(s, persona, m), {
            toast:
              m === 'normal'
                ? 'Semaine normale'
                : m === 'light'
                  ? 'Semaine allégée : une séance de moins à tenir'
                  : 'Semaine en pause',
            undo: true,
            event: 'week.mode',
          })
        }
      />
    </div>
  );
}

/* ---------- Carte de la séance du jour ---------- */

function SessionCard({ s }: { s: SessionRecord }): JSX.Element {
  const { apply, emit, nm } = useMyrte();
  const [notTonight, setNotTonight] = useState(false);
  const [learn, setLearn] = useState(false);
  const m = markOf(s);
  const pending = s.status === 'planned';
  const label = pending
    ? s.usedPlanB
      ? 'Plan B activé'
      : `Ce soir · ${s.timeCueLabel}`
    : MARK_LABEL[m];
  const mins = pending ? s.plannedMinutes : s.actualMinutes;
  const crew = (
    s.socialContext === 'group'
      ? ['Prisca M.', 'Thomas B.', 'Marie R.', 'Samuel L.']
      : s.socialContext === 'duo'
        ? ['Prisca M.']
        : []
  ).map((n) => initials(nm(n)));
  const doIt = (): void => {
    if (s.usedPlanB)
      apply(
        (st) => activatePlanB(st, s.id, true, s.obstacle === 'none' ? 'work_time' : s.obstacle),
        { toast: 'Plan B fait. Séance sauvée.', undo: true, event: 'session.done' },
      );
    else apply((st) => validateSessionAsPlanned(st, s.id), { event: 'session.done' });
  };
  return (
    <>
      <section
        className={`session s-${pending ? 'pending' : m} rv`}
        style={{ ['--i' as string]: 2 }}
        aria-labelledby="sn"
        data-myrte-label="Séance du jour"
      >
        {!pending ? <span className="flood" aria-hidden="true" /> : null}
        <div className="txt">
          <p className="kick">{label}</p>
          <h2 id="sn" className="poster">
            {s.title}
          </h2>
          {pending ? (
            <>
              <p className="meta">
                <span>
                  <RunIcon className="ic" size={15} />
                  {s.sportLabel}
                </span>
                {s.plannedKm > 0 ? <span>{String(s.plannedKm).replace('.', ',')} km</span> : null}
                <span>{s.tag.split(' / ')[0]}</span>
              </p>
              {crew.length ? (
                <p className="who">
                  <span className="stack" aria-hidden="true">
                    {crew.map((c) => (
                      <i key={c}>{c}</i>
                    ))}
                  </span>
                  {nm(
                    s.socialContext === 'group'
                      ? 'Prisca, Thomas et 9 autres viennent'
                      : 'Avec Prisca',
                  )}
                </p>
              ) : null}
            </>
          ) : (
            <p className="conds">
              {s.status === 'completed_plus' ? 'Plus que prévu. ' : ''}
              {s.obstacle !== 'none'
                ? `Malgré : ${CONDITION_CHIPS.find((c) => c.id === s.obstacle)?.label ?? 'un imprévu'}`
                : ''}
            </p>
          )}
          <button
            type="button"
            className="learn"
            onClick={() => {
              setLearn(true);
              emit('comprendre.open');
            }}
          >
            <LeafIcon className="ic" size={16} />
            Comprendre cette séance
          </button>
        </div>
        <p className="big num">
          {mins}
          <small>min</small>
        </p>
        <span className="badge" aria-hidden="true">
          {pending ? (
            <RunIcon />
          ) : m === 'planb' ? (
            <BerryIcon />
          ) : m === 'rest' ? (
            <MoonRestIcon />
          ) : m === 'cancelled' ? (
            <XCircleIcon />
          ) : (
            <CheckIcon />
          )}
        </span>
      </section>

      <div className="actions rv" style={{ ['--i' as string]: 3 }}>
        {pending ? (
          <>
            <button type="button" className="go" onClick={doIt} data-myrte-label="J'ai bougé">
              <i>
                <CheckIcon />
              </i>
              <span>
                {s.usedPlanB ? 'J’ai fait mon Plan B' : 'J’ai bougé'}
                <small>Un geste, enregistré comme prévu</small>
              </span>
            </button>
            <button
              type="button"
              className="later glass"
              onClick={() => setNotTonight(true)}
              data-myrte-label="Pas ce soir"
            >
              <span>
                <b>Pas ce soir</b>
                <small>Plan B, décaler, repos</small>
              </span>
              <ChevronDownIcon className="ic" size={18} />
            </button>
            {!s.usedPlanB ? (
              <p className="planb-ready">
                <BerryIcon size={16} />
                <span data-clamp>
                  <b>Plan B prêt :</b> {s.planBDescription}
                </span>
              </p>
            ) : null}
          </>
        ) : (
          <FollowUp s={s} />
        )}
      </div>
      <NotTonightSheet s={s} open={notTonight} onClose={() => setNotTonight(false)} />
      <LearnSheet guideId={s.guideId} open={learn} onClose={() => setLearn(false)} />
    </>
  );
}

/* Après « J'ai bougé » : une question dans la carte, jamais une modale bloquante. */
function FollowUp({ s }: { s: SessionRecord }): JSX.Element {
  const { apply } = useMyrte();
  const [mode, setMode] = useState<'ask' | 'plus' | 'adapt' | 'closed'>(
    s.status === 'completed_as_planned' && s.feelingScale === undefined ? 'ask' : 'closed',
    // l'état initial suffit : répondre au ressenti ne referme pas la modale
  );
  const [mins, setMins] = useState(s.plannedMinutes + 10);
  const [km, setKm] = useState(s.plannedKm + 1);
  const [why, setWhy] = useState<Obstacle | null>(null);
  const [how, setHow] = useState<AdaptationType | null>('reduced_duration');
  const [aMins, setAMins] = useState(Math.max(10, Math.round(s.plannedMinutes * 0.6)));
  const [cfAnswer, setCfAnswer] = useState<string | null>(null);
  const cf = cfAnswer === 'cancelled';
  const undo = (): void =>
    apply((st) => revertSessionToPlanned(st, s.id), {
      toast: 'Séance remise à faire',
      event: 'session.undo',
    });

  if (mode === 'plus')
    return (
      <section className="follow glass fade" aria-label="J'ai fait plus">
        <p className="h3">Combien as-tu fait ?</p>
        <div className="steps">
          <div className="field">
            <span>Durée</span>
            <Stepper
              value={mins}
              onChange={setMins}
              min={5}
              max={300}
              step={5}
              unit="min"
              label="Durée réelle"
            />
          </div>
          {s.plannedKm > 0 ? (
            <div className="field">
              <span>Distance</span>
              <Stepper
                value={km}
                onChange={setKm}
                min={0}
                max={100}
                step={0.5}
                unit="km"
                label="Distance réelle"
              />
            </div>
          ) : null}
        </div>
        <div className="row-btns">
          <button type="button" className="btn soft" onClick={() => setMode('ask')}>
            Retour
          </button>
          <button
            type="button"
            className="btn done"
            onClick={() => {
              apply((st) => validateSessionPlus(st, s.id, { actualMinutes: mins, actualKm: km }), {
                toast: 'Bravo : plus que prévu.',
                undo: true,
                event: 'session.plus',
              });
              setMode('closed');
            }}
          >
            <CheckIcon className="ic" size={18} /> Enregistrer
          </button>
        </div>
      </section>
    );

  if (mode === 'adapt')
    return (
      <section className="follow glass fade" aria-label="Séance adaptée">
        <p className="h3">Qu’est-ce qui a changé ?</p>
        <ChoiceChips
          options={CONDITION_CHIPS}
          value={why}
          onChange={(v) => setWhy(v as Obstacle | null)}
          label="Conditions du jour"
        />
        <ChoiceChips
          options={ADAPTATION_OPTIONS.map((a) => ({
            id: a.id,
            label:
              a.id === 'switched_to_ef'
                ? 'Plus doux'
                : a.id === 'reduced_duration'
                  ? 'Plus court'
                  : 'Autre sport',
          }))}
          value={how}
          onChange={(v) => setHow(v as AdaptationType | null)}
          label="Type d’adaptation"
        />
        <div className="field">
          <span>Durée réelle</span>
          <Stepper
            value={aMins}
            onChange={setAMins}
            min={5}
            max={300}
            step={5}
            unit="min"
            label="Durée réelle"
          />
        </div>
        <fieldset className="field">
          <legend>
            Sans cette possibilité d’adaptation, qu’auriez-vous probablement fait ? (facultatif)
          </legend>
          {[
            ['as_planned', 'Réalisé la séance comme prévu'],
            ['adapted_other', 'Adapté la séance autrement'],
            ['postponed', 'Reporté la séance'],
            ['cancelled', 'Annulé la séance'],
            ['unknown', 'Je ne sais pas'],
            ['no_answer', 'Je préfère ne pas répondre'],
          ].map(([value, label]) => (
            <label key={value} className="check">
              <input
                type="radio"
                name="counterfactual"
                checked={cfAnswer === value}
                onChange={() => setCfAnswer(value ?? null)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <div className="row-btns">
          <button type="button" className="btn soft" onClick={() => setMode('ask')}>
            Retour
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              apply(
                (st) =>
                  adaptSession(st, s.id, {
                    obstacle: why ?? 'unexpected',
                    adaptationType: how ?? 'reduced_duration',
                    counterfactualChecked: cf,
                    actualMinutes: aMins,
                    actualKm:
                      Math.round(s.plannedKm * (aMins / Math.max(1, s.plannedMinutes)) * 10) / 10,
                  }),
                { toast: 'Adaptée, et comptée.', undo: true, event: 'session.adapted' },
              );
              setMode('closed');
            }}
          >
            <SlidersIcon className="ic" size={18} /> Enregistrer
          </button>
        </div>
      </section>
    );

  if (mode === 'ask')
    return (
      <Sheet
        open
        onClose={() => setMode('closed')}
        kicker="Séance enregistrée"
        title="C’était comme prévu ?"
        footer={
          <button type="button" className="btn done" onClick={() => setMode('closed')}>
            <CheckIcon className="ic" size={18} /> Oui, comme prévu
          </button>
        }
      >
        <p className="lead">Tout est facultatif : la séance est déjà comptée.</p>
        <div className="answers">
          <button type="button" className="btn soft" onClick={() => setMode('plus')}>
            <PlusMoreIcon className="ic" size={18} /> J’ai fait plus
          </button>
          <button type="button" className="btn soft" onClick={() => setMode('adapt')}>
            <SlidersIcon className="ic" size={18} /> Adaptée
          </button>
        </div>
        <ScalePicker
          min={-5}
          max={5}
          value={s.feelingScale ?? null}
          onChange={(v) => apply((st) => updateSessionFeeling(st, s.id, v))}
          label="Comment tu t’es senti ? De −5 à +5"
          lowLabel="Très mal"
          highLabel="Très bien"
        />
        <button type="button" className="link" onClick={undo}>
          <UndoIcon className="ic" size={16} /> Revenir en arrière
        </button>
      </Sheet>
    );

  return (
    <section className="follow glass fade" aria-label="Après la séance">
      <details className="more">
        <summary>
          <ChevronDownIcon className="ic" size={18} /> Comment tu t’es senti ? (facultatif)
        </summary>
        <div>
          <ScalePicker
            min={-5}
            max={5}
            value={s.feelingScale ?? null}
            onChange={(v) => apply((st) => updateSessionFeeling(st, s.id, v))}
            label="Ressenti de −5 à +5"
            lowLabel="Très mal"
            highLabel="Très bien"
          />
        </div>
      </details>
      <ShareButton build={() => sessionCard(s)} label="Partager cette séance" />
      <button type="button" className="link" onClick={undo}>
        <UndoIcon className="ic" size={16} /> Revenir en arrière
      </button>
    </section>
  );
}

/* « Pas ce soir » : 4 issues, Plan B en premier ; la raison se choisit en 1 tap. */
const LATER_DAYS = ['Jeudi', 'Vendredi', 'Samedi', 'Dimanche'] as const;
/* Explication donnée la première fois seulement. */
const HINT_NOT_TONIGHT = 'myrte.maquette.hint.not-tonight.v1';

function NotTonightSheet({
  s,
  open,
  onClose,
}: {
  s: SessionRecord;
  open: boolean;
  onClose: () => void;
}): JSX.Element {
  const { apply } = useMyrte();
  const [choice, setChoice] = useState<'planb' | 'shift' | 'rest' | 'cancel' | null>(null);
  const [why, setWhy] = useState<Obstacle | null>(null);
  const [day, setDay] = useState<string>('Jeudi');
  const [firstUse] = useState(() => {
    try {
      return window.localStorage.getItem(HINT_NOT_TONIGHT) === null;
    } catch {
      return false;
    }
  });
  const close = (): void => {
    try {
      window.localStorage.setItem(HINT_NOT_TONIGHT, '1');
    } catch {
      /* stockage indisponible */
    }
    setChoice(null);
    setWhy(null);
    onClose();
  };
  const confirm = (): void => {
    const ob = why ?? 'unexpected';
    if (choice === 'planb')
      apply((st) => activatePlanB(st, s.id, false, ob), {
        toast: 'Plan B activé. Il t’attend.',
        undo: true,
        event: 'session.planb',
      });
    if (choice === 'shift')
      apply((st) => rescheduleSession(st, s.id, `${day} (décalée)`), {
        toast: `Décalée à ${day.toLowerCase()}.`,
        undo: true,
        event: 'session.rescheduled',
      });
    if (choice === 'rest')
      apply((st) => markSessionRestOrCancel(st, s.id, 'rest_decision', ob), {
        toast: 'Repos choisi. Ça compte aussi.',
        undo: true,
        event: 'session.rest',
      });
    if (choice === 'cancel')
      apply((st) => markSessionRestOrCancel(st, s.id, 'cancelled', ob), {
        toast: 'Séance annulée.',
        undo: true,
        event: 'session.cancelled',
      });
    close();
  };
  const OPTIONS = [
    {
      id: 'planb' as const,
      icon: <BerryIcon />,
      t: 'Prendre mon Plan B',
      d: s.planBDescription,
      cls: 'pb',
    },
    {
      id: 'shift' as const,
      icon: <ShiftIcon />,
      t: 'Décaler',
      d: 'À un autre jour de la semaine',
      cls: '',
    },
    {
      id: 'rest' as const,
      icon: <MoonRestIcon />,
      t: 'Repos choisi',
      d: 'Fatigue, gêne : souffler compte aussi',
      cls: '',
    },
    {
      id: 'cancel' as const,
      icon: <XCircleIcon />,
      t: 'Annuler',
      d: 'Sans regret, la semaine continue',
      cls: 'cx',
    },
  ];
  return (
    <Sheet
      open={open}
      onClose={close}
      kicker="Pas ce soir"
      title={choice ? OPTIONS.find((o) => o.id === choice)!.t : 'Que veux-tu faire ?'}
      footer={
        choice ? (
          <>
            <button type="button" className="btn soft" onClick={() => setChoice(null)}>
              Retour
            </button>
            <button
              type="button"
              className={`btn ${choice === 'planb' ? 'now' : ''}`}
              onClick={confirm}
            >
              Confirmer
            </button>
          </>
        ) : undefined
      }
    >
      {!choice && firstUse ? (
        <p className="note" role="note">
          Première fois ici : Plan B, décaler ou repos choisi comptent aussi. Aucune de ces options
          n’est une séance perdue.
        </p>
      ) : null}
      {!choice ? (
        <ul className="options">
          {OPTIONS.map((o) => (
            <li key={o.id}>
              <button type="button" className={`option ${o.cls}`} onClick={() => setChoice(o.id)}>
                {o.icon}
                <span>
                  <b>{o.t}</b>
                  <small>{o.d}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          {choice === 'shift' ? (
            <div className="field">
              <span>Quel jour ?</span>
              <ChoiceChips
                options={LATER_DAYS.map((d) => ({ id: d, label: d }))}
                value={day}
                onChange={(v) => setDay((v as string) ?? 'Jeudi')}
                label="Jour"
              />
            </div>
          ) : null}
          {choice === 'planb' ? (
            <div className="note">
              <BerryIcon size={18} />
              {s.planBDescription}. Tu le valideras d’un geste une fois fait.
            </div>
          ) : null}
          <div className="field">
            <span>Ce qui se passe (facultatif)</span>
            <ChoiceChips
              options={CONDITION_CHIPS}
              value={why}
              onChange={(v) => setWhy(v as Obstacle | null)}
              label="Conditions du jour"
            />
          </div>
        </>
      )}
    </Sheet>
  );
}

/* Niveau 3 : fiche repère par sport, à la demande. */
function LearnSheet({
  guideId,
  open,
  onClose,
}: {
  guideId: string;
  open: boolean;
  onClose: () => void;
}): JSX.Element {
  const g = findKnowledgeGuide(guideId);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker={`Le saviez-vous ? · ${g.sportBadge}`}
      title={g.title}
    >
      <p className="lead">{g.oneLineGoal}</p>
      <div className="learn-grid">
        <div>
          <p className="kick">Repère concret</p>
          <p>{g.concreteCue}</p>
        </div>
        <div>
          <p className="kick">Pourquoi ça aide</p>
          <p>{g.whyItHelps}</p>
        </div>
        <div>
          <p className="kick">Sur le terrain</p>
          <p>{g.fieldTip}</p>
        </div>
      </div>
    </Sheet>
  );
}

function NoSession({ next }: { next?: SessionRecord | undefined }): JSX.Element {
  const { openSheet } = useMyrte();
  return (
    <section
      className="session s-rest rv"
      style={{ ['--i' as string]: 2 }}
      data-myrte-label="Pas de séance"
    >
      <div className="txt">
        <p className="kick">Ce soir · rien de prévu</p>
        <h2 className="poster">Jour libre</h2>
        <p className="conds">
          {next
            ? `Prochaine séance : ${next.dayLabel.split(' ')[0]} · ${next.title}`
            : 'Ta semaine-type ne prévoit rien aujourd’hui.'}
        </p>
        <button type="button" className="learn" onClick={() => openSheet('add')}>
          <PlusIcon className="ic" size={16} /> J’ai quand même bougé
        </button>
      </div>
      <span className="badge" aria-hidden="true">
        <MoonRestIcon />
      </span>
    </section>
  );
}

/* Rattrapage ou correction d'une séance de la semaine (CDC §8.2, scénario 1). */
function DayEditor({
  s,
  onClose,
}: {
  s?: SessionRecord | undefined;
  onClose: () => void;
}): JSX.Element | null {
  const { apply } = useMyrte();
  if (!s) return null;
  const m = markOf(s);
  const act = (
    fn: Parameters<typeof apply>[0],
    toast: string,
    ev: Parameters<typeof apply>[1],
  ): void => {
    apply(fn, { ...ev, toast, undo: true });
    onClose();
  };
  return (
    <Sheet open onClose={onClose} kicker={`${s.dayLabel} · ${MARK_LABEL[m]}`} title={s.title}>
      <p className="lead">
        {s.plannedMinutes} min · {s.sportLabel}
        {s.plannedKm > 0 ? ` · ${String(s.plannedKm).replace('.', ',')} km` : ''}
      </p>
      <p className="tag st-planb">
        <BerryIcon size={14} /> Plan B : {s.planBDescription}
      </p>
      <ul className="options">
        <li>
          <button
            type="button"
            className="option"
            onClick={() =>
              act((st) => validateSessionAsPlanned(st, s.id), 'Faite comme prévu.', {
                event: 'session.done',
              })
            }
          >
            <CheckIcon />
            <span>
              <b>Faite comme prévu</b>
              <small>J’avais oublié de la noter</small>
            </span>
          </button>
        </li>
        <li>
          <button
            type="button"
            className="option"
            onClick={() =>
              act(
                (st) =>
                  adaptSession(st, s.id, {
                    obstacle: 'unexpected',
                    adaptationType: 'reduced_duration',
                    counterfactualChecked: false,
                    actualMinutes: Math.round(s.plannedMinutes * 0.6),
                    actualKm: Math.round(s.plannedKm * 6) / 10,
                  }),
                'Adaptée.',
                { event: 'session.adapted' },
              )
            }
          >
            <SlidersIcon className="ic" />
            <span>
              <b>Faite autrement</b>
              <small>Plus courte ou plus douce</small>
            </span>
          </button>
        </li>
        <li>
          <button
            type="button"
            className="option"
            onClick={() =>
              act(
                (st) => markSessionRestOrCancel(st, s.id, 'rest_decision', 'fatigue'),
                'Repos choisi.',
                { event: 'session.rest' },
              )
            }
          >
            <MoonRestIcon />
            <span>
              <b>Repos choisi</b>
              <small>Je me suis reposé</small>
            </span>
          </button>
        </li>
        {s.status !== 'planned' ? (
          <li>
            <button
              type="button"
              className="option"
              onClick={() =>
                act((st) => revertSessionToPlanned(st, s.id), 'Remise à faire.', {
                  event: 'session.undo',
                })
              }
            >
              <UndoIcon />
              <span>
                <b>Remettre à faire</b>
                <small>Effacer ce que j’ai noté</small>
              </span>
            </button>
          </li>
        ) : null}
      </ul>
    </Sheet>
  );
}

/* Ajouter une séance : remplace une séance prévue non faite, ou bonus (CDC §8.2). */
function AddSessionSheet({ open, onClose }: { open: boolean; onClose: () => void }): JSX.Element {
  const { store, persona, apply } = useMyrte();
  const [sport, setSport] = useState<SportId>('walking');
  const [mins, setMins] = useState(45);
  const open4 = sessionsOf(store, persona).filter(
    (s) => s.weekIndex === 4 && s.status === 'planned' && s.inInitialContract,
  );
  const [target, setTarget] = useState<string>('bonus');
  const def = SPORTS_CATALOG.find((x) => x.id === sport)!;
  const save = (): void => {
    const replace = target !== 'bonus';
    apply(
      (st) =>
        addSundaySession(st, persona, replace ? 'replace' : 'spontaneous', {
          sportId: sport,
          sportLabel: def.label,
          title: `${def.label} ${mins} min`,
          minutes: mins,
          km: def.usesDistanceKm
            ? Math.round((mins / def.defaultMinutes) * def.defaultKm * 10) / 10
            : 0,
          ...(replace ? { targetSessionIdToReplace: target, counterfactualChecked: true } : {}),
        }),
      {
        toast: replace ? 'Séance prévue validée par ton activité.' : 'Séance bonus ajoutée.',
        undo: true,
        event: 'session.added',
      },
    );
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker="Nouvelle activité"
      title="Ajouter une séance"
      footer={
        <button type="button" className="btn now" onClick={save}>
          <PlusIcon className="ic" size={18} /> Ajouter
        </button>
      }
    >
      <div className="field">
        <span>Sport</span>
        <ChoiceChips
          options={SPORTS_CATALOG.map((x) => ({ id: x.id, label: x.label.split(' / ')[0]! }))}
          value={sport}
          onChange={(v) => setSport((v as SportId) ?? 'walking')}
          label="Sport"
        />
      </div>
      <div className="field">
        <span>Durée</span>
        <Stepper
          value={mins}
          onChange={setMins}
          min={5}
          max={300}
          step={5}
          unit="min"
          label="Durée"
        />
      </div>
      <div className="field">
        <span>Elle compte pour…</span>
        <ChoiceChips
          options={[
            ...open4.map((s) => ({ id: s.id, label: `Remplacer : ${s.dayLabel.split(' ')[0]}` })),
            { id: 'bonus', label: 'Séance bonus' },
          ]}
          value={target}
          onChange={(v) => setTarget((v as string) ?? 'bonus')}
          label="Rattachement"
        />
        <small>Une séance bonus s’ajoute à ton volume sans gonfler ta régularité.</small>
      </div>
    </Sheet>
  );
}

function LightenSheet({
  open,
  mode,
  onClose,
  onPick,
}: {
  open: boolean;
  mode: WeekMode;
  onClose: () => void;
  onPick: (m: WeekMode) => void;
}): JSX.Element {
  const OPTS = [
    { id: 'normal' as const, t: 'Semaine normale', d: 'Ta semaine-type telle quelle' },
    { id: 'light' as const, t: 'Semaine allégée', d: 'Une séance de moins à tenir' },
    {
      id: 'pause' as const,
      t: 'Semaine en pause',
      d: 'Vacances, déplacement : rien ne compte contre toi',
    },
  ];
  return (
    <Sheet open={open} onClose={onClose} kicker="Ta semaine" title="Alléger ma semaine">
      <ul className="options">
        {OPTS.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              className="option"
              aria-pressed={mode === o.id}
              onClick={() => {
                onPick(o.id);
                onClose();
              }}
            >
              {o.id === 'pause' ? <MoonRestIcon /> : <ClockIcon className="ic" />}
              <span>
                <b>{o.t}</b>
                <small>{o.d}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="hint">
        Le contrat du lundi reste gardé pour l’étude, sans compter comme des séances annulées.
      </p>
    </Sheet>
  );
}

function FriendSos({ id }: { id: string }): JSX.Element | null {
  const { store, apply } = useMyrte();
  const a = store.sosAlerts.find((x) => x.id === id);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<string | null>('r1');
  if (!a) return null;
  const REPLIES = [
    { id: 'r1', label: 'Je viens avec toi, 20 min tranquille ?' },
    { id: 'r2', label: 'Même 10 minutes, ça compte. Tu vas gérer.' },
    { id: 'r3', label: 'Repose-toi, on se fait ça demain.' },
  ];
  return (
    <section
      className="sos glass rv"
      style={{ ['--i' as string]: 6 }}
      aria-labelledby="ss"
      data-myrte-label="Coup de mou d'un proche"
    >
      <span className="av now">{initials(a.senderName)}</span>
      <b id="ss">{a.senderName} a un coup de mou</b>
      <p>« {a.message} »</p>
      <button type="button" className="btn soft" onClick={() => setOpen(true)}>
        <HeartIcon className="ic" size={18} /> Lui écrire un mot
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        kicker={`Pour ${a.senderName}`}
        title="Un mot d’encouragement"
        footer={
          <button
            type="button"
            className="btn now"
            onClick={() => {
              apply(
                (s) =>
                  sendSosBoostToMember(
                    s,
                    a.id,
                    REPLIES.find((r) => r.id === pick)?.label ?? REPLIES[0]!.label,
                  ),
                { toast: `Mot envoyé à ${a.senderName}.`, event: 'sos.reply' },
              );
              setOpen(false);
            }}
          >
            <HeartIcon className="ic" size={18} /> Envoyer
          </button>
        }
      >
        <ChoiceChips
          options={REPLIES}
          value={pick}
          onChange={(v) => setPick((v as string) ?? 'r1')}
          label="Message"
        />
      </Sheet>
    </section>
  );
}

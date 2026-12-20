/* Questionnaires intégrés (CDC §6) : T0 (J0), J14, J28 et Volet E, réservés à study_opt_in.
   Les intitulés des objectifs choisis à J0 sont injectés dans les questions.
   Édition publique : seul T0 existe ; J14, J28 et Volet E sont masqués. */
import { useMemo, useState, type JSX } from 'react';
import { ChoiceChips, FileTextIcon, ScalePicker, Sheet } from '@myrte/ui';
import {
  deferQuestionnaireBanner,
  getPersonaStudy,
  saveQuestionnaireSubmission,
  type J14Submission,
  type J28Submission,
  type T0Submission,
  type VoletESubmission,
} from '../../state/prototype-store';
import { useMyrte } from '../model';

export type Milestone = 't0' | 'j14' | 'j28' | 'voletE';
export const MILESTONE_LABEL: Record<Milestone, { t: string; d: string }> = {
  t0: { t: 'Questionnaire d’arrivée', d: 'J0 · 4 à 5 min' },
  j14: { t: 'Point à deux semaines', d: 'J14 → J18 · 4 à 5 min' },
  j28: { t: 'Bilan des quatre semaines', d: 'J28 → J32 · 5 à 8 min' },
  voletE: { t: 'Une petite pause ?', d: 'Après 14 jours sans visite · 30 s' },
};
export const NEUTRAL =
  'Il n’y a ni bonne ni mauvaise réponse : ce n’est pas toi qui es évalué, mais l’application Myrte. Réponds simplement selon ta situation réelle.';

const VOLET_A = [
  ['A1', 'J’ai l’habitude de planifier précisément mes jours et créneaux de sport à l’avance.'],
  [
    'A2',
    'J’anticipe à l’avance une solution de secours quand j’ai un imprévu (travail, fatigue, météo).',
  ],
  [
    'A3',
    'Quand ma séance prévue saute, j’arrive facilement à la décaler ou à faire une séance plus courte plutôt que d’abandonner ma semaine.',
  ],
  [
    'A4',
    'Quand je rate une séance ou que je lève le pied, je culpabilise et j’ai l’impression d’avoir gâché ma semaine.',
  ],
  ['A5', 'Je fais du sport parce que ça me fait du bien et que j’en ai envie, pas par contrainte.'],
  [
    'A6',
    'Je me sens capable de tenir mon rythme sportif sur la durée, même les semaines chargées.',
  ],
  ['A7', 'Je me sens entouré(e) et soutenu(e) par mes proches ou amis dans ma pratique sportive.'],
] as const;
const MECHANISMS = [
  { id: 'circle', label: 'Cercle d’amis et encouragements' },
  { id: 'sos', label: 'Bouton Coup de mou' },
  { id: 'outings', label: 'Sorties locales par ville et rayon' },
  { id: 'challenges', label: 'Défis en binôme ou en équipe' },
  { id: 'coop', label: 'Défi communautaire coopératif' },
] as const;
const D2 = [
  'Aucun imprévu rencontré',
  'Oui, séance maintenue telle que prévue malgré l’imprévu',
  'Oui, séance adaptée, décalée ou plan de secours activé',
  'Oui, séance annulée sans modification',
];
const VOLET_E = [
  'Manque de temps / travail / imprévus',
  'Fatigue ou baisse de motivation',
  'Vacances ou déplacement',
  'Gêne physique passagère ou besoin de repos',
  'Je continue mon sport mais sans le noter dans l’application',
  'L’application ne me convenait pas',
];
const D4 = ['Favorable', 'Neutre', 'Défavorable', 'Non utilisé'];

type Answers = Record<string, string | number | string[]>;

/* ---------- Bandeau dans l'application (édition complète seulement) ---------- */
export function QuestionnaireBanner(): JSX.Element | null {
  const { store, persona, ui, apply } = useMyrte();
  const [open, setOpen] = useState<Milestone | null>(null);
  const study = getPersonaStudy(store, persona);
  const today = new Date().toISOString().slice(0, 10);
  const deferred = Boolean(
    store.questionnaires.deferredUntil && today < store.questionnaires.deferredUntil,
  );
  if (
    ui.edition === 'public' ||
    study.status !== 'active' ||
    !study.optIn ||
    store.questionnaires.j14 ||
    deferred ||
    ui.tab !== 'today'
  )
    return null;
  return (
    <>
      <aside
        className="qbanner glass fade"
        aria-label="Questionnaire"
        data-myrte-label="Bandeau questionnaire J14"
      >
        <FileTextIcon className="ic" size={20} />
        <p>
          <b>Ton point à deux semaines est prêt.</b>{' '}
          <span className="muted">4 minutes, quand tu veux jusqu’à J18.</span>
        </p>
        <button type="button" className="btn now" onClick={() => setOpen('j14')}>
          Répondre
        </button>
        <button
          type="button"
          className="link"
          onClick={() =>
            apply((s) => deferQuestionnaireBanner(s), { toast: 'On te le rappelle demain.' })
          }
        >
          Demain
        </button>
      </aside>
      <QuestionnaireSheet milestone={open} onClose={() => setOpen(null)} />
    </>
  );
}

/* ---------- Accès depuis le Profil ---------- */
export function QuestionnaireLauncher(): JSX.Element {
  const { store, ui } = useMyrte();
  const [open, setOpen] = useState<Milestone | null>(null);
  const list: Milestone[] = ui.edition === 'public' ? ['t0'] : ['t0', 'j14', 'j28', 'voletE'];
  return (
    <>
      <ul className="rows qlist">
        {list.map((m) => {
          const done = Boolean(store.questionnaires[m]);
          return (
            <li key={m}>
              <FileTextIcon className="ic" size={20} />
              <span>
                <b>{MILESTONE_LABEL[m].t}</b>
                <small className="muted block">{MILESTONE_LABEL[m].d}</small>
              </span>
              <button
                type="button"
                className={`btn ${done ? 'soft' : 'now'}`}
                onClick={() => setOpen(m)}
              >
                {done ? 'Revoir' : 'Répondre'}
              </button>
            </li>
          );
        })}
      </ul>
      <QuestionnaireSheet milestone={open} onClose={() => setOpen(null)} />
    </>
  );
}

/* ---------- Le formulaire, page par page ---------- */
interface Step {
  title: string;
  /** Pourquoi cette question est posée, en une phrase. */
  why?: string;
  render: (a: Answers, set: (k: string, v: Answers[string]) => void) => JSX.Element;
  ready?: (a: Answers) => boolean;
}

export function QuestionnaireSheet({
  milestone,
  onClose,
  onDone,
}: {
  milestone: Milestone | null;
  onClose: () => void;
  onDone?: () => void;
}): JSX.Element {
  const { store, persona, apply } = useMyrte();
  const [step, setStep] = useState(0);
  const [intro, setIntro] = useState(true);
  const [ack, setAck] = useState(false);
  const [a, setA] = useState<Answers>({});
  const goals = store.goals.filter((g) => g.personaId === persona);
  const cap = goals.find((g) => g.category === 'sport_cap');
  const well = goals.find((g) => g.category === 'wellbeing');
  const slots = store.routineSlots.filter((s) => s.personaId === persona).length;
  const set = (k: string, v: Answers[string]): void => setA((x) => ({ ...x, [k]: v }));
  const steps = useMemo(
    () => buildSteps(milestone, { cap: cap?.title, well: well?.title, slots }),
    [milestone, cap?.title, well?.title, slots],
  );
  const close = (): void => {
    setStep(0);
    setIntro(true);
    setAck(false);
    setA({});
    onClose();
  };
  const cur = steps[step];
  const last = step === steps.length - 1;
  const submit = (): void => {
    if (!milestone) return;
    const now = new Date().toISOString();
    const voletA = Object.fromEntries(VOLET_A.map(([k]) => [k, Number(a[k] ?? 3)]));
    const num = (k: string, d: number): number => (typeof a[k] === 'number' ? (a[k] as number) : d);
    const str = (k: string): string => (typeof a[k] === 'string' ? (a[k] as string) : '');
    const mech = (p: string): Record<string, string> =>
      Object.fromEntries(MECHANISMS.map((m) => [m.id, String(a[`${p}_${m.id}`] ?? 'Non utilisé')]));
    if (milestone === 't0') {
      const t0: T0Submission = {
        submittedAt: now,
        ageBand: str('ageBand'),
        gender: str('gender'),
        sportSituation: str('situation'),
        rhythm4Weeks: str('rhythm'),
        habitualObstacles: (a.obstacles as string[]) ?? [],
        voletA,
        b1Note: num('B1', 5),
        ...(cap ? { b2Note: num('B2', 5) } : {}),
        ...(well ? { b3Note: num('B3', 5) } : {}),
      };
      apply((s) => saveQuestionnaireSubmission(s, 't0', t0), {
        toast: 'Merci, c’est enregistré.',
        event: 'questionnaire.sent',
      });
    } else if (milestone === 'j14') {
      const j14: J14Submission = {
        submittedAt: now,
        voletA,
        b1Score: num('B1', 5),
        ...(cap ? { b2Score: num('B2', 5) } : {}),
        ...(well ? { b3Score: num('B3', 5) } : {}),
        c1Load: num('C1', 2),
        c2aPlanB: String(a.C2a ?? 'Non utilisé'),
        c2bGuides: String(a.C2b ?? 'Non consulté'),
        c3SocialEffect: mech('C3'),
        c4Pressure: num('C4', 1),
        c5OpenNote: str('C5'),
      };
      apply((s) => saveQuestionnaireSubmission(s, 'j14', j14), {
        toast: 'Merci pour ce point.',
        event: 'questionnaire.sent',
      });
    } else if (milestone === 'j28') {
      const j28: J28Submission = {
        submittedAt: now,
        voletA,
        b1Score: num('B1', 5),
        c1Load: num('C1', 2),
        c2aPlanB: String(a.C2a ?? 'Non utilisé'),
        c2bGuides: String(a.C2b ?? 'Non consulté'),
        c4Pressure: num('C4', 1),
        d1Global: num('D1', 5),
        d2Choice: str('D2') || D2[0]!,
        d2Story: str('D2story'),
        d3AdjustedRoutine: a.D3 === 'Oui' ? 'yes' : 'no',
        d3Detail: str('D3detail'),
        d4aMap: mech('D4a'),
        d4bMap: mech('D4b'),
        d4PressureAlert: a.D4pressure === 'Oui',
        d5FavoriteFeature: str('D5a'),
        d5MainImprovement: str('D5b'),
      };
      apply((s) => saveQuestionnaireSubmission(s, 'j28', j28), {
        toast: 'Merci, ton bilan est enregistré.',
        event: 'questionnaire.sent',
      });
    } else {
      const e: VoletESubmission = {
        submittedAt: now,
        selectedReasons: (a.E1 as string[]) ?? [],
        reasonOtherText: str('E1text'),
      };
      apply((s) => saveQuestionnaireSubmission(s, 'voletE', e), {
        toast: 'Merci. Reviens quand tu veux.',
        event: 'questionnaire.sent',
      });
    }
    onDone?.();
    close();
  };
  return (
    <Sheet
      open={Boolean(milestone)}
      onClose={close}
      wide
      kicker={
        milestone
          ? intro
            ? MILESTONE_LABEL[milestone].t
            : `${MILESTONE_LABEL[milestone].t} · ${step + 1}/${steps.length}`
          : ''
      }
      title={intro ? 'Avant de commencer' : (cur?.title ?? '')}
      footer={
        <>
          <button
            type="button"
            className="btn soft"
            onClick={() => {
              setAck(false);
              if (intro) close();
              else if (step === 0) setIntro(true);
              else setStep(step - 1);
            }}
          >
            {intro ? 'Plus tard' : 'Retour'}
          </button>
          <button
            type="button"
            className="btn now"
            disabled={!intro && cur?.ready ? !cur.ready(a) : false}
            onClick={() => {
              if (intro) {
                setIntro(false);
                return;
              }
              if (last) {
                submit();
                return;
              }
              setAck(true);
              setStep(step + 1);
            }}
          >
            {intro ? 'Commencer' : last ? 'Envoyer' : 'Suivant'}
          </button>
        </>
      }
    >
      {intro ? (
        <div className="stack">
          <p className="note">{NEUTRAL}</p>
          <p>
            <b>Pourquoi ces questions ?</b> Elles servent à comprendre si Myrte t’aide à garder ta
            pratique, pas à te noter. Chaque question dit pourquoi elle est posée.
          </p>
          <p className="muted">
            {steps.length} étape{steps.length > 1 ? 's' : ''} courte{steps.length > 1 ? 's' : ''}.
            Tu peux répondre plus tard : tes réponses ne sont pas gardées tant que tu n’as pas
            envoyé.
          </p>
          {store.questionnaires[milestone ?? 't0'] ? (
            <p className="hint">Tu as déjà répondu : un nouvel envoi remplace le précédent.</p>
          ) : null}
        </div>
      ) : (
        <>
          <div className="progress" aria-hidden="true">
            <i style={{ width: `${((step + 1) / Math.max(1, steps.length)) * 100}%` }} />
          </div>
          <p className="small muted" role="status" aria-live="polite">
            {ack && step > 0 ? 'Ok, je note.' : ''}
          </p>
          {cur?.why ? (
            <p className="hint">
              <b>Pourquoi cette étape :</b> {cur.why}
            </p>
          ) : null}
          {cur ? cur.render(a, set) : null}
        </>
      )}
    </Sheet>
  );
}

function Likert({
  k,
  q,
  a,
  set,
  low = 'Pas du tout d’accord',
  high = 'Tout à fait d’accord',
}: {
  k: string;
  q: string;
  a: Answers;
  set: (k: string, v: number) => void;
  low?: string;
  high?: string;
}): JSX.Element {
  return (
    <div className="qitem">
      <p>
        <b>{k}.</b> {q}
      </p>
      <ScalePicker
        min={1}
        max={5}
        value={(a[k] as number) ?? null}
        onChange={(v) => set(k, v)}
        label={q}
        lowLabel={low}
        highLabel={high}
      />
    </div>
  );
}

function Pick({
  k,
  q,
  options,
  a,
  set,
  multiple = false,
}: {
  k: string;
  q: string;
  options: readonly string[];
  a: Answers;
  set: (k: string, v: Answers[string]) => void;
  multiple?: boolean;
}): JSX.Element {
  return (
    <div className="qitem">
      <p>{q}</p>
      <ChoiceChips
        options={options.map((o) => ({ id: o, label: o }))}
        value={(a[k] as string | string[] | undefined) ?? (multiple ? [] : null)}
        onChange={(v) => set(k, v ?? (multiple ? [] : ''))}
        label={q}
        multiple={multiple}
      />
    </div>
  );
}

function Text({
  k,
  q,
  a,
  set,
}: {
  k: string;
  q: string;
  a: Answers;
  set: (k: string, v: string) => void;
}): JSX.Element {
  return (
    <label className="field qitem">
      <span>{q}</span>
      <textarea
        className="input"
        value={(a[k] as string) ?? ''}
        onChange={(e) => set(k, e.target.value)}
        maxLength={400}
      />
      <small>Facultatif. N’écris pas de donnée de santé ni le nom d’une autre personne.</small>
    </label>
  );
}

function buildSteps(
  m: Milestone | null,
  ctx: { cap?: string | undefined; well?: string | undefined; slots: number },
): Step[] {
  if (!m) return [];
  const voletA: Step = {
    title: 'Tes habitudes',
    why: 'Pour situer ton point de départ. Aucune réponse n’est meilleure qu’une autre.',
    render: (a, set) => (
      <>
        {VOLET_A.map(([k, q]) => (
          <Likert key={k} k={k} q={q} a={a} set={set} />
        ))}
      </>
    ),
    ready: (a) => VOLET_A.every(([k]) => typeof a[k] === 'number'),
  };
  const voletB: Step = {
    title: 'Ta semaine-type et tes objectifs',
    why: 'Pour comparer ce que tu prévois avec ce que tu fais, sans jugement.',
    render: (a, set) => (
      <>
        <div className="qitem">
          <p>
            <b>B1.</b> Ta semaine-type prévoit <b>{ctx.slots} séances</b>. Sur les 2 dernières
            semaines, as-tu tenu ce rythme ?
          </p>
          <ScalePicker
            min={1}
            max={10}
            value={(a.B1 as number) ?? null}
            onChange={(v) => set('B1', v)}
            label="Tenue du rythme"
            lowLabel="Pas du tout"
            highLabel="Parfaitement"
          />
        </div>
        {ctx.cap ? (
          <div className="qitem">
            <p>
              <b>B2.</b> Ton cap « {ctx.cap} » : où en es-tu ?
            </p>
            <ScalePicker
              min={1}
              max={10}
              value={(a.B2 as number) ?? null}
              onChange={(v) => set('B2', v)}
              label="Avancement du cap"
              lowLabel="Au départ"
              highLabel="Atteint"
            />
          </div>
        ) : null}
        {ctx.well ? (
          <div className="qitem">
            <p>
              <b>B3.</b> « {ctx.well} » : sur les 2 dernières semaines, sur 10 ?
            </p>
            <ScalePicker
              min={1}
              max={10}
              value={(a.B3 as number) ?? null}
              onChange={(v) => set('B3', v)}
              label="Repère bien-être"
              lowLabel="Très difficile"
              highLabel="Très facile"
            />
          </div>
        ) : null}
      </>
    ),
    ready: (a) => typeof a.B1 === 'number',
  };
  const voletC: Step = {
    title: 'L’application',
    why: 'Pour savoir ce qui t’aide et ce qui te gêne dans Myrte.',
    render: (a, set) => (
      <>
        <Likert
          k="C1"
          q="Le temps et l’effort pour noter tes séances."
          a={a}
          set={set}
          low="Très léger"
          high="Trop lourd"
        />
        <Pick
          k="C2a"
          q="C2a. Les statuts Adapté, Décalé, Repos choisi et le Plan B t’ont-ils été utiles ?"
          options={['1', '2', '3', '4', '5', 'Non utilisé']}
          a={a}
          set={set}
        />
        <Pick
          k="C2b"
          q="C2b. Les fiches repères et « Le saviez-vous ? » étaient-elles claires et utiles ?"
          options={['1', '2', '3', '4', '5', 'Non consulté']}
          a={a}
          set={set}
        />
        <div className="qitem">
          <p>
            C3. Ces fonctions t’ont-elles donné envie de bouger ? (1 = pas du tout, 5 = beaucoup)
          </p>
          {MECHANISMS.map((mm) => (
            <div key={mm.id} className="mech">
              <span>{mm.label}</span>
              <ChoiceChips
                options={['1', '2', '3', '4', '5', 'Non utilisé'].map((o) => ({ id: o, label: o }))}
                value={(a[`C3_${mm.id}`] as string) ?? null}
                onChange={(v) => set(`C3_${mm.id}`, (v as string) ?? '')}
                label={mm.label}
              />
            </div>
          ))}
        </div>
        <Likert
          k="C4"
          q="As-tu ressenti une pression ou une injustice dans l’application ?"
          a={a}
          set={set}
          low="Pas du tout"
          high="Beaucoup"
        />
        <Text k="C5" q="C5. Qu’est-ce qui aide le plus, ou qui bloque ?" a={a} set={set} />
      </>
    ),
  };
  if (m === 't0')
    return [
      {
        title: 'Pour mieux te connaître',
        why: 'Pour décrire le groupe de participants, de façon anonyme.',
        render: (a, set) => (
          <>
            <Pick
              k="ageBand"
              q="Ta tranche d’âge"
              options={['18–24', '25–34', '35–44', '45–54', '55 et plus']}
              a={a}
              set={set}
            />
            <Pick
              k="gender"
              q="Tu te décris comme"
              options={['Femme', 'Homme', 'Autre', 'Je préfère ne pas répondre']}
              a={a}
              set={set}
            />
            <Pick
              k="situation"
              q="Ta situation avec le sport aujourd’hui"
              options={['Je reprends', 'Je pratique un peu', 'Je pratique régulièrement']}
              a={a}
              set={set}
            />
            <Pick
              k="rhythm"
              q="Ton rythme moyen ces 4 dernières semaines"
              options={['0 séance', '1 par semaine', '2 par semaine', '3 et plus']}
              a={a}
              set={set}
            />
            <Pick
              k="obstacles"
              q="Ce qui te freine d’habitude (plusieurs choix)"
              options={[
                'Fatigue',
                'Travail',
                'Manque de temps',
                'Coup de mou',
                'Météo ou gêne passagère',
              ]}
              a={a}
              set={set}
              multiple
            />
          </>
        ),
        ready: (a) => Boolean(a.ageBand && a.situation),
      },
      voletA,
      voletB,
    ];
  if (m === 'j14') return [voletA, voletB, voletC];
  if (m === 'j28')
    return [
      voletA,
      voletB,
      voletC,
      {
        title: 'Ton bilan',
        render: (a, set) => (
          <>
            <div className="qitem">
              <p>
                <b>D1.</b> De 0 à 10, Myrte t’a-t-il aidé à être plus régulier, mieux organisé ou
                plus serein ?
              </p>
              <ScalePicker
                min={0}
                max={10}
                value={(a.D1 as number) ?? null}
                onChange={(v) => set('D1', v)}
                label="Note globale"
                lowLabel="Pas du tout"
                highLabel="Énormément"
              />
            </div>
            <Pick
              k="D2"
              q="D2. Face à un imprévu, que s’est-il passé ?"
              options={D2}
              a={a}
              set={set}
            />
            <Text
              k="D2story"
              q="Raconte en une phrase cet imprévu et ce que tu as fait."
              a={a}
              set={set}
            />
            <Pick
              k="D3"
              q="D3. Ton bilan ou les repères t’ont-ils fait changer un créneau, un Plan B ou un type de séance ?"
              options={['Non', 'Oui']}
              a={a}
              set={set}
            />
            {a.D3 === 'Oui' ? <Text k="D3detail" q="Lequel ?" a={a} set={set} /> : null}
          </>
        ),
        ready: (a) => typeof a.D1 === 'number' && Boolean(a.D2),
      },
      {
        title: 'Le cercle, mécanisme par mécanisme',
        render: (a, set) => (
          <>
            {MECHANISMS.map((mm) => (
              <div key={mm.id} className="qitem mech2">
                <p>
                  <b>{mm.label}</b>
                </p>
                <span className="small muted">D4a · Effet sur ta motivation</span>
                <ChoiceChips
                  options={D4.map((o) => ({ id: o, label: o }))}
                  value={(a[`D4a_${mm.id}`] as string) ?? null}
                  onChange={(v) => set(`D4a_${mm.id}`, (v as string) ?? '')}
                  label={`Motivation : ${mm.label}`}
                />
                <span className="small muted">D4b · Effet sur le maintien de tes séances</span>
                <ChoiceChips
                  options={D4.map((o) => ({ id: o, label: o }))}
                  value={(a[`D4b_${mm.id}`] as string) ?? null}
                  onChange={(v) => set(`D4b_${mm.id}`, (v as string) ?? '')}
                  label={`Maintien : ${mm.label}`}
                />
              </div>
            ))}
            <Pick
              k="D4pressure"
              q="Un de ces mécanismes t’a-t-il mis une pression ?"
              options={['Non', 'Oui']}
              a={a}
              set={set}
            />
            <Text k="D5a" q="D5. La fonction à garder absolument" a={a} set={set} />
            <Text k="D5b" q="L’amélioration la plus importante" a={a} set={set} />
          </>
        ),
      },
    ];
  return [
    {
      title: 'On ne t’a pas vu depuis 14 jours',
      render: (a, set) => (
        <>
          <p className="lead">Pas de reproche : on veut juste comprendre. 30 secondes.</p>
          <Pick
            k="E1"
            q="E1. Qu’est-ce qui s’est passé ? (plusieurs choix)"
            options={VOLET_E}
            a={a}
            set={set}
            multiple
          />
          {((a.E1 as string[]) ?? []).includes(VOLET_E[5]!) ? (
            <Text k="E1text" q="Si tu veux, en une phrase" a={a} set={set} />
          ) : null}
        </>
      ),
    },
  ];
}

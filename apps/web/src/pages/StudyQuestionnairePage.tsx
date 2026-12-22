import { BookOpenIcon, LoadingState, SendIcon } from '@myrte/ui';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { useBlocker } from 'react-router';
import { Link } from '../app/Link';
import { getMyGoals, submitMyQuestionnaire } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { APP_VERSION } from '../lib/app-version';
import { supabase } from '../lib/supabase';
import { usePrivateRead } from '../lib/usePrivateRead';
import { loadStudyOverview, studyError } from '../study/overview';
import { requireGoals } from '../goals/goals';
import { GoalFirst } from '../study/GoalFirst';
import { QuestionField } from '../study/QuestionField';
import {
  buildAnswers,
  isAnswered,
  isOptional,
  NEUTRAL_NOTE,
  QUESTIONNAIRE_LABEL,
  questionnairePages,
  type Question,
  type Answers,
} from '../study/questionnaire';

interface Draft {
  owner: string | null;
  milestone: string | null;
  /** -1 is the welcome screen. */
  index: number;
  answers: Answers;
}
const emptyDraft: Draft = { owner: null, milestone: null, index: -1, answers: {} };
const AUTO_ADVANCE_MS = 260;

/**
 * Avant le T0, au moins un objectif (Livrable 2, CDC V2 §9.2 étape 3) : sans lui, B2 et B3
 * n'ont pas de point de départ. Un objectif de régularité suffit, B1 en parle.
 */
async function loadQuestionnaire() {
  const overview = await loadStudyOverview();
  if (overview.due?.kind !== 'initial' || (overview.targets?.goals.length ?? 0) > 0)
    return { ...overview, needsGoal: false };
  const goals = await getMyGoals(supabase);
  if (goals.error) throw goals.error;
  return {
    ...overview,
    needsGoal: !requireGoals(goals.data).some((goal) => goal.status === 'active'),
  };
}

export function StudyQuestionnairePage() {
  const { user } = useAuth();
  const { data, error, phase, retry } = usePrivateRead(loadQuestionnaire, studyError);
  // Lives in the page, not in the loaded data: a token refresh reloads the
  // overview but must never erase the answers. Kept in memory only.
  const [stored, setStored] = useState<Draft>(emptyDraft);
  const [hint, setHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showMissing, setShowMissing] = useState(false);
  const [sentFor, setSentFor] = useState<string | null>(null);
  // Garde l'étape ouverte pendant un rechargement : l'objectif en cours de saisie n'est pas perdu.
  const [goalFor, setGoalFor] = useState<string | null>(null);
  const lock = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const owner = user?.id ?? null;
  const due = data?.due ?? null;
  const sent = sentFor !== null && sentFor === owner;
  const draft: Draft =
    due && stored.owner === owner && stored.milestone === due.milestone
      ? stored
      : { ...emptyDraft, owner, milestone: due?.milestone ?? null };
  const needsGoal = Boolean(data?.needsGoal);
  useEffect(() => {
    if (needsGoal) setGoalFor(owner);
  }, [needsGoal, owner]);
  const dirty = !sent && Object.keys(draft.answers).length > 0;

  // The phone's back gesture goes to the previous question, never out of the form.
  const blocker = useBlocker(dirty);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    const current = draftRef.current;
    if (blocker.location.pathname === '/etude/questionnaire' || current.index > 0) {
      blocker.reset();
      if (current.index > 0) setStored({ ...current, index: current.index - 1 });
      return;
    }
    if (window.confirm('Quitter le questionnaire ? Vos réponses ne seront pas gardées.'))
      blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Each new screen is announced by moving the focus to its question.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [draft.index]);

  if (sent)
    return (
      <section className="ak-gate" aria-labelledby="questionnaire-title">
        <header className="ak-gate-head">
          <span className="ak-gate-ic" aria-hidden="true">
            <SendIcon size={26} />
          </span>
          <h1 id="questionnaire-title" className="h1">
            Merci
          </h1>
          <p role="status" className="ak-plain">
            Vos réponses sont bien enregistrées.
          </p>
        </header>
        <Link className="btn now big wide" to="/accueil">
          Retourner à l’accueil
        </Link>
      </section>
    );
  if (needsGoal || (owner !== null && goalFor === owner))
    return (
      <GoalFirst
        onDone={() => {
          setGoalFor(null);
          retry();
        }}
      />
    );
  if (phase === 'loading') return <LoadingState label="Chargement du questionnaire…" />;
  if (error || !data)
    return (
      <section className="ak-page" aria-labelledby="questionnaire-title">
        <h1 id="questionnaire-title" className="h1">
          Questionnaire
        </h1>
        <p role="alert">{error}</p>
        <button type="button" className="btn soft" onClick={retry}>
          Réessayer le chargement du questionnaire
        </button>
      </section>
    );
  if (!due || !data.targets)
    return (
      <section className="ak-page" aria-labelledby="questionnaire-title">
        <h1 id="questionnaire-title" className="h1">
          Questionnaire
        </h1>
        <p>Aucun questionnaire à remplir pour le moment.</p>
        <Link className="btn soft" to="/etude">
          Retourner à l’espace Étude
        </Link>
      </section>
    );

  const milestone = due.milestone;
  const targets = data.targets;
  const label = QUESTIONNAIRE_LABEL[due.kind];
  const pages = questionnairePages(due.kind, targets, draft.answers);
  const count = pages.reduce((total, item) => total + item.questions.length, 0);
  const index = Math.min(draft.index, pages.length - 1);
  const page = index >= 0 ? pages[index]! : null;
  const last = index === pages.length - 1;
  const needed = (item: Question, answers: Answers) =>
    !isOptional(item) && !isAnswered(item, answers);

  function show(next: Draft) {
    window.clearTimeout(timer.current);
    setHint(null);
    setShowMissing(false);
    setStored(next);
  }

  async function send(answers: Answers) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setHint(null);
    try {
      const result = await submitMyQuestionnaire(supabase, {
        milestone,
        answers: buildAnswers(due!.kind, targets, answers),
        appVersion: APP_VERSION,
      });
      if (result.error) throw result.error;
      if ((result.data as { milestone?: unknown } | null)?.milestone !== milestone)
        throw new Error('questionnaire_unconfirmed');
      setStored(emptyDraft);
      setSentFor(owner);
    } catch (cause) {
      setHint(`${studyError(cause)} Vos réponses restent sur cet écran.`);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function next(answers: Answers) {
    const missing = page ? page.questions.filter((item) => needed(item, answers)) : [];
    if (missing.length > 0) {
      setShowMissing(true);
      setHint(
        page!.questions.length === 1
          ? missing[0]!.type === 'choice' ||
            missing[0]!.type === 'yesno' ||
            missing[0]!.type === 'choices'
            ? 'Choisissez une réponse pour continuer.'
            : 'Déplacez le curseur ou touchez un chiffre pour répondre.'
          : missing.length === 1
            ? 'Il reste une réponse sur cet écran.'
            : `Il reste ${missing.length} réponses sur cet écran.`,
      );
      document
        .getElementById(`q-${missing[0]!.key}`)
        ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (last) void send(answers);
    else show({ ...draft, index: index + 1, answers });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    next(draft.answers);
  }

  function onAnswers(answers: Answers, moveOn?: boolean) {
    window.clearTimeout(timer.current);
    setHint(null);
    setStored({ ...draft, answers });
    // A lone tap answer moves on by itself, after showing the choice. Never on a
    // screen of several questions, nor on the last one: sending needs a tap.
    if (moveOn && !last && page?.questions.length === 1 && !page.title)
      timer.current = window.setTimeout(
        () =>
          setStored((current) => {
            setShowMissing(false);
            return { ...current, index: current.index + 1 };
          }),
        AUTO_ADVANCE_MS,
      );
  }

  if (!page)
    return (
      <section className="ak-gate ak-quiz-intro" aria-labelledby="questionnaire-title">
        <header className="ak-gate-head">
          <span className="ak-gate-ic" aria-hidden="true">
            <BookOpenIcon size={26} />
          </span>
          <h1 id="questionnaire-title" className="h1" ref={titleRef} tabIndex={-1}>
            {label.title}
          </h1>
          <p>
            {count} questions courtes sur {pages.length} écrans · {label.duration}. Presque tout se
            fait en touchant une réponse ou en faisant glisser un curseur.
          </p>
        </header>
        <p className="ak-gate-note">{NEUTRAL_NOTE}</p>
        <button
          type="button"
          className="btn now big wide"
          onClick={() => show({ ...draft, index: 0 })}
        >
          Commencer
        </button>
      </section>
    );

  const allOptionalEmpty = page.questions.every(
    (item) => isOptional(item) && !isAnswered(item, draft.answers),
  );
  const single = page.questions.length === 1 && !page.title;
  return (
    <form className="q-screen ak-quiz" onSubmit={onSubmit} noValidate aria-labelledby="q-question">
      <div className="q-progress">
        <div>
          <span>{page.section}</span>
          <span>
            {index + 1} / {pages.length}
          </span>
        </div>
        <div
          className="q-bar"
          role="progressbar"
          aria-label="Avancement du questionnaire"
          aria-valuemin={0}
          aria-valuemax={pages.length}
          aria-valuenow={index + 1}
          style={{ '--q-done': (index + 1) / pages.length } as CSSProperties}
        />
      </div>
      <div className={single ? 'q-body' : 'q-body is-group'} key={index}>
        <h1 id="q-question" ref={titleRef} tabIndex={-1}>
          {single ? page.questions[0]!.text : page.title}
        </h1>
        {page.questions.map((item) =>
          single ? (
            <QuestionField
              key={item.key}
              question={item}
              answers={draft.answers}
              labelId="q-question"
              onAnswers={onAnswers}
            />
          ) : (
            <div
              key={item.key}
              className="q-item"
              role="group"
              aria-labelledby={`q-${item.key}`}
              data-missing={showMissing && needed(item, draft.answers)}
            >
              <h2 id={`q-${item.key}`}>{item.text}</h2>
              <QuestionField
                question={item}
                answers={draft.answers}
                labelId={`q-${item.key}`}
                compact
                onAnswers={onAnswers}
              />
            </div>
          ),
        )}
      </div>
      <div className="q-foot">
        {hint ? <p role="alert">{hint}</p> : null}
        <div className="q-actions">
          {index > 0 ? (
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() => show({ ...draft, index: index - 1 })}
            >
              Retour
            </button>
          ) : null}
          <button type="submit" disabled={busy}>
            {busy
              ? 'Envoi…'
              : last
                ? 'Envoyer mes réponses'
                : allOptionalEmpty
                  ? 'Passer'
                  : 'Continuer'}
          </button>
        </div>
      </div>
    </form>
  );
}

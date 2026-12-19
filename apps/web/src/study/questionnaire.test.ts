import { describe, expect, it } from 'vitest';
import {
  buildAnswers,
  goalSliderRange,
  isAnswered,
  isOptional,
  questionnairePages,
  questionnaireScreens,
  requireStudyOverview,
  USED_KEY,
  type Answers,
  type QuestionnaireKind,
  type StudyTargets,
} from './questionnaire';

const targets: StudyTargets = {
  weekly_sessions: 3,
  goals: [
    {
      id: 'cap',
      category: 'sport_cap',
      title: 'Courir 10 km',
      unit: 'km',
      current_value: 6,
      target_value: 10,
    },
    {
      id: 'repere',
      category: 'wellbeing',
      title: 'Monter les étages',
      unit: null,
      current_value: 5,
      target_value: 10,
    },
  ],
};
const overview = {
  enrollment: 'closed',
  notice_version: 'notice-v2',
  participating: true,
  withdrawn: false,
  due: {
    milestone: 'J0',
    kind: 'initial',
    available_until: '2027-02-24',
    can_defer: true,
    deferred: false,
  },
  completed: [],
  targets,
};

describe('study overview', () => {
  it('refuses a malformed answer instead of hiding a questionnaire', () => {
    expect(requireStudyOverview(overview).due?.milestone).toBe('J0');
    for (const bad of [
      null,
      [],
      { ...overview, due: {} },
      { ...overview, due: { ...overview.due, kind: 'other' } },
      { ...overview, targets: null },
      { ...overview, completed: null },
    ])
      expect(() => requireStudyOverview(bad)).toThrow('study_overview_unconfirmed');
  });
});

describe('study questionnaires', () => {
  const keys = (kind: QuestionnaireKind, answers: Answers = {}) =>
    questionnaireScreens(kind, targets, answers).map((question) => question.key);

  it('asks one question per screen, the same seven habits at every milestone', () => {
    for (const kind of ['initial', 'mid', 'final', 'followup'] as const)
      expect(keys(kind)).toEqual(
        expect.arrayContaining(['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'b1']),
      );
    expect(keys('pause')).toEqual(['e1']);
  });

  it('shows the exact rhythm and goals of the person', () => {
    const texts = questionnaireScreens('mid', targets, {}).map((question) => question.text);
    expect(texts).toContain(
      'Votre semaine-type prévoit 3 séances. Sur les 2 dernières semaines, avez-vous tenu ce rythme ?',
    );
    expect(keys('mid')).toEqual(expect.arrayContaining(['value:cap', 'score:cap', 'score:repere']));
  });

  it('only asks about the functions the person used', () => {
    expect(keys('final').filter((key) => key.startsWith('c3:') || key.startsWith('d4:'))).toEqual(
      [],
    );
    expect(keys('final')).not.toContain('d4_pressure');
    const used = keys('final', { [USED_KEY]: ['circle'] });
    expect(used).toEqual(expect.arrayContaining(['c3:circle', 'd4:circle', 'd4_pressure']));
    expect(used).not.toContain('c3:support');
  });

  it('opens follow-up screens only when they apply', () => {
    expect(keys('final', { d2: 'none', d3: false })).not.toContain('d2_causes');
    expect(keys('final', { d2: 'kept', d3: true })).toEqual(
      expect.arrayContaining(['d2_causes', 'd3_changes']),
    );
  });

  it('needs closed answers, never a free text', () => {
    const [slider] = questionnaireScreens('mid', targets, {});
    expect(isAnswered(slider!, {})).toBe(false);
    expect(isAnswered(slider!, { a1: 3 })).toBe(true);
    const value = questionnaireScreens('mid', targets, {}).find((q) => q.key === 'value:cap')!;
    expect(isOptional(value)).toBe(true);
  });

  it('never sends a hidden, empty or unknown answer', () => {
    const answers: Answers = {
      [USED_KEY]: ['circle'],
      c3: { circle: 4, support: 2 },
      d4a: { circle: 'favorable' },
      d4b: { circle: 'neutral' },
      d4_pressure: ['circle', 'support'],
      d2: 'none',
      d2_causes: ['weather'],
      d2_story: 'texte devenu hors sujet',
      d3: false,
      d3_detail: 'idem',
      d5_keep: '   ',
      intrus: 'x',
      goal_scores: { cap: 6, repere: 7, ancien: 9 },
      goal_values: { cap: 7 },
    };
    const sent = buildAnswers('final', targets, answers);
    for (const key of ['d2_causes', 'd2_story', 'd3_detail', 'd5_keep', 'intrus', USED_KEY])
      expect(sent).not.toHaveProperty(key);
    expect(sent.c3).toEqual({
      circle: 4,
      support: 'unused',
      outings: 'unused',
      challenges: 'unused',
      community: 'unused',
    });
    expect(sent.d4a).toMatchObject({ circle: 'favorable', support: 'unused' });
    expect(sent.d4_pressure).toEqual(['circle']);
    expect(sent.goal_scores).toEqual({ cap: 6, repere: 7 });
    expect(sent.goal_values).toEqual({ cap: 7 });
  });

  it('gives a sport goal slider round steps beyond the target', () => {
    expect(goalSliderRange(targets.goals[0]!)).toEqual({ max: 12.5, step: 0.25 });
    expect(
      goalSliderRange({
        ...targets.goals[0]!,
        unit: 'tractions',
        target_value: 3,
        current_value: 0,
      }),
    ).toEqual({ max: 4, step: 1 });
  });

  it('groups related questions, a few per screen, so the form stays short', () => {
    const pages = questionnairePages('final', targets, { [USED_KEY]: ['circle', 'support'] });
    const keys = pages.map((page) => page.questions.map((question) => question.key));
    expect(keys).toContainEqual(['a1', 'a2']);
    expect(keys).toContainEqual(['a5', 'a6', 'a7']);
    expect(keys).toContainEqual(['value:cap', 'score:cap']);
    expect(keys).toContainEqual(['c1', 'c4']);
    expect(keys).toContainEqual(['c3:circle', 'c3:support']);
    expect(keys).toContainEqual(['d4:circle', 'd4:support']);
    expect(Math.max(...pages.map((page) => page.questions.length))).toBeLessThanOrEqual(3);
    expect(pages.length).toBeLessThan(questionnaireScreens('final', targets, {}).length);
    // A linked question joins the screen of the answer that opens it.
    const withCause = questionnairePages('final', targets, { d2: 'kept' });
    expect(withCause.map((page) => page.questions.map((q) => q.key))).toContainEqual([
      'd2',
      'd2_causes',
    ]);
  });
});

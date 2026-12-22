import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  requireActivityPreferenceRows,
  requireActivitySettingsRows,
} from '../activities/settings-read';
import { requireCustomTags } from '../activities/custom-tags';
import { parseBodyMetricsState } from '../body-metrics/read-contract';
import { isValidPersonalExport } from '../data-export/validate';
import { requireGoals } from '../goals/goals';
import { regularityOf, requireBilanKpis, volumeOf } from '../kpis/bilan-kpis';
import { requireHistoryRows } from '../history/read-contract';
import { requireHomeSummary } from '../home/summary-contract';
import { normalizeFriendInviteToken } from '../lib/friend-invite';
import { requireNotificationPreferences } from '../notifications/preferences-read';
import { requireSessionVisibility } from '../session/session-audience';
import { requireSharingPresets } from '../privacy/sharing-preset';
import {
  requireOwnPracticeProfile,
  requireOwnProfile,
  requirePracticeChanges,
} from '../profile/read-contract';
import { requireCompletedSessionDetail } from '../session/session-detail-contract';
import { requireStudyOverview } from '../study/questionnaire';
import { requireStudyRead } from '../study/read-contract';
import { requireOwnTrends, requireTrendEvidenceDetails } from '../trends/read-contract';
import { requireWeekSessions } from '../week/week-read-state';
import { requireOwnWeeklyReviews } from '../week/weekly-reviews-read';
import { createDemoClient, demoTables, handlers } from './client';
import { addDays, monday, today } from './dates';
import { openQuestionnaire } from './handlers-account';
import { seedWorld } from './seed';
import { DEMO_PERSONAS, type World } from './world';

const SEEDED = DEMO_PERSONAS.filter((persona) => persona !== 'new_user');

function open(world: World) {
  const seen: string[] = [];
  const client = createDemoClient({
    world: () => world,
    save: () => undefined,
    notify: (name) => seen.push(name),
  });
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const { data, error } = (await client.rpc(name, args)) as {
      data: unknown;
      error: { message: string; code: string } | null;
    };
    if (error) throw new Error(`${name} : ${error.message}`);
    return data;
  };
  return { client, call, seen };
}

function sources(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === 'demo' ? [] : sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.|database\.types/.test(entry.name)
      ? [readFileSync(path, 'utf8')]
      : [];
  });
}

describe('couverture de la démo', () => {
  const root = join(import.meta.dirname, '../../../..');
  const code = [join(root, 'apps/web/src'), join(root, 'packages/database/src')].flatMap(sources);
  const used = (pattern: RegExp) =>
    [
      ...new Set(code.flatMap((text) => [...text.matchAll(pattern)].map((match) => match[1]!))),
    ].sort();

  it('répond à chaque fonction de la base appelée par l’application', () => {
    const names = used(/\.rpc\(\s*'([a-z_]+)'/g).filter((name) => !name.startsWith('admin_'));
    expect(names.length).toBeGreaterThan(90);
    expect(names.filter((name) => !(name in handlers))).toEqual([]);
  });

  it('connaît chaque table lue par l’application', () => {
    const names = used(/\.from\(\s*'([a-z_]+)'/g);
    expect(names.length).toBeGreaterThan(8);
    expect(names.filter((name) => !demoTables.includes(name))).toEqual([]);
  });
});

describe.each(SEEDED)('monde de %s', (persona) => {
  it('passe les contrôles de lecture de la vraie application', async () => {
    const world = seedWorld(persona);
    const { client, call } = open(world);
    const id = world.user_id;
    const table = async (name: string) => (await client.from(name).select('*')).data;

    const home = requireHomeSummary(await call('get_home_summary'));
    expect(home.planned_next[0]?.planned_date).toBe(today());
    expect(home.planned_next[0]?.plan_b_description).toBeTruthy();
    expect(home.pending_results).toHaveLength(1);
    const history = requireHistoryRows(await call('get_my_session_history', { p_limit: 100 }));
    for (const row of history)
      requireCompletedSessionDetail(
        await call('get_my_session_detail', { p_session_id: row.session_id }),
        row.session_id,
        row.result_status,
      );
    for (const offset of [-21, -14, -7, 0, 7])
      expect(
        requireWeekSessions(
          await call('get_week_sessions', { p_week_start: addDays(monday(today()), offset) }),
        ).length,
      ).toBeGreaterThan(0);
    requireOwnProfile(world.profile, id);
    requireOwnPracticeProfile(world.practice, id);
    requirePracticeChanges(await table('practice_profile_changes'));
    requireOwnTrends(await table('trends'), id);
    requireOwnWeeklyReviews(await table('weekly_reviews'), id);
    requireActivitySettingsRows(await table('activity_types'), id);
    requireActivityPreferenceRows(await table('user_activity_preferences'));
    requireGoals(await call('get_my_goals'));
    requireCustomTags(await call('get_my_custom_tags'));
    requireNotificationPreferences(await call('get_my_notification_preferences'));
    requireSharingPresets(await call('get_my_sharing_presets'));
    requireStudyOverview(await call('get_my_study_overview'));
    requireStudyRead(await call('get_my_study_context'), await call('get_my_study_actions'));
    expect(isValidPersonalExport(await call('export_my_data'), id)).toBe(true);
    for (const trend of world.trends)
      expect(
        requireTrendEvidenceDetails(
          await call('get_trend_evidence_details', { p_trend_id: trend.id }),
        ),
      ).toHaveLength(trend.numerator!);
  });

  it('garde qui voit une séance et propose des équipes équilibrées', async () => {
    const world = seedWorld(persona);
    const { call } = open(world);
    const session = world.sessions[0];
    if (session) {
      const first = requireSessionVisibility(
        await call('get_my_session_visibility', { p_session_id: session.id }),
        session.id,
      );
      expect(first.level).toBeNull();
      const args = { p_session_id: session.id, p_level: 'close_friends' };
      expect(
        requireSessionVisibility(await call('set_my_session_visibility', args), session.id).level,
      ).toBe('close_friends');
    }
    const friends = world.people.filter((person) => person.status === 'accepted').slice(0, 3);
    if (friends.length < 3) return;
    const id = await call('create_challenge', {
      p_format: 'team_vs_team',
      p_title: 'Nord contre Sud',
      p_starts_on: today(),
      p_ends_on: addDays(today(), 6),
      p_metric: 'sessions',
      p_mode: 'duel',
      p_target_value: 3,
    });
    for (const person of friends)
      await call('invite_to_challenge', {
        p_challenge_id: id,
        p_user_id: person.user_id,
        p_team: 1,
      });
    const teams = (await call('suggest_challenge_teams', {
      p_challenge_id: id,
      p_affinity: 'any',
    })) as { user_id: string; team: number }[];
    expect(teams.map((row) => row.team).sort()).toEqual([1, 1, 2, 2]);
    await call('apply_challenge_teams', {
      p_challenge_id: id,
      p_user_ids: teams.map((row) => row.user_id),
      p_teams: teams.map((row) => row.team),
    });
    const places = world.challenges.find((row) => row.id === id)!.participants;
    expect(places.filter((row) => row.team === 1)).toHaveLength(2);
  });

  it('ne contient ni poids, ni nom de famille, ni adresse réelle', () => {
    const world = seedWorld(persona);
    expect(parseBodyMetricsState(world.body)).toEqual({ consent: null, entries: [] });
    expect(world.email).toMatch(/@example\.org$/);
    for (const person of world.people) expect(person.display_name).toMatch(/^\p{L}+$/u);
  });

  it('montre des comptes de séances cohérents dans le Bilan', async () => {
    const { call } = open(seedWorld(persona));
    const flow = (await call('get_my_session_flow_summary', { p_days: 28 })) as Record<
      string,
      number
    >;
    const parts = [
      'as_planned',
      'plus',
      'plan_b',
      'adapted',
      'rescheduled',
      'pending',
      'rest',
      'cancelled',
    ];
    expect(parts.reduce((sum, key) => sum + flow[key]!, 0)).toBe(flow.planned_total);
    expect(flow.plan_b).toBeGreaterThan(0);
    const kpis = requireBilanKpis(await call('get_my_bilan_kpis'));
    const regularity = regularityOf(kpis);
    expect(regularity.done).toBeGreaterThan(0);
    expect(regularity.done).toBeLessThanOrEqual(regularity.contract);
    expect(volumeOf(kpis, null).sessions).toBeGreaterThanOrEqual(regularity.done);
  });
});

it('raconte les quatre semaines d’Axel avec tous les cas, quel que soit le jour', () => {
  const world = seedWorld('axel');
  const results = new Set(world.sessions.map((row) => row.result_status));
  expect(results).toEqual(
    new Set([
      'completed_as_planned',
      'completed_plus',
      'completed_adapted',
      'completed_spontaneous',
      'rest_decision',
      'cancelled',
      null,
    ]),
  );
  expect(world.trends).toHaveLength(1);
  expect(new Set(world.challenges.map((row) => row.format)).size).toBe(6);
});

describe('chaque jour de la semaine', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([0, 1, 2, 3, 4, 5, 6])(
    'les missions des testeurs restent faisables (lundi + %i jours)',
    async (offset) => {
      vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2027, 0, 4 + offset, 17) });
      const { call } = open(seedWorld('axel'));
      const home = requireHomeSummary(await call('get_home_summary'));
      expect(home.planned_next[0]?.planned_date).toBe(today());
      expect(home.planned_next[0]?.plan_b_description).toBeTruthy();
      expect(home.pending_results).toHaveLength(1);
      expect(await call('get_support_request_inbox')).toHaveLength(1);
      expect(await call('get_my_session_flow_summary', { p_days: 28 })).toMatchObject({
        plan_b: expect.any(Number) as number,
      });
    },
  );
});

describe('parcours', () => {
  it('remplit la semaine suivante, suit un changement et ne refait pas une séance retirée', async () => {
    const world = seedWorld('axel');
    const { call } = open(world);
    const week = addDays(monday(today()), 14);
    const rows = async () =>
      requireWeekSessions(await call('get_week_sessions', { p_week_start: week }));
    await call('get_my_week_contract', { p_week_start: week });
    expect(await rows()).toHaveLength(world.routine.length);
    const slot = world.routine[0]!;
    await call('save_my_routine_slot', {
      p_id: slot.id,
      p_activity_type_id: slot.activity_type_id,
      p_weekday: 7,
      p_moment: 'morning',
    });
    const moved = (await rows()).filter((row) => row.planned_date === addDays(week, 6));
    expect(moved.map((row) => row.planned_moment)).toContain('morning');
    const removed = world.sessions.find((row) => row.planned_moment === 'morning')!;
    await call('delete_planned_session', {
      p_session_id: removed.id,
      p_expected_updated_at: removed.updated_at,
    });
    await call('get_my_week_contract', { p_week_start: week });
    expect((await rows()).some((row) => row.planned_moment === 'morning')).toBe(false);
  });

  it('note une séance, refuse une version périmée et n’enregistre pas deux fois', async () => {
    const world = seedWorld('axel');
    const { call } = open(world);
    const row = world.sessions.find(
      (item) => item.planned_date === today() && !item.result_status,
    )!;
    const args = {
      p_session_id: row.id,
      p_expected_updated_at: row.updated_at,
      p_result_status: 'completed_as_planned',
      p_client_request_id: crypto.randomUUID(),
    };
    await call('record_session_result_idempotent', args);
    await call('record_session_result_idempotent', args);
    await expect(
      call('record_session_result_idempotent', {
        ...args,
        p_client_request_id: crypto.randomUUID(),
      }),
    ).rejects.toThrow('conflict_or_not_found');
    expect(row.result_status).toBe('completed_as_planned');
  });

  it('active le Plan B et le compte dans le Bilan', async () => {
    const world = seedWorld('axel');
    const { call, seen } = open(world);
    const plans = async () =>
      ((await call('get_my_session_flow_summary', { p_days: 28 })) as { plan_b: number }).plan_b;
    const before = await plans();
    const row = world.sessions.find((item) => item.planned_date === today())!;
    await call('activate_session_plan_b', {
      p_session_id: row.id,
      p_day_conditions: ['weather'],
      p_mark_completed: true,
      p_counterfactual_answer: 'cancelled',
    });
    expect(await plans()).toBe(before + 1);
    expect(seen).toContain('activate_session_plan_b');
  });

  it('mène un nouveau compte jusqu’à l’accueil, étude comprise', async () => {
    const world = seedWorld('new_user');
    const { client, call } = open(world);
    expect((await client.auth.getSession()).data.session).toBeNull();
    const signUp = await client.auth.signUp({ email: 'moi@example.org', password: 'x' });
    expect(signUp.data.session).toBeNull();
    await client.auth.signInWithPassword({ email: 'moi@example.org', password: 'x' });
    const first = (await client.auth.getSession()).data.session;
    expect((await client.auth.getSession()).data.session).toBe(first);

    await call('join_study', { p_adult_and_informed: true, p_data_consent: true });
    expect(requireStudyOverview(await call('get_my_study_overview')).due?.milestone).toBe('J0');
    await call('submit_my_questionnaire', { p_milestone: 'J0', p_answers: {} });
    await call('complete_onboarding', {
      p_display_name: 'Camille',
      p_social_handle: '',
      p_current_situation: 'starting',
      p_realistic_min_sessions_per_week: 1,
      p_normal_sessions_per_week: 2,
      p_activity_type_ids: [world.activities[0]!.id],
      p_timezone: 'Europe/Paris',
    });
    requireOwnProfile(world.profile, world.user_id);
    requireHomeSummary(await call('get_home_summary'));
    expect(requireStudyOverview(await call('get_my_study_overview')).due).toBeNull();
  });

  it('ouvre à la demande chacun des questionnaires', async () => {
    const world = seedWorld('axel');
    const { call } = open(world);
    for (const key of ['J0', 'J14', 'J28', 'J42', 'pause'] as const) {
      openQuestionnaire(world, key);
      const { due } = requireStudyOverview(await call('get_my_study_overview'));
      expect(due).not.toBeNull();
      await call('submit_my_questionnaire', { p_milestone: due!.milestone, p_answers: {} });
    }
  });

  it('crée un lien d’invitation que l’application sait relire', async () => {
    const { call } = open(seedWorld('axel'));
    const [invite] = (await call('create_friend_invite')) as Array<{ token: string }>;
    expect(normalizeFriendInviteToken(invite!.token)).toBe(invite!.token);
  });

  it('refuse tout appel une fois la personne déconnectée', async () => {
    const { client, call } = open(seedWorld('axel'));
    await client.auth.signOut();
    await expect(call('get_home_summary')).rejects.toThrow('not_authenticated');
  });
});

import { describe, expect, it } from 'vitest';
import {
  buildAdherence,
  buildDemoParticipants,
  buildFollowup,
  buildFunnel,
  buildGoalTrajectories,
  buildH1,
  buildH2,
  buildSankey,
  buildWaitlist,
  buildChallenges,
  createRng,
} from './demo-data';
import { createDemoClient } from './demo-client';

const ps = buildDemoParticipants();

describe('demo data invariants', () => {
  it('is deterministic for a given seed and different for another', () => {
    expect(buildDemoParticipants()).toEqual(buildDemoParticipants());
    expect(buildDemoParticipants(1)).not.toEqual(buildDemoParticipants(2));
    const a = createRng(7),
      b = createRng(7);
    expect([a.next(), a.next()]).toEqual([b.next(), b.next()]);
  });

  it('never exposes a name, only pseudonymous codes', () => {
    const json = JSON.stringify({ f: buildFunnel(ps), h1: buildH1(ps), h2: buildH2(ps) });
    for (const name of ['Axel', 'Prisca', 'Marie', 'Stéphane']) expect(json).not.toContain(name);
    expect(ps.map((p) => p.code)).toEqual(ps.map((_, i) => `P${String(i + 1).padStart(2, '0')}`));
  });

  it('has a funnel that never grows from one step to the next', () => {
    const f = buildFunnel(ps);
    const counts = f.steps.map((s) => s.count);
    const order = ['j0', 's1', 's2', 's3', 's4'];
    for (let i = 1; i < order.length; i += 1)
      expect(counts[i]!).toBeLessThanOrEqual(counts[i - 1]!);
    expect(f.steps[0]!.count).toBeLessThanOrEqual(f.enrolled);
    expect(f.withdrawn).toBeLessThanOrEqual(f.enrolled);
    const byKey = Object.fromEntries(f.steps.map((s) => [s.key, s.count]));
    expect(byKey.j28!).toBeLessThanOrEqual(byKey.j14!);
    expect(byKey.j42!).toBeLessThanOrEqual(byKey.j28!);
  });

  it('classifies everyone exactly once and applies the verdict rule', () => {
    const h1 = buildH1(ps);
    const total = Object.values(h1.counts).reduce((a, b) => a + b, 0);
    expect(total + h1.withdrawn).toBe(ps.length);
    expect(h1.evaluable).toBe(h1.counts.favorable + h1.counts.unfavorable + h1.counts.mixed);
    if (h1.evaluable < 5) expect(h1.verdict).toBe('insufficient');
    else if (h1.counts.favorable * 2 > h1.evaluable) expect(h1.verdict).toBe('supported');
    else
      expect(h1.verdict).toBe(
        h1.counts.unfavorable >= Math.max(1, h1.counts.favorable) ? 'not_supported' : 'undecided',
      );
    expect(h1.participants.every((p) => p.category !== 'pending' || p.c2a === null)).toBe(true);
  });

  it('counts H2 usage everywhere and exposure only where the app can know it', () => {
    for (const m of buildH2(ps).mechanisms) {
      expect(m.trace_available).toBe(true);
      expect(m.effective).not.toBeNull();
      if (m.key === 'outings' || m.key === 'community') expect(m.exposed).toBeNull();
      else expect(m.effective!).toBeLessThanOrEqual(m.exposed!);
    }
  });

  it('gives one final answer per mechanism and never answers outside the known scale', () => {
    const h2 = buildH2(ps);
    for (const m of h2.mechanisms) {
      expect(Object.keys(m.motivation).sort()).toEqual([
        'favorable',
        'neutral',
        'unfavorable',
        'unused',
      ]);
      expect(Object.values(m.motivation).reduce((a, b) => a + b, 0)).toBe(h2.final_questionnaires);
    }
  });

  it('keeps the follow-up aligned with the funnel and shows every situation', () => {
    const f = buildFollowup(ps);
    expect(f.participants.length).toBe(buildFunnel(ps).enrolled);
    const states = new Set(f.participants.flatMap((p) => p.milestones.map((m) => m.state)));
    expect(states).toEqual(new Set(['received', 'open', 'missed', 'upcoming']));
  });

  it('keeps Sankey flows consistent with the session total', () => {
    const s = buildSankey(ps);
    expect(s.source_to_context.reduce((n, r) => n + r.count, 0)).toBe(s.sessions);
    expect(s.context_to_outcome.reduce((n, r) => n + r.count, 0)).toBe(s.sessions);
  });

  it('keeps goals, adherence and waitlist coherent', () => {
    const g = buildGoalTrajectories(ps);
    expect(g.goals).toBe(g.series.length);
    expect(
      g.series.every(
        (s) => s.points[0]!.day === 0 && s.points.every((p) => p.value >= 0 && p.value <= 10),
      ),
    ).toBe(true);
    for (const w of buildAdherence(ps).weeks) {
      expect(w.a_initial!).toBeGreaterThanOrEqual(0);
      expect(w.done).toBeLessThanOrEqual(w.initial_contract + w.participants);
    }
    const wl = buildWaitlist();
    expect(wl.total).toBe(wl.entries.length);
    expect(wl.entries.every((e) => e.email.endsWith('@example.org'))).toBe(true);
    expect(buildChallenges()[0]!.collective_pct).toBe(0);
  });

  it('answers the admin RPCs and refuses unknown ones', async () => {
    const client = createDemoClient();
    expect((await client.rpc('get_my_admin_roles')).data).toEqual(['researcher_admin']);
    expect((await client.rpc('admin_study_funnel')).error).toBeNull();
    expect((await client.rpc('admin_unknown')).error?.message).toBe('demo_unavailable');
    await client.rpc('admin_set_account_signup_open', { p_open: false });
    expect((await client.rpc('admin_notify_waitlist_open')).error?.message).toBe('signup_closed');
  });
});

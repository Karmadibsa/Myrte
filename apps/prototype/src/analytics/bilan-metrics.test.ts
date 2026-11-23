import { describe, expect, it } from 'vitest';
import { createInitialSessions } from '../data/cercle-axel-seed';
import {
  buildAnonymizedResearchExport,
  classifyH1Participant,
  computeSankeyFlows,
  computeSocialContextRetention,
  computeWeeklySeries,
  evaluateH1CohortVerdict,
  type AdminParticipantRow,
} from './bilan-metrics';

function makeParticipant(overrides: Partial<AdminParticipantRow>): AdminParticipantRow {
  return {
    studyId: 'P01',
    stageReached: 'J28',
    aInitialPct: 80,
    aActifPct: 88,
    dAdaptPct: 30,
    mAdaptMinutes: 95,
    obstaclesCount: 4,
    adjustmentsTracedCount: 3,
    c1Score: 2,
    c2aScore: 5,
    d1Score: 8,
    d2Positive: true,
    d3Adjusted: true,
    hasJ14: true,
    hasJ28: true,
    voletETriggered: false,
    customTags: [],
    ...overrides,
  };
}

describe('bilan-metrics (Sankey & Research H1/H2)', () => {
  it('conserves totals across Sankey columns and applies counterfactual wording rule strictly', () => {
    const axelSessions = createInitialSessions().filter((s) => s.personaId === 'axel');
    const sankey = computeSankeyFlows(axelSessions);

    const outcomeSum =
      sankey.outcomes.maintained.count +
      sankey.outcomes.plan_b_rescheduled.count +
      sankey.outcomes.adapted.count +
      sankey.outcomes.rest.count +
      sankey.outcomes.cancelled.count;

    expect(outcomeSum).toBe(sankey.initialPlannedCount + sankey.bonusCount);
    expect(sankey.normalSlotCount + sankey.obstacleSlotCount).toBe(outcomeSum);
    expect(sankey.counterfactualCount).toBeGreaterThan(0);
    expect(sankey.summarySentence).toContain('maintenus grâce à l’adaptation');

    const withoutCounterfactual = axelSessions.map((s) => ({ ...s, counterfactualChecked: false }));
    const nonCf = computeSankeyFlows(withoutCounterfactual);
    expect(nonCf.counterfactualCount).toBe(0);
    expect(nonCf.summarySentence).toContain('réalisés lors de séances adaptées');
    expect(nonCf.summarySentence).not.toContain('maintenus grâce à l’adaptation');
  });

  it('computes S1..S4 weekly series and solo/duo/group retention', () => {
    const axelSessions = createInitialSessions().filter((s) => s.personaId === 'axel');
    const series = computeWeeklySeries(axelSessions, 4);
    expect(series.map((s) => s.weekLabel)).toEqual(['S1', 'S2', 'S3', 'S4']);

    const retention = computeSocialContextRetention(axelSessions);
    expect(retention.map((r) => r.context)).toEqual(['group', 'duo', 'solo']);
    const groupRow = retention.find((r) => r.context === 'group')!;
    expect(groupRow.retentionPct).toBe(100);
  });

  it('classifies participants into the 4 mutually exclusive H1 categories and evaluates cohort verdict', () => {
    const favorable = makeParticipant({ studyId: 'P01' });
    const defavorable = makeParticipant({
      studyId: 'P02',
      obstaclesCount: 3,
      adjustmentsTracedCount: 0,
      c2aScore: 2,
      d1Score: 4,
      d2Positive: false,
      d3Adjusted: false,
    });
    const mixte = makeParticipant({
      studyId: 'P03',
      hasJ28: false,
      stageReached: 'J14',
      c1Score: 2,
      d1Score: null,
    });
    const nonEvalDrop = makeParticipant({
      studyId: 'P04',
      hasJ14: false,
      hasJ28: false,
      stageReached: 'J0',
    });
    const nonEvalNoObstacle = makeParticipant({
      studyId: 'P05',
      obstaclesCount: 0,
      adjustmentsTracedCount: 0,
      d2Positive: false,
    });

    expect(classifyH1Participant(favorable)).toBe('favorable');
    expect(classifyH1Participant(defavorable)).toBe('defavorable');
    expect(classifyH1Participant(mixte)).toBe('mixte');
    expect(classifyH1Participant(nonEvalDrop)).toBe('non_evaluable');
    expect(classifyH1Participant(nonEvalNoObstacle)).toBe('non_evaluable');

    const verdict = evaluateH1CohortVerdict([
      favorable,
      makeParticipant({ studyId: 'P06' }),
      makeParticipant({ studyId: 'P07' }),
      makeParticipant({ studyId: 'P08' }),
      defavorable,
      mixte,
      nonEvalDrop,
    ]);
    expect(verdict.evaluableCount).toBe(6);
    expect(verdict.meetsPilotThreshold).toBe(true);
    expect(verdict.majorityFavorable).toBe(true);
  });

  it('produces a zero-PII pseudonymized research export excluding creator account', () => {
    const raw = buildAnonymizedResearchExport(
      [makeParticipant({ studyId: 'P01' })],
      [],
      ['Sortie récup matin'],
    );
    expect(raw).toContain('"creatorAccountExcluded": true');
    expect(raw).toContain('"studyId": "P01"');
    expect(raw).not.toContain('Axel');
    expect(raw).not.toContain('Prisca');
    expect(raw).not.toContain('@gmail');
  });
});

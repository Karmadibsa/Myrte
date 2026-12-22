import type { AdminAnswerEvolution } from '@myrte/database';

export const MILESTONES = ['J0', 'J14', 'J28', 'J42'] as const;
type Milestone = (typeof MILESTONES)[number];
type Answers = AdminAnswerEvolution['answers'];

export const MILESTONE_LABEL: Record<Milestone, string> = {
  J0: 'J0',
  J14: 'J14',
  J28: 'J28',
  J42: 'J42 et après',
};

type Item = { id: string; label: string; max: number; lowerIsBetter?: true };
export const EVOLUTION_GROUPS: ReadonlyArray<{ title: string; items: ReadonlyArray<Item> }> = [
  {
    title: 'Habitudes',
    items: [
      { id: 'a1', label: 'Planifier ses séances (A1)', max: 5 },
      { id: 'a2', label: 'Prévoir une solution de secours (A2)', max: 5 },
      { id: 'a3', label: 'Décaler plutôt qu’abandonner (A3)', max: 5 },
      { id: 'a4', label: 'Culpabiliser après une séance ratée (A4)', max: 5, lowerIsBetter: true },
      { id: 'a5', label: 'Bouger par envie (A5)', max: 5 },
      { id: 'a6', label: 'Se sentir capable de tenir (A6)', max: 5 },
      { id: 'a7', label: 'Se sentir soutenu (A7)', max: 5 },
    ],
  },
  {
    title: 'Objectifs',
    items: [
      { id: 'b1', label: 'Tenir son rythme (B1)', max: 10 },
      { id: 'b_goals', label: 'Avancer vers ses objectifs', max: 10 },
    ],
  },
  {
    title: 'Application',
    items: [
      { id: 'c1', label: 'Effort de saisie (C1)', max: 5, lowerIsBetter: true },
      { id: 'c2a', label: 'Utilité des adaptations (C2a)', max: 5 },
      { id: 'c2b', label: 'Utilité des fiches (C2b)', max: 5 },
      { id: 'c3', label: 'Motivation par le social (C3)', max: 5 },
      { id: 'c4', label: 'Pression ressentie (C4)', max: 5, lowerIsBetter: true },
      { id: 'd1', label: 'Aide apportée par Myrte (D1)', max: 10 },
    ],
  },
];

export function parseEvolution(value: unknown): AdminAnswerEvolution {
  const v = value as AdminAnswerEvolution | null;
  if (!v || !Array.isArray(v.answers)) throw new Error('admin_evolution_payload_invalid');
  return v;
}

export type EvolutionRow = {
  item: Item;
  means: Record<Milestone, { mean: number; n: number } | null>;
  /** Mêmes personnes au premier point et à J28 : la seule comparaison honnête. */
  change: { from: Milestone; better: number; same: number; worse: number } | null;
};

export function evolutionRow(answers: Answers, item: Item): EvolutionRow {
  const byMilestone = new Map(
    MILESTONES.map((m) => [
      m,
      new Map(
        answers
          .filter((a) => a.item === item.id && a.milestone === m)
          .map((a) => [a.participant_code, a.value]),
      ),
    ]),
  );
  const means = Object.fromEntries(
    MILESTONES.map((m) => {
      const values = [...byMilestone.get(m)!.values()];
      const sum = values.reduce((total, v) => total + v, 0);
      return [m, values.length > 0 ? { mean: sum / values.length, n: values.length } : null];
    }),
  ) as EvolutionRow['means'];

  const from = (['J0', 'J14'] as const).find((m) => byMilestone.get(m)!.size > 0);
  const last = byMilestone.get('J28')!;
  const change = { from: from ?? 'J0', better: 0, same: 0, worse: 0 };
  if (from) {
    for (const [code, start] of byMilestone.get(from)!) {
      const end = last.get(code);
      if (end === undefined) continue;
      const delta = item.lowerIsBetter ? start - end : end - start;
      change[delta > 0 ? 'better' : delta < 0 ? 'worse' : 'same'] += 1;
    }
  }
  return { item, means, change: change.better + change.same + change.worse > 0 ? change : null };
}

/** Les notes d'une seule personne, sans les questions auxquelles elle n'a jamais répondu. */
export function personRows(answers: Answers, participantCode: string) {
  const own = answers.filter((a) => a.participant_code === participantCode);
  return EVOLUTION_GROUPS.flatMap((g) => g.items).flatMap((item) => {
    const notes = MILESTONES.map(
      (m) => own.find((a) => a.item === item.id && a.milestone === m)?.value ?? null,
    );
    return notes.some((n) => n !== null) ? [{ item, notes }] : [];
  });
}

export const formatNote = (value: number) =>
  value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

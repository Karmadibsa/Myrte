import { useCallback, useMemo, useState } from 'react';
import { getAdminAnswerEvolution, type AdminAnswerEvolution } from '@myrte/database';
import { useAdminRead } from '../auth/useAdminRead';
import { supabase } from '../lib/supabase';
import { StackedBar } from '../ui/Bars';
import { Page, ReadState, TableWrap } from '../ui/Page';
import {
  EVOLUTION_GROUPS,
  MILESTONES,
  MILESTONE_LABEL,
  evolutionRow,
  formatNote,
  parseEvolution,
  type EvolutionRow,
} from './admin-evolution-view';

const CHANGES = [
  { key: 'better', label: 'Mieux', tone: 'done' },
  { key: 'same', label: 'Pareil', tone: 'rest' },
  { key: 'worse', label: 'Moins bien', tone: 'cancelled' },
] as const;

function Change({ change }: { change: EvolutionRow['change'] }) {
  if (!change) return <span className="fine">Pas encore comparable</span>;
  return (
    <span className="effect">
      <StackedBar
        size="sm"
        label={`De ${change.from} à J28`}
        segments={CHANGES.map((c) => ({ ...c, value: change[c.key] }))}
      />
      <span className="fine" aria-hidden="true">
        {CHANGES.filter((c) => change[c.key] > 0)
          .map((c) => `${change[c.key]} ${c.label.toLowerCase()}`)
          .join(', ')}
        {change.from === 'J0' ? '' : `, depuis ${change.from}`}
      </span>
    </span>
  );
}

export function EvolutionPage() {
  const load = useCallback(async (): Promise<AdminAnswerEvolution> => {
    const result = await getAdminAnswerEvolution(supabase);
    if (result.error) throw result.error;
    return parseEvolution(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'evolution');
  const [title, setTitle] = useState(EVOLUTION_GROUPS[0]!.title);
  const rows = useMemo(() => {
    const group = EVOLUTION_GROUPS.find((g) => g.title === title);
    return data && group ? group.items.map((item) => evolutionRow(data.answers, item)) : [];
  }, [data, title]);

  return (
    <Page
      id="evolution-title"
      title="Réponses dans le temps"
      lead="Les réponses aux questionnaires changent-elles entre l’arrivée et le bilan ?"
    >
      <section aria-labelledby="evolution-table-title">
        <div className="section-head">
          <h2 id="evolution-table-title">Moyennes et évolution</h2>
          <ul className="legend">
            {CHANGES.map((c) => (
              <li key={c.key}>
                <span className={`dot tone-${c.tone}`} aria-hidden="true" /> {c.label}
              </li>
            ))}
          </ul>
        </div>
        <ReadState
          phase={phase}
          error={error}
          onRetry={retry}
          loading="Chargement des réponses…"
          failed="Impossible de charger les réponses."
          lines={6}
        />
        {phase === 'ready' && data?.answers.length === 0 ? (
          <p>Aucun questionnaire reçu pour l’instant.</p>
        ) : null}
        {phase === 'ready' && data && data.answers.length > 0 ? (
          <>
            <div className="admin-filter-row" role="group" aria-label="Thème des questions">
              {EVOLUTION_GROUPS.map((g) => (
                <button
                  key={g.title}
                  type="button"
                  className={g.title === title ? 'btn admin-pill active' : 'btn line admin-pill'}
                  aria-pressed={g.title === title}
                  onClick={() => setTitle(g.title)}
                >
                  {g.title}
                </button>
              ))}
            </div>
            <TableWrap label={`Évolution des réponses : ${title}`}>
              <table className="stack-phone">
                <thead>
                  <tr>
                    <th scope="col">Question</th>
                    {MILESTONES.map((m) => (
                      <th key={m} scope="col" className="num">
                        {MILESTONE_LABEL[m]}
                      </th>
                    ))}
                    <th scope="col">Du premier point à J28</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ item, means, change }) => (
                    <tr key={item.id}>
                      <th scope="row">
                        <span>
                          {item.label}
                          <span className="fine">
                            {' '}
                            sur {item.max}
                            {item.lowerIsBetter ? ', plus bas est mieux' : ''}
                          </span>
                        </span>
                      </th>
                      {MILESTONES.map((m) => {
                        const cell = means[m];
                        return (
                          <td key={m} className="num" data-label={MILESTONE_LABEL[m]}>
                            {cell ? (
                              <span>
                                {formatNote(cell.mean)} <span className="fine">(n = {cell.n})</span>
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                        );
                      })}
                      <td data-label="Du premier point à J28">
                        <Change change={change} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <p className="fine">
              Les moyennes ne portent pas toujours sur les mêmes personnes. La barre, elle, compare
              chaque personne à elle-même. À si petit effectif, l’ensemble décrit, il ne prouve pas.
            </p>
          </>
        ) : null}
      </section>
    </Page>
  );
}

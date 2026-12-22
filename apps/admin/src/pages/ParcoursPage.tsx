import { useCallback, useMemo, useState } from 'react';
import {
  getAdminGoalTrajectories,
  getAdminGroupSankey,
  type AdminGoalTrajectories,
  type AdminGroupSankey,
} from '@myrte/database';
import { AdaptationSection } from './AdaptationSection';
import { CustomLabels } from './CustomLabels';
import { Page, ReadState } from '../ui/Page';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';
import {
  CONTEXT_LABEL,
  OUTCOME_LABEL,
  SOURCE_LABEL,
  CURVE_LAST_DAY,
  buildFlowLayout,
  linkPath,
  meanCurve,
  sharePct,
  type FlowLayout,
} from './admin-flow-view';

type Data = { sankey: AdminGroupSankey; goals: AdminGoalTrajectories };

function parse(sankey: unknown, goals: unknown): Data {
  const s = sankey as AdminGroupSankey | null;
  const g = goals as AdminGoalTrajectories | null;
  if (!s || !Array.isArray(s.source_to_context) || !g || !Array.isArray(g.series)) {
    throw new Error('admin_flow_payload_invalid');
  }
  return { sankey: s, goals: g };
}

/** Place réservée à droite du schéma : les libellés des issues ne passent plus sur les flux. */
const LABEL_ROOM = 170;

function Sankey({ layout, sankey }: { layout: FlowLayout; sankey: AdminGroupSankey }) {
  const [selected, setSelected] = useState<string | null>(null);
  const node = layout.nodes.find((n) => n.id === selected) ?? null;
  return (
    <>
      <svg
        viewBox={`-4 -4 ${layout.width + LABEL_ROOM + 8} ${layout.height + 8}`}
        className="flow-svg flow-wide"
        role="group"
        aria-label="Du prévu au réel, en trois colonnes : séances, contexte du jour, issue"
      >
        {layout.links.map((l) => {
          // Un nœud choisi garde ses flux directs ; les autres s'estompent.
          const dim = selected !== null && l.source !== selected && l.target !== selected;
          return (
            <path
              key={l.id}
              d={linkPath(l)}
              fill="none"
              stroke={l.tone}
              strokeWidth={Math.max(1, l.width)}
              opacity={dim ? 0.12 : 0.45}
            />
          );
        })}
        {layout.nodes.map((n) => (
          <g key={n.id}>
            <rect
              x={n.x}
              y={n.y}
              width={14}
              height={Math.max(2, n.height)}
              fill={n.tone}
              className="flow-node"
              tabIndex={0}
              role="button"
              aria-pressed={selected === n.id}
              aria-label={`${n.label} : ${n.value} séances (${sharePct(n.value, layout.total)} %)`}
              onClick={() => setSelected(selected === n.id ? null : n.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelected(selected === n.id ? null : n.id);
                }
              }}
            />
            <text
              x={n.x + 20}
              y={n.y + n.height / 2}
              dominantBaseline="middle"
              className="flow-label"
            >
              {n.label} · {n.value}
            </text>
          </g>
        ))}
      </svg>
      <ul className="flow-compact" aria-label="Issues des séances">
        {layout.nodes
          .filter((n) => n.column === 2)
          .map((n) => (
            <li key={n.id}>
              <span>
                {n.label} : {n.value} ({sharePct(n.value, layout.total)} %)
              </span>
              <span className="flow-bar" aria-hidden="true">
                <span
                  style={{ width: `${sharePct(n.value, layout.total)}%`, background: n.tone }}
                />
              </span>
            </li>
          ))}
      </ul>
      {node ? (
        <p role="status" className="flow-detail">
          <strong>{node.label}</strong> : {node.value} séances sur {layout.total} (
          {sharePct(node.value, layout.total)} %).{' '}
          <button type="button" className="btn line" onClick={() => setSelected(null)}>
            Tout afficher
          </button>
        </p>
      ) : (
        <p className="flow-detail flow-hint">Touchez une barre du schéma pour isoler ses flux.</p>
      )}
      <details>
        <summary>Voir les chiffres (tableau)</summary>
        <table>
          <thead>
            <tr>
              <th>Étape</th>
              <th>De</th>
              <th>Vers</th>
              <th>Séances</th>
            </tr>
          </thead>
          <tbody>
            {sankey.source_to_context.map((f) => (
              <tr key={`a${f.source}${f.context}`}>
                <td>Prévu vers contexte</td>
                <td>{SOURCE_LABEL[f.source] ?? f.source}</td>
                <td>{CONTEXT_LABEL[f.context] ?? f.context}</td>
                <td>{f.count}</td>
              </tr>
            ))}
            {sankey.context_to_outcome.map((f) => (
              <tr key={`b${f.context}${f.outcome}`}>
                <td>Contexte vers issue</td>
                <td>{CONTEXT_LABEL[f.context] ?? f.context}</td>
                <td>{OUTCOME_LABEL[f.outcome] ?? f.outcome}</td>
                <td>{f.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

function Curves({ goals }: { goals: AdminGoalTrajectories }) {
  const mean = meanCurve(goals, 'wellbeing');
  const counts = new Map(mean.map((m) => [m.day, m.n]));
  const lines = goals.series.filter((s) => s.category === 'wellbeing');
  const W = 560,
    H = 220,
    pad = 36;
  const x = (day: number) => pad + (day / CURVE_LAST_DAY) * (W - pad * 2);
  const y = (v: number) => H - pad - (v / 10) * (H - pad * 2);
  const path = (pts: Array<{ day: number; value: number }>) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.day)},${y(p.value)}`).join(' ');
  return (
    <>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="flow-svg is-curve"
        role="img"
        aria-label="Évolution du repère sur 10 de J0 à J28, moyenne et courbes individuelles pseudonymisées"
      >
        {[0, 5, 10].map((v) => (
          <g key={v}>
            <line x1={pad} x2={W - pad} y1={y(v)} y2={y(v)} stroke="var(--line)" />
            <text
              x={pad - 6}
              y={y(v)}
              textAnchor="end"
              dominantBaseline="middle"
              className="flow-label"
            >
              {v}
            </text>
          </g>
        ))}
        {[0, 14, 28].map((d) => (
          <text key={d} x={x(d)} y={H - 10} textAnchor="middle" className="flow-label">
            J{d}
            {counts.has(d) ? ` (n = ${counts.get(d)})` : ''}
          </text>
        ))}
        {lines.map((s) => (
          <path
            key={s.participant_code}
            d={path(s.points)}
            fill="none"
            stroke="var(--st-rest-fill)"
            strokeWidth={1}
            opacity={0.5}
          />
        ))}
        {mean.length > 1 ? (
          <path
            d={path(mean.map((m) => ({ day: m.day, value: m.mean })))}
            fill="none"
            stroke="var(--st-planb)"
            strokeWidth={3}
          />
        ) : null}
        {mean.map((m) => (
          <g key={m.day}>
            <circle cx={x(m.day)} cy={y(m.mean)} r={4} fill="var(--st-planb)" />
            <text
              // Le premier point touche l'axe : son étiquette part vers la droite.
              x={x(m.day) + (m.day === 0 ? 8 : 0)}
              y={y(m.mean) - 12}
              textAnchor={m.day === 0 ? 'start' : 'middle'}
              className="flow-label is-strong"
            >
              {m.mean.toLocaleString('fr-FR')}
            </text>
          </g>
        ))}
      </svg>
      <p className="fine">
        Trait épais : la moyenne. Traits fins : chaque personne. Le nombre de réponses change d’une
        échéance à l’autre, la moyenne ne porte donc pas toujours sur les mêmes personnes.
      </p>
      <details>
        <summary>Voir les chiffres (tableau)</summary>
        <table>
          <thead>
            <tr>
              <th>Échéance</th>
              <th>Moyenne sur 10</th>
              <th>Effectif n</th>
            </tr>
          </thead>
          <tbody>
            {mean.map((m) => (
              <tr key={m.day}>
                <td>J{m.day}</td>
                <td>{m.mean}</td>
                <td>{m.n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

export function ParcoursPage() {
  const load = useCallback(async (): Promise<Data> => {
    const [sankey, goals] = await Promise.all([
      getAdminGroupSankey(supabase),
      getAdminGoalTrajectories(supabase),
    ]);
    if (sankey.error) throw sankey.error;
    if (goals.error) throw goals.error;
    return parse(sankey.data, goals.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'parcours');
  const layout = useMemo(() => (data ? buildFlowLayout(data.sankey) : null), [data]);

  return (
    <Page
      id="parcours-title"
      title="Du prévu au réel"
      lead="Qu’est-ce qui fait perdre ou sauver des séances ? Données groupées, jamais le poids."
    >
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement du parcours…"
        failed="Impossible de charger le parcours."
        lines={3}
      />
      {phase === 'ready' && data && layout ? (
        <>
          <section aria-labelledby="flow-title">
            <h2 id="flow-title">Le chemin des {data.sankey.sessions} séances</h2>
            {layout.nodes.length === 0 ? (
              <p>Aucune séance sur la période pour l’instant.</p>
            ) : (
              <Sankey layout={layout} sankey={data.sankey} />
            )}
          </section>
          <section aria-labelledby="curve-title">
            <h2 id="curve-title">Repère personnel sur 10, de J0 à J28</h2>
            {data.goals.series.length === 0 ? (
              <p>Aucune trajectoire pour l’instant.</p>
            ) : (
              <Curves goals={data.goals} />
            )}
          </section>
        </>
      ) : null}
      <AdaptationSection />
      <CustomLabels />
    </Page>
  );
}

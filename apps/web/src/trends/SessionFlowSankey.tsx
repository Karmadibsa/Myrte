import { LoadingState, SegmentedControl } from '@myrte/ui';
import { useEffect, useState } from 'react';
import { getMySessionFlowSummary, type SessionFlowSummary } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { buildSessionFlowSankey, NODE_WIDTH } from './flow-sankey';

const WINDOWS = [14, 28, 90] as const;
/** En dessous, le diagramme complet n'apporte rien : on montre des chiffres simples. */
const SPARSE_THRESHOLD = 3;

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

const NARROW = '(max-width: 640px)';
function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(() => window.matchMedia?.(NARROW).matches ?? false);
  useEffect(() => {
    const query = window.matchMedia(NARROW);
    const update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return narrow;
}

export type SankeyFilter = { selectedId: string | null; days: number };

export function SessionFlowSankey({ onFilter }: { onFilter?: (filter: SankeyFilter) => void }) {
  const { user } = useAuth();
  const [days, setDays] = useState<number>(28);
  const [summary, setSummary] = useState<SessionFlowSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const result = await getMySessionFlowSummary(supabase, days);
        if (cancelled) return;
        if (result.error) throw result.error;
        setSummary(result.data as SessionFlowSummary);
      } catch (cause) {
        if (cancelled) return;
        setError(publicErrorMessage(cause, 'trends'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [days, user?.id]);

  useEffect(() => {
    onFilter?.({ selectedId, days });
  }, [onFilter, selectedId, days]);

  const narrow = useNarrow();
  const layout = summary ? buildSessionFlowSankey(summary, narrow) : null;
  const selectedNode = layout?.nodes.find((node) => node.id === selectedId) ?? null;
  const sparse = !!layout && layout.hasData && layout.totalSessions < SPARSE_THRESHOLD;
  const steps = layout ? layout.nodes.filter((node) => node.column === 1) : [];
  // Ce qui est encore à venir ne compte pas contre la personne.
  const settled = summary ? summary.completed_total + summary.cancelled : 0;

  return (
    <section className="sk-card" aria-labelledby="sankey-flow-title">
      <div className="sk-head">
        <div>
          <h2 id="sankey-flow-title">Du prévu au réel</h2>
        </div>
        <SegmentedControl
          label="Fenêtre d’analyse"
          size="s"
          options={WINDOWS.map((option) => ({ id: String(option), label: `${option} j` }))}
          value={String(days)}
          onChange={(id) => setDays(Number(id))}
        />
      </div>

      {loading ? <LoadingState label="Chargement de votre flux d’adaptation…" /> : null}
      {error ? <p role="alert">{error}</p> : null}

      {!loading && !error && summary && summary.saved_counterfactual > 0 ? (
        <p className="sk-saved-badge" role="status">
          {summary.saved_counterfactual} séance{summary.saved_counterfactual > 1 ? 's' : ''} que
          vous pensiez annuler sans le Plan B sur {days} jours.
        </p>
      ) : null}

      {!loading && !error && layout && !layout.hasData ? (
        <p className="muted">
          Aucune séance enregistrée sur les {days} derniers jours. Planifiez ou notez une séance
          pour voir apparaître le diagramme.
        </p>
      ) : null}

      {!loading && !error && summary && settled > 0 ? (
        <p className="ak-figure" data-testid="sankey-summary">
          <b className="num">{summary.completed_total}</b>
          <span>
            {plural(summary.completed_total, 'séance faite', 'séances faites').replace(/^\d+ /, '')}
            {summary.cancelled > 0
              ? `, ${plural(summary.cancelled, 'annulée', 'annulées')}`
              : ''}{' '}
            sur {days} jours
          </span>
        </p>
      ) : null}

      {sparse ? (
        <p className="muted">
          Votre bilan s’enrichira au fil de vos séances. Le diagramme complet apparaît à partir de{' '}
          {SPARSE_THRESHOLD} séances.
        </p>
      ) : null}

      {!loading && !error && layout && layout.hasData ? (
        <>
          <div className="sk-scroll" hidden={sparse}>
            <svg
              className="sk-svg"
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              // A group, not an image: its columns are buttons that filter the list.
              role="group"
              aria-label={`Flux des séances sur ${days} jours : ${summary?.completed_total ?? 0} réalisées dont ${summary?.plan_b ?? 0} via Plan B`}
            >
              {layout.links.map((link) => {
                const active = !selectedId || link.from === selectedId || link.to === selectedId;
                return (
                  <path
                    key={link.id}
                    d={link.d}
                    className={`sk-link tone-${link.tone}${active ? '' : ' is-dim'}`}
                  />
                );
              })}

              {layout.nodes.map((node) => {
                const isSelected = selectedId === node.id;
                return (
                  <g
                    key={node.id}
                    className={`sk-node tone-${node.tone}${isSelected ? ' is-selected' : ''}`}
                    tabIndex={0}
                    role="button"
                    aria-pressed={isSelected}
                    aria-label={`${node.label} : ${node.count}`}
                    onClick={() => setSelectedId((prev) => (prev === node.id ? null : node.id))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId((prev) => (prev === node.id ? null : node.id));
                      }
                    }}
                  >
                    {/* Zone de toucher : l'étape et son étiquette, pas seulement la barre. */}
                    <rect
                      className="sk-hit"
                      x={node.x}
                      y={node.y + node.height / 2 - Math.max(node.height, 28) / 2}
                      width={narrow ? 96 : 130}
                      height={Math.max(node.height, 28)}
                    />
                    <rect
                      x={node.x}
                      y={node.y}
                      width={NODE_WIDTH}
                      height={node.height}
                      rx={Math.min(4, node.height / 2)}
                    />
                    <text
                      x={node.x + NODE_WIDTH + 6}
                      y={node.y + node.height / 2 + 4}
                      className="sk-label"
                    >
                      {node.label} <tspan className="sk-count">{node.count}</tspan>
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <ul className="sk-legend raw-list" aria-label="Voir les séances d’une étape">
            {steps.map((node) => (
              <li key={node.id}>
                <button
                  type="button"
                  className={`sk-legend-item tone-${node.tone}`}
                  aria-pressed={selectedId === node.id}
                  onClick={() => setSelectedId((prev) => (prev === node.id ? null : node.id))}
                >
                  <i aria-hidden="true" />
                  {node.label}
                  <b>{node.count}</b>
                </button>
              </li>
            ))}
          </ul>

          <p className="sk-caption" hidden={sparse} aria-live="polite">
            {selectedNode
              ? `${selectedNode.label} : ${plural(selectedNode.count, 'séance', 'séances')}, listées ci-dessous.`
              : 'Touchez une étape pour voir ses séances.'}
          </p>
        </>
      ) : null}
    </section>
  );
}

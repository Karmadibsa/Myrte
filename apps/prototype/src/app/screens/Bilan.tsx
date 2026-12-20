/* Bilan (CDC §7.1 et §13) : 4 repères, semaines S1→S4, séances sauvées,
   Sankey expliqué et cliquable (filtre la liste), évolution des objectifs, contexte social. */
import { useLayoutEffect, useMemo, useRef, useState, type JSX } from 'react';
import { BerryIcon, ChevronDownIcon, Segmented, StatusMark, XIcon } from '@myrte/ui';
import {
  computeSankeyFlows,
  computeSocialContextRetention,
  computeWeeklySeries,
} from '../../analytics/bilan-metrics';
import { computeWeeklyKpis } from '../../state/prototype-store';
import type { SessionRecord } from '../../data/cercle-axel-seed';
import { MARK_LABEL, fmtMinutes, markOf, sessionsOf, useMyrte } from '../model';
import { MetricItems, MetricsButton, useMetricPrefs } from './MetricsPicker';
import { ShareButton } from '../../share/ShareSheet';
import { monthCard, weekCard } from '../../share/share-card';
import { SK_LABEL, buildSankey, sankeyStory, type SkLayout, type SkNodeId } from '../sankey-model';

type Pane = 'weeks' | 'saved' | 'flow' | 'evo';

export function BilanScreen(): JSX.Element {
  const { store, persona } = useMyrte();
  const all = sessionsOf(store, persona);
  const [pane, setPane] = useState<Pane>('weeks');
  const [filter, setFilter] = useState<SkNodeId | null>(null);
  const kpiMonth = computeWeeklyKpis(all, 'normal');
  const flows = useMemo(() => computeSankeyFlows(all), [all]);
  const slots = store.routineSlots.filter((s) => s.personaId === persona).length || 4;
  const weeks = computeWeeklySeries(all, slots);
  const ctx = computeSocialContextRetention(all);
  const lastWeek = Math.max(
    1,
    ...all.filter((s) => s.status !== 'planned').map((s) => s.weekIndex),
  );
  const goals = store.goals.filter((g) => g.personaId === persona);
  const prefs = useMetricPrefs(goals);
  const [shownCurve, setShownCurve] = useState(0);
  const curve = Math.min(shownCurve, Math.max(0, goals.length - 1));
  const pc = (p: Pane): string => `pane${pane === p ? ' on' : ''}`;

  return (
    <div className="bilan">
      <header className="head rv" style={{ ['--i' as string]: 0 }}>
        <div>
          <p className="lead">4 semaines · 16 nov. → 13 déc.</p>
          <h1 className="h1">Ton mois en bref.</h1>
        </div>
        <div className="head-actions">
          <MetricsButton
            ids={prefs.ids}
            custom={prefs.custom}
            onSave={prefs.save}
            onReset={prefs.reset}
          />
          <ShareButton
            build={() => weekCard(all, lastWeek, slots)}
            label="Partager ma semaine"
            className="btn soft"
          />
          <ShareButton
            build={() => monthCard(all, slots)}
            label="Partager mon mois"
            className="btn soft"
          />
        </div>
      </header>

      <ul className="kpirow rv" style={{ ['--i' as string]: 1 }} aria-label="Repères du mois">
        <MetricItems
          ids={prefs.ids}
          sessions={all}
          goals={goals}
          regularityPct={kpiMonth.regularityActivePct ?? null}
          savedCount={flows.savedFromObstacleCount}
        />
      </ul>

      <Segmented
        className="only-m rv"
        value={pane}
        onChange={setPane}
        label="Vue du bilan"
        options={[
          { id: 'weeks', label: 'Semaines' },
          { id: 'saved', label: 'Sauvées' },
          { id: 'flow', label: 'Flux' },
          { id: 'evo', label: 'Évolution' },
        ]}
      />

      <section
        className={`total glass rv ${pc('weeks')}`}
        data-defile="ajuste"
        style={{ ['--i' as string]: 2 }}
        aria-labelledby="bw"
        data-myrte-label="Semaines S1 à S4"
      >
        <p className="kick">Séances par semaine · objectif {slots}</p>
        <h2 className="h2" id="bw">
          Semaine après semaine
        </h2>
        <div
          className="bars"
          role="img"
          aria-label={weeks
            .map((w) => `${w.weekLabel} : ${w.done + w.planB + w.adapted} séances sur ${w.target}`)
            .join(', ')}
        >
          {weeks.map((w, i) => {
            const max = Math.max(
              slots + 1,
              ...weeks.map((x) => x.done + x.planB + x.adapted + x.bonus),
            );
            const seg = (n: number): string => `${(n / max) * 100}%`;
            return (
              <div key={w.weekLabel} className="bar" style={{ ['--i' as string]: i }}>
                <span className="stackbar">
                  <i className="t-done" style={{ height: seg(w.done) }} />
                  <i className="t-planb" style={{ height: seg(w.planB) }} />
                  <i className="t-adapted" style={{ height: seg(w.adapted) }} />
                  <i className="t-bonus" style={{ height: seg(w.bonus) }} />
                  <em className="target" style={{ bottom: seg(w.target) }} aria-hidden="true" />
                </span>
                <b className="num">{w.done + w.planB + w.adapted}</b>
                <small>{w.weekLabel}</small>
              </div>
            );
          })}
        </div>
        <ul className="legend-inline">
          <li>
            <StatusMark state="done" /> Faites
          </li>
          <li>
            <StatusMark state="planb" /> Plan B
          </li>
          <li>
            <StatusMark state="adapted" /> Adaptées
          </li>
          <li>
            <span className="mark t-bonus-mark" aria-hidden="true" /> Bonus
          </li>
        </ul>
      </section>

      <section
        className={`savedc glass rv ${pc('saved')}`}
        data-defile="ajuste"
        style={{ ['--i' as string]: 3 }}
        aria-labelledby="sv"
        data-myrte-label="Séances sauvées"
      >
        <div>
          <p className="kick">Ce qu’une appli classique aurait raté</p>
          <p className="bigs">
            <span className="bb">
              <BerryIcon size={36} />
            </span>
            <b className="num">{flows.savedFromObstacleCount}</b>
          </p>
          <h2 className="h2" id="sv">
            séances sauvées
          </h2>
          <p className="how">
            Par le Plan B ou en adaptant. Sans elles, ces séances auraient été perdues. Ici, elles
            comptent comme les autres.
          </p>
        </div>
        <p className="how">
          {flows.counterfactualCount > 0
            ? `Dont ${flows.counterfactualCount} que tu aurais annulée${flows.counterfactualCount > 1 ? 's' : ''} sans adaptation : ${fmtMinutes(flows.counterfactualMinutes)} maintenues.`
            : `${fmtMinutes(flows.adaptedTotalMinutes)} réalisées lors de séances adaptées.`}
        </p>
      </section>

      <section
        className={`flow glass rv ${pc('flow')}`}
        data-defile
        style={{ ['--i' as string]: 4 }}
        aria-labelledby="fl"
        data-myrte-label="Schéma Du prévu au réel"
      >
        <h2 className="h2" id="fl">
          Du prévu au réel
        </h2>
        <p className="how">
          {sankeyStory(all)} Le schéma se lit <b>de gauche à droite</b> : plus un ruban est épais,
          plus il compte de séances. <b>Touche un ruban</b> pour voir les séances.
        </p>
        <details className="more">
          <summary>
            <ChevronDownIcon className="ic" size={18} /> Comment lire ce schéma ?
          </summary>
          <div>
            <ol className="howto">
              <li>
                <i>1</i>
                <span>
                  <b>Prévu</b> : les séances de ta semaine-type, et celles ajoutées en plus.
                </span>
              </li>
              <li>
                <i>2</i>
                <span>
                  <b>Le jour J</b> : la séance s’est passée sans souci, ou un imprévu est arrivé
                  (travail, météo, fatigue).
                </span>
              </li>
              <li>
                <i>3</i>
                <span>
                  <b>Résultat</b> : faite, sauvée par le Plan B, adaptée, repos choisi ou annulée.
                </span>
              </li>
            </ol>
          </div>
        </details>
        <SankeySvg sessions={all} active={filter} onPick={setFilter} />
        <SessionList filter={filter} onClear={() => setFilter(null)} />
      </section>

      <section
        className={`evo glass rv ${pc('evo')}`}
        data-defile
        style={{ ['--i' as string]: 5 }}
        aria-labelledby="ev"
        data-myrte-label="Évolution des objectifs"
      >
        <h2 className="h2" id="ev">
          Tes objectifs, J0 → J28
        </h2>
        <ul className="minis">
          {goals.map((g, i) => (
            <li key={g.id} className={i === curve ? 'on' : ''}>
              <MiniLine
                title={g.title}
                unit={g.unit}
                target={g.targetValue}
                points={g.historyPoints}
              />
            </li>
          ))}
        </ul>
        {goals.length > 1 ? (
          <div className="goal-nav only-m">
            <button
              type="button"
              className="btn soft"
              onClick={() => setShownCurve((curve + goals.length - 1) % goals.length)}
            >
              Précédent
            </button>
            <span className="num" aria-live="polite">
              {curve + 1} sur {goals.length}
            </span>
            <button
              type="button"
              className="btn soft"
              onClick={() => setShownCurve((curve + 1) % goals.length)}
            >
              Suivant
            </button>
          </div>
        ) : null}
        <h3 className="h3">Seul, à deux ou en groupe</h3>
        <ul className="ctx">
          {ctx.map((c) => (
            <li key={c.context}>
              <span>
                {c.context === 'group' ? 'En groupe' : c.context === 'duo' ? 'À deux' : 'En solo'}
              </span>
              <span className="track" aria-hidden="true">
                <i style={{ width: `${c.retentionPct}%` }} />
              </span>
              <b className="num">{c.total ? `${c.retentionPct} %` : '—'}</b>
              <small>
                {c.completed}/{c.total}
              </small>
            </li>
          ))}
        </ul>
        <p className="hint">
          Part des séances prévues réellement faites, selon avec qui. Une description, pas une
          compétition.
        </p>
      </section>
    </div>
  );
}

/* Le schéma se calcule à la largeur réelle de son conteneur : le texte reste à 13 px,
   du téléphone (colonnes serrées, marges réduites) au grand écran. */
export function SankeySvg({
  sessions,
  active,
  onPick,
}: {
  sessions: readonly SessionRecord[];
  active: SkNodeId | null;
  onPick: (id: SkNodeId | null) => void;
}): JSX.Element {
  const { emit } = useMyrte();
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.round(Math.min(880, e!.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const narrow = w < 560;
  const layout = useMemo(
    () =>
      buildSankey(
        sessions,
        narrow
          ? { width: Math.max(300, w), height: 330, padL: 82, padR: 104 }
          : { width: w, height: Math.round(Math.min(360, w * 0.42)) },
      ),
    [sessions, w, narrow],
  );
  return (
    <div className="sk-wrap" ref={box}>
      {layout.nodes.length ? (
        <SankeyDraw layout={layout} active={active} onPick={onPick} emit={emit} />
      ) : (
        <p className="empty">Pas encore de séance notée ce mois-ci.</p>
      )}
    </div>
  );
}

function SankeyDraw({
  layout,
  active,
  onPick,
  emit,
}: {
  layout: SkLayout;
  active: SkNodeId | null;
  onPick: (id: SkNodeId | null) => void;
  emit: (e: 'sankey.filter', d?: string) => void;
}): JSX.Element {
  const H = layout.height;
  const steps = [
    { x: layout.nodes.find((n) => n.col === 0)!.x, t: 'Prévu' },
    { x: layout.nodes.find((n) => n.col === 1)!.x, t: 'Jour J' },
    { x: layout.nodes.find((n) => n.col === 2)!.x, t: 'Résultat' },
  ];
  const pick = (id: SkNodeId): void => {
    onPick(active === id ? null : id);
    emit('sankey.filter', id);
  };
  return (
    <svg
      className="sankey"
      viewBox={`0 0 ${layout.width} ${H + 52}`}
      role="group"
      aria-label="Schéma du prévu au réel"
    >
      {layout.links.map((l, i) => {
        const on = !active || l.target === active || l.source === active;
        return (
          <path
            key={l.id}
            className={`sk-link t-${l.tone}${on ? '' : ' dim'}`}
            d={l.path}
            strokeWidth={l.width}
            style={{ ['--i' as string]: i }}
            onClick={() => pick(l.target)}
          >
            <title>{`${SK_LABEL[l.source]} → ${SK_LABEL[l.target]} : ${l.value} séance${l.value > 1 ? 's' : ''}`}</title>
          </path>
        );
      })}
      {layout.nodes.map((n) => {
        const tx = n.col === 0 ? n.x - 8 : n.col === 2 ? n.x + 18 : n.x + 5;
        const ty = n.col === 1 ? n.y0 - 8 : (n.y0 + n.y1) / 2 + 5;
        const anchor = n.col === 0 ? 'end' : n.col === 2 ? 'start' : 'middle';
        return (
          <g key={n.id}>
            <rect
              className={`sk-node t-${n.tone}`}
              x={n.x}
              y={n.y0}
              width={10}
              height={Math.max(3, n.y1 - n.y0)}
              rx={4}
            />
            <text className="sk-label" x={tx} y={ty} textAnchor={anchor}>
              {n.label} <tspan className="sk-num">{n.value}</tspan>
            </text>
            <rect
              className="sk-hit"
              x={n.col === 0 ? n.x - 80 : n.x - 6}
              y={n.y0 - 6}
              width={n.col === 1 ? 22 : 96}
              height={Math.max(44, n.y1 - n.y0 + 12)}
              role="button"
              tabIndex={0}
              aria-pressed={active === n.id}
              aria-label={`${n.label} : ${n.value} séance${n.value > 1 ? 's' : ''}. Afficher la liste`}
              onClick={() => pick(n.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  pick(n.id);
                }
              }}
            />
          </g>
        );
      })}
      {steps.map((s, i) => (
        <g key={s.t} transform={`translate(${s.x + 5} ${H + 18})`}>
          <circle className="sk-dot" cx="0" cy="0" r="9" />
          <text className="sk-n" x="0" y="4" textAnchor="middle">
            {i + 1}
          </text>
          <text className="sk-step" x="0" y="26" textAnchor="middle">
            {s.t}
          </text>
        </g>
      ))}
    </svg>
  );
}

function SessionList({
  filter,
  onClear,
}: {
  filter: SkNodeId | null;
  onClear: () => void;
}): JSX.Element | null {
  const { store, persona } = useMyrte();
  if (!filter) return null;
  const all = sessionsOf(store, persona).filter((s) => s.status !== 'planned');
  const match = all.filter((s) => {
    const m = markOf(s);
    switch (filter) {
      case 'spont':
        return s.isSpontaneousBonus || !s.inInitialContract;
      case 'planned':
        return s.inInitialContract && !s.isSpontaneousBonus;
      case 'clear':
        return s.obstacle === 'none';
      case 'hurdle':
        return s.obstacle !== 'none';
      case 'maintained':
        return m === 'done';
      case 'plan_b_rescheduled':
        return m === 'planb' || (s.status === 'completed_adapted' && Boolean(s.rescheduledAt));
      case 'adapted':
        return m === 'adapted' && !s.rescheduledAt;
      case 'rest':
        return m === 'rest';
      case 'cancelled':
        return m === 'cancelled';
      default:
        return false;
    }
  });
  return (
    <div className="sk-list fade">
      <p className="filter">
        <span>
          {match.length} séance{match.length > 1 ? 's' : ''} · {SK_LABEL[filter]}
        </span>
        <button
          type="button"
          className="chip"
          aria-pressed="true"
          onClick={onClear}
          aria-label={`Retirer le filtre ${SK_LABEL[filter]}`}
        >
          {SK_LABEL[filter]} <XIcon className="ic" size={14} />
        </button>
      </p>
      <ul className="rows">
        {match.map((s) => {
          const m = markOf(s);
          return (
            <li key={s.id}>
              <StatusMark state={m} />
              <span>
                <b>{s.title}</b>
                <small className="muted block">
                  S{s.weekIndex} · {s.dayLabel.split(' (')[0]} ·{' '}
                  {s.actualMinutes || s.plannedMinutes} min
                </small>
              </span>
              <span className={`tag st-${m}`}>{MARK_LABEL[m]}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MiniLine({
  title,
  unit,
  target,
  points,
}: {
  title: string;
  unit: string;
  target: number;
  points: { label: string; value: number }[];
}): JSX.Element {
  const W = 220;
  const H = 70;
  const max = Math.max(target, ...points.map((p) => p.value)) || 1;
  const X = (i: number): number => 14 + (i / Math.max(1, points.length - 1)) * (W - 28);
  const Y = (v: number): number => H - 14 - (v / max) * (H - 28);
  const d = points
    .map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(0)} ${Y(p.value).toFixed(0)}`)
    .join(' ');
  const last = points.at(-1);
  return (
    <figure className="mini-line">
      <figcaption>
        <b>{title}</b>
        <span className="muted small">
          {last ? `${String(last.value).replace('.', ',')} / ${target} ${unit}` : ''}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${title} : ${points.map((p) => `${p.label} ${p.value}`).join(', ')}, objectif ${target}`}
      >
        <line className="tg" x1="14" x2={W - 14} y1={Y(target)} y2={Y(target)} />
        <path className="ln" d={d} />
        {points.map((p, i) => (
          <g key={p.label}>
            <circle cx={X(i)} cy={Y(p.value)} r="4.5" />
            <text x={X(i)} y={H - 1} textAnchor="middle">
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}

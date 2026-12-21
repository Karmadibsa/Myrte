import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router';
import {
  getAdminAccountSignupOpen,
  getAdminH1Classification,
  getAdminH2Mechanisms,
  getAdminParticipantFollowup,
  getAdminPlatformActivity,
  getAdminStudyFunnel,
  getAdminWaitlistOverview,
  type AdminH1Classification,
  type AdminH2Mechanisms,
  type AdminParticipantFollowup,
  type AdminPlatformActivity,
  type AdminStudyFunnel,
  type AdminWaitlistOverview,
} from '@myrte/database';
import { AnimatedNumber, ArrowRightIcon, ChevronRightIcon, Reveal, flip } from '@myrte/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { useAdminRead } from '../auth/useAdminRead';
import { Page, ReadState } from '../ui/Page';
import { StackedBar } from '../ui/Bars';
import {
  H1_CATEGORY_LABEL,
  H1_CATEGORY_TONE,
  H1_VERDICT_LABEL,
  h1Reading,
  parseFunnel,
  parseH1,
  parseH2,
} from './admin-research-view';
import { biggestGap, funnelRows, openMilestones, parseFollowup } from './admin-followup-view';
import {
  applyTileOrder,
  buildTodo,
  dataAgeLabel,
  h2MechanismsWithTrace,
  moveTile,
  type HomeTileId,
} from './admin-home-view';

type Settled<T> = { ok: true; value: T } | { ok: false };
type HomeData = {
  loadedAt: Date;
  activity: Settled<AdminPlatformActivity>;
  funnel: Settled<AdminStudyFunnel>;
  h1: Settled<AdminH1Classification>;
  h2: Settled<AdminH2Mechanisms>;
  waitlist: Settled<AdminWaitlistOverview>;
  signup: Settled<boolean>;
  followup: Settled<AdminParticipantFollowup>;
};

async function settle<T>(
  call: PromiseLike<{ data: unknown; error: unknown }>,
  parse: (value: unknown) => T,
): Promise<Settled<T>> {
  try {
    const { data, error } = await call;
    if (error) return { ok: false };
    return { ok: true, value: parse(data) };
  } catch {
    return { ok: false };
  }
}

function parseObject<T>(value: unknown): T {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('admin_payload_invalid');
  }
  return value as T;
}

const storageKey = (userId: string) => `myrte.admin.home.order.${userId}`;

function readOrder(userId: string | null): HomeTileId[] {
  if (!userId) return applyTileOrder(null);
  try {
    return applyTileOrder(JSON.parse(localStorage.getItem(storageKey(userId)) ?? 'null'));
  } catch {
    return applyTileOrder(null);
  }
}

type TileProps = {
  id: HomeTileId;
  question: string;
  to: string;
  linkLabel: string;
  children: ReactNode;
};

function Tile({ question, to, linkLabel, children }: Omit<TileProps, 'id'>) {
  return (
    <>
      <h2 className="home-tile-q">{question}</h2>
      <div className="home-tile-body">{children}</div>
      <Link to={to} className="home-tile-link" viewTransition>
        {linkLabel}
        <ArrowRightIcon className="ic" size={16} />
      </Link>
    </>
  );
}

function Unavailable() {
  return <p className="home-tile-note">Indisponible pour le moment. Actualisez pour réessayer.</p>;
}

function Big({ value, suffix }: { value: number; suffix?: string }) {
  return (
    <p className="home-tile-big">
      <AnimatedNumber value={value} />
      {suffix ? <span className="home-tile-suffix"> {suffix}</span> : null}
    </p>
  );
}

function renderTile(id: HomeTileId, d: HomeData) {
  switch (id) {
    case 'places': {
      if (!d.activity.ok) return <Unavailable />;
      const a = d.activity.value;
      return (
        <>
          <Big value={a.participants} suffix={`sur ${a.max_participants} places`} />
          <StackedBar
            size="sm"
            label="Places occupées"
            total={a.max_participants}
            segments={[{ key: 'taken', label: 'Occupées', value: a.participants, tone: 'now' }]}
          />
          <p className="home-tile-note">
            Inscriptions {a.enrollment_open ? 'ouvertes' : 'fermées'}.
          </p>
        </>
      );
    }
    case 'funnel': {
      if (!d.funnel.ok) return <Unavailable />;
      const f = d.funnel.value;
      const rows = funnelRows(f, d.followup.ok ? d.followup.value : null);
      const gap = rows ? biggestGap(rows) : null;
      return (
        <>
          <Big value={f.enrolled} suffix="personnes suivies" />
          <p className="home-tile-note">
            {rows === null
              ? 'Le détail des pertes est indisponible pour le moment.'
              : gap
                ? `Étape la plus fragile\u00a0: ${gap.label}, ${gap.missing} ${
                    gap.missing > 1 ? 'personnes manquent' : 'personne manque'
                  } parmi celles qui l’ont atteinte.`
                : 'Personne n’a manqué d’étape pour l’instant.'}
          </p>
        </>
      );
    }
    case 'h1': {
      if (!d.h1.ok) return <Unavailable />;
      const h1 = d.h1.value;
      const reading = h1Reading(h1);
      return (
        <>
          <p className="home-tile-verdict">{H1_VERDICT_LABEL[h1.verdict]}</p>
          <StackedBar
            size="sm"
            label="Cas évaluables"
            segments={(['favorable', 'mixed', 'unfavorable'] as const).map((key) => ({
              key,
              label: H1_CATEGORY_LABEL[key],
              value: h1.counts[key] ?? 0,
              tone: H1_CATEGORY_TONE[key],
            }))}
          />
          <p className="home-tile-note">
            {reading.missingCases > 0
              ? `${reading.evaluable} cas évaluables sur 5 requis.`
              : `${reading.favorable} ${reading.favorable > 1 ? 'favorables' : 'favorable'} sur ${reading.evaluable} évaluables, il en faut ${reading.majority}.`}
            {reading.provisional
              ? ` Provisoire\u00a0: ${reading.pending} ${reading.pending > 1 ? 'personnes' : 'personne'} en cours.`
              : ''}
          </p>
        </>
      );
    }
    case 'h2': {
      if (!d.h2.ok) return <Unavailable />;
      const m = h2MechanismsWithTrace(d.h2.value);
      return (
        <>
          <Big value={m.traced} suffix={`sur ${m.measured} mécanismes ont servi`} />
          <p className="home-tile-note">
            {m.total > m.measured
              ? `L’usage des ${m.total - m.measured} autres n’est pas encore compté. `
              : ''}
            {d.h2.value.final_questionnaires} bilans finaux reçus.
          </p>
        </>
      );
    }
    case 'todo': {
      if (!d.activity.ok || !d.waitlist.ok || !d.signup.ok) return <Unavailable />;
      const items = buildTodo(
        d.activity.value,
        d.waitlist.value,
        d.signup.value,
        d.followup.ok ? openMilestones(d.followup.value) : [],
      );
      return items.length === 0 ? (
        <p className="home-tile-note">
          {d.followup.ok
            ? 'Rien à traiter pour l’instant.'
            : 'Rien d’autre à traiter. Le suivi des questionnaires est indisponible.'}
        </p>
      ) : (
        <ul className="home-todo">
          {items.map((item) => (
            <li key={item.key}>
              <Link to={item.to} viewTransition>
                <span>{item.label}</span>
                <ChevronRightIcon className="ic" size={16} />
              </Link>
            </li>
          ))}
        </ul>
      );
    }
  }
}

const TILE_META: Record<HomeTileId, Omit<TileProps, 'id' | 'children'>> = {
  todo: {
    question: 'Que faut-il traiter maintenant ?',
    to: '/participants',
    linkLabel: 'Voir les participants à suivre',
  },
  h1: {
    question: 'H1 : ajuster ses séances aide face aux imprévus ?',
    to: '/h1',
    linkLabel: 'Voir le classement',
  },
  h2: {
    question: 'H2 : quels mécanismes sociaux servent ?',
    to: '/h2',
    linkLabel: 'Voir les mécanismes',
  },
  funnel: {
    question: 'Où perd-on des participants ?',
    to: '/entonnoir',
    linkLabel: 'Voir l’entonnoir',
  },
  places: {
    question: 'Ouvrir ou fermer les inscriptions ?',
    to: '/moderation',
    linkLabel: 'Gérer les inscriptions',
  },
};

export function ResearchHome() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [order, setOrder] = useState<HomeTileId[]>(() => readOrder(userId));
  const [editing, setEditing] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const gridRef = useRef<HTMLUListElement>(null);

  useEffect(() => setOrder(readOrder(userId)), [userId]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const load = useCallback(async (): Promise<HomeData> => {
    const [activity, funnel, h1, h2, waitlist, signup, followup] = await Promise.all([
      settle(getAdminPlatformActivity(supabase), parseObject<AdminPlatformActivity>),
      settle(getAdminStudyFunnel(supabase), parseFunnel),
      settle(getAdminH1Classification(supabase), parseH1),
      settle(getAdminH2Mechanisms(supabase), parseH2),
      settle(getAdminWaitlistOverview(supabase, 1), parseObject<AdminWaitlistOverview>),
      settle(getAdminAccountSignupOpen(supabase), (v) => {
        if (typeof v !== 'boolean') throw new Error('admin_payload_invalid');
        return v;
      }),
      settle(getAdminParticipantFollowup(supabase), parseFollowup),
    ]);
    return { loadedAt: new Date(), activity, funnel, h1, h2, waitlist, signup, followup };
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'research-home');

  function move(id: HomeTileId, delta: -1 | 1) {
    const next = moveTile(order, id, delta);
    if (next === order) return;
    const apply = () => {
      setOrder(next);
      if (userId) {
        try {
          localStorage.setItem(storageKey(userId), JSON.stringify(next));
        } catch {
          /* stockage indisponible : l'ordre vaut pour cette visite */
        }
      }
    };
    if (gridRef.current) flip(gridRef.current, () => flushSync(apply));
    else apply();
  }

  function resetOrder() {
    const next = applyTileOrder(null);
    setOrder(next);
    if (userId) {
      try {
        localStorage.removeItem(storageKey(userId));
      } catch {
        /* sans effet */
      }
    }
  }

  return (
    <Page
      id="home-title"
      title="Accueil de l’étude"
      actions={
        <>
          {phase === 'ready' && data ? (
            <span className="home-fresh">Données lues {dataAgeLabel(data.loadedAt, now)}</span>
          ) : null}
          {editing ? (
            <button type="button" className="btn soft" onClick={resetOrder}>
              Ordre par défaut
            </button>
          ) : null}
          <button
            type="button"
            className="btn line"
            aria-pressed={editing}
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? 'Terminer' : 'Réorganiser'}
          </button>
          <button type="button" className="btn line" onClick={retry} disabled={phase === 'loading'}>
            Actualiser
          </button>
        </>
      }
    >
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement de l’accueil…"
        failed="Impossible de charger l’accueil."
        lines={4}
      />
      {phase === 'ready' && data ? (
        <ul className="home-grid" ref={gridRef}>
          {order.map((id, index) => (
            <li key={id} data-flip={id} className={`home-tile is-${id}`}>
              <Reveal index={index} className="home-tile-inner">
                <Tile {...TILE_META[id]}>{renderTile(id, data)}</Tile>
                {editing ? (
                  <div className="home-tile-move" role="group" aria-label="Déplacer la tuile">
                    <button
                      type="button"
                      className="iconbtn"
                      onClick={() => move(id, -1)}
                      disabled={index === 0}
                      aria-label={`Monter « ${TILE_META[id].question} »`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="iconbtn"
                      onClick={() => move(id, 1)}
                      disabled={index === order.length - 1}
                      aria-label={`Descendre « ${TILE_META[id].question} »`}
                    >
                      ↓
                    </button>
                  </div>
                ) : null}
              </Reveal>
            </li>
          ))}
        </ul>
      ) : null}
    </Page>
  );
}

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router';
import {
  getAdminAccountSignupOpen,
  getAdminH1Classification,
  getAdminH2Mechanisms,
  getAdminPlatformActivity,
  getAdminStudyFunnel,
  getAdminWaitlistOverview,
  type AdminH1Classification,
  type AdminH2Mechanisms,
  type AdminPlatformActivity,
  type AdminStudyFunnel,
  type AdminWaitlistOverview,
} from '@myrte/database';
import { AnimatedNumber, LoadingState, Reveal, flip } from '@myrte/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { useAdminRead } from '../auth/useAdminRead';
import { parseFunnel, parseH1, parseH2, H1_VERDICT_LABEL } from './admin-research-view';
import {
  applyTileOrder,
  biggestFunnelLoss,
  buildTodo,
  dataAgeLabel,
  h1TileProgress,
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
      <h3 className="home-tile-q">{question}</h3>
      <div className="home-tile-body">{children}</div>
      <Link to={to} className="home-tile-link" viewTransition>
        {linkLabel}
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
          <p className="home-tile-note">
            Inscriptions {a.enrollment_open ? 'ouvertes' : 'fermées'}. n = {a.participants}.
          </p>
        </>
      );
    }
    case 'funnel': {
      if (!d.funnel.ok) return <Unavailable />;
      const f = d.funnel.value;
      const loss = biggestFunnelLoss(f);
      return (
        <>
          <Big value={f.enrolled} suffix="inscrits à l’étude" />
          <p className="home-tile-note">
            {loss
              ? `Plus grosse perte : ${loss.label} (${loss.lost} de moins, ${loss.retention} % restent).`
              : 'Aucune perte entre les étapes pour l’instant.'}
          </p>
        </>
      );
    }
    case 'h1': {
      if (!d.h1.ok) return <Unavailable />;
      const p = h1TileProgress(d.h1.value);
      return (
        <>
          <Big value={p.value} suffix={`évaluables sur ${p.required} requis`} />
          <p className="home-tile-note">
            {H1_VERDICT_LABEL[d.h1.value.verdict]}. n = {d.h1.value.participants.length}.
          </p>
        </>
      );
    }
    case 'h2': {
      if (!d.h2.ok) return <Unavailable />;
      const m = h2MechanismsWithTrace(d.h2.value);
      return (
        <>
          <Big value={m.traced} suffix={`mécanismes utilisés sur ${m.total}`} />
          <p className="home-tile-note">
            {d.h2.value.cohort_size} participants, {d.h2.value.final_questionnaires} questionnaires
            finaux.
          </p>
        </>
      );
    }
    case 'todo': {
      if (!d.activity.ok || !d.waitlist.ok || !d.signup.ok) return <Unavailable />;
      const items = buildTodo(d.activity.value, d.waitlist.value, d.signup.value);
      return items.length === 0 ? (
        <p className="home-tile-note">Rien à traiter pour l’instant.</p>
      ) : (
        <ul className="home-todo">
          {items.map((item) => (
            <li key={item.key}>
              <Link to={item.to} viewTransition>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      );
    }
  }
}

const TILE_META: Record<HomeTileId, Omit<TileProps, 'id' | 'children'>> = {
  places: {
    question: 'Ouvrir ou fermer les inscriptions ?',
    to: '/moderation',
    linkLabel: 'Gérer les inscriptions',
  },
  funnel: {
    question: 'Où perd-on des participants ?',
    to: '/entonnoir',
    linkLabel: 'Voir l’entonnoir',
  },
  h1: {
    question: 'A-t-on assez de monde pour conclure sur H1 ?',
    to: '/h1',
    linkLabel: 'Voir la classification',
  },
  h2: {
    question: 'Quels mécanismes sociaux sont réellement utilisés ?',
    to: '/h2',
    linkLabel: 'Voir les mécanismes',
  },
  todo: {
    question: 'Qu’est-ce qui demande une décision maintenant ?',
    to: '/moderation',
    linkLabel: 'Ouvrir la modération',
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
    const [activity, funnel, h1, h2, waitlist, signup] = await Promise.all([
      settle(getAdminPlatformActivity(supabase), parseObject<AdminPlatformActivity>),
      settle(getAdminStudyFunnel(supabase), parseFunnel),
      settle(getAdminH1Classification(supabase), parseH1),
      settle(getAdminH2Mechanisms(supabase), parseH2),
      settle(getAdminWaitlistOverview(supabase, 1), parseObject<AdminWaitlistOverview>),
      settle(getAdminAccountSignupOpen(supabase), (v) => {
        if (typeof v !== 'boolean') throw new Error('admin_payload_invalid');
        return v;
      }),
    ]);
    return { loadedAt: new Date(), activity, funnel, h1, h2, waitlist, signup };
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
    <section aria-labelledby="home-title" className="home">
      <header className="home-head">
        <h1 id="home-title">Accueil de l’étude</h1>
        <div className="home-head-actions">
          {phase === 'ready' && data ? (
            <span className="home-fresh">Données {dataAgeLabel(data.loadedAt, now)}</span>
          ) : null}
          <button type="button" className="btn line" onClick={retry} disabled={phase === 'loading'}>
            Actualiser
          </button>
          <button
            type="button"
            className="btn line"
            aria-pressed={editing}
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? 'Terminer' : 'Réorganiser'}
          </button>
          {editing ? (
            <button type="button" className="btn line" onClick={resetOrder}>
              Ordre par défaut
            </button>
          ) : null}
        </div>
      </header>
      {phase === 'loading' ? <LoadingState label="Chargement de l’accueil…" lines={4} /> : null}
      {phase === 'error' ? (
        <div>
          <p role="alert">{error ?? 'Impossible de charger l’accueil.'}</p>
          <button type="button" className="btn line" onClick={retry}>
            Réessayer
          </button>
        </div>
      ) : null}
      {phase === 'ready' && data ? (
        <ul className="home-grid" ref={gridRef}>
          {order.map((id, index) => (
            <li key={id} data-flip={id} className="home-tile">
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
      <p className="home-foot">
        L’ordre des tuiles est personnel. Leurs définitions sont fixées par le protocole.
      </p>
    </section>
  );
}

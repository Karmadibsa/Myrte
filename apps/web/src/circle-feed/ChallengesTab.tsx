import { useCallback, useEffect, useState } from 'react';
import { ActionButton, EmptyState, InlineNotice, LoadingState } from '@myrte/ui';
import {
  createChallenge,
  getChallenge,
  inviteToChallenge,
  listMyChallenges,
  respondChallenge,
  setBingoCell,
  setChallengeCapProgress,
  type ChallengeFormat,
  type ChallengeSummary,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';

const FORMAT_LABELS: Record<ChallengeFormat, string> = {
  relative_effort: 'Effort relatif',
  week_contract: 'Contrat de semaine',
  bingo: 'Bingo d’équilibre',
  crossed_caps: 'Caps croisés',
  team_vs_team: 'Équipe contre équipe',
  community: 'Pierre à l’édifice',
};
const CREATABLE = Object.keys(FORMAT_LABELS).filter((f) => f !== 'community') as Exclude<
  ChallengeFormat,
  'community'
>[];
const BINGO = [
  'Séance principale',
  'Renforcement',
  'Plaisir ou variété',
  'Sortie sociale',
  'Récupération et encouragement',
];

type Participant = {
  user_id: string;
  display: string;
  is_me: boolean;
  status: string;
  team: number | null;
  goal_label: string | null;
  pct: number | null;
};
type Detail = {
  id: string;
  format: ChallengeFormat;
  title: string;
  is_creator?: boolean;
  participants?: Participant[];
  teams?: { team: number; mean_pct: number }[] | null;
  average_pct?: number | null;
  collective_pct?: number;
  total_sessions?: number;
  target_sessions?: number;
  participants_count?: number;
};
type Friend = { other_user_id: string; display_name: string; relationship_status: string };

function Bar({ pct, label }: { pct: number; label: string }) {
  return (
    <div className="cf-bar" role="img" aria-label={`${label} : ${pct} %`}>
      <span style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

function ChallengeDetail({ id, onChanged }: { id: string; onChanged: () => void }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState('');

  const load = useCallback(async () => {
    const { data, error: err } = await getChallenge(supabase, id);
    if (err) return setError(socialErrorMessage(err));
    setDetail(data as Detail);
  }, [id]);

  useEffect(() => {
    void load();
    void supabase.rpc('get_circle_relationships').then(({ data }) => {
      setFriends(((data ?? []) as Friend[]).filter((f) => f.relationship_status === 'accepted'));
    });
  }, [load]);

  if (error) return <InlineNotice tone="error">{error}</InlineNotice>;
  if (!detail) return <LoadingState label="Chargement du défi" lines={2} />;
  const mine = detail.participants?.find((p) => p.is_me);

  async function run(p: Promise<{ error: unknown }>) {
    const { error: err } = await p;
    if (err) setError(socialErrorMessage(err));
    else {
      await load();
      onChanged();
    }
  }

  if (detail.format === 'community') {
    return (
      <div className="cf-stack">
        <p>
          {detail.total_sessions} séances sur {detail.target_sessions} · {detail.participants_count}{' '}
          participants
        </p>
        <Bar pct={detail.collective_pct ?? 0} label="Jauge collective" />
        <p className="cf-muted">
          Seuls vous et vos amis apparaissent par leur nom ; le reste est une jauge anonyme.
        </p>
      </div>
    );
  }

  return (
    <div className="cf-stack">
      {mine?.status === 'invited' ? (
        <form
          className="cf-row"
          onSubmit={(e) => {
            e.preventDefault();
            void run(respondChallenge(supabase, id, true, target ? Number(target) : null));
          }}
        >
          <label className="cf-inline-field">
            <span>Mon contrat personnel (km, minutes ou séances)</span>
            <input
              type="number"
              min={1}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </label>
          <ActionButton type="submit" size="m">
            Accepter
          </ActionButton>
          <ActionButton
            variant="plain"
            size="m"
            onClick={() => void run(respondChallenge(supabase, id, false))}
          >
            Refuser
          </ActionButton>
        </form>
      ) : null}
      {detail.participants?.map((p) => (
        <div key={p.user_id} className="cf-participant">
          <span>
            {p.is_me ? 'Vous' : p.display}
            {p.team ? ` · équipe ${p.team}` : ''}
            {p.status === 'invited' ? ' · invité·e' : ''}
          </span>
          {p.pct !== null ? (
            <>
              <Bar pct={p.pct} label={p.is_me ? 'Votre score' : `Score de ${p.display}`} />
              <span className="cf-num">{p.pct} %</span>
            </>
          ) : null}
        </div>
      ))}
      {detail.teams?.map((t) => (
        <p key={t.team}>
          Équipe {t.team} : {t.mean_pct} % en moyenne
        </p>
      ))}
      {detail.format === 'week_contract' && detail.average_pct != null ? (
        <p>Moyenne du binôme : {detail.average_pct} %</p>
      ) : null}
      {detail.format === 'bingo' && mine?.status === 'accepted' ? (
        <BingoGrid
          id={id}
          done={mine.pct ?? 0}
          onToggle={(cell, done) => run(setBingoCell(supabase, id, cell, done))}
        />
      ) : null}
      {detail.format === 'crossed_caps' && mine?.status === 'accepted' ? (
        <label className="cf-field">
          <span>Mon avancement : {mine.pct ?? 0} %</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={mine.pct ?? 0}
            onChange={(e) =>
              void run(setChallengeCapProgress(supabase, id, Number(e.target.value)))
            }
          />
        </label>
      ) : null}
      {detail.is_creator ? (
        <label className="cf-inline-field">
          <span>Inviter un ami</span>
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) void run(inviteToChallenge(supabase, id, e.target.value));
              e.target.value = '';
            }}
          >
            <option value="">Choisir…</option>
            {friends.map((f) => (
              <option key={f.other_user_id} value={f.other_user_id}>
                {f.display_name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}

function BingoGrid({
  id,
  done,
  onToggle,
}: {
  id: string;
  done: number;
  onToggle: (cell: number, done: boolean) => Promise<void>;
}) {
  const [cells, setCells] = useState<number[]>(() => {
    const n = Math.round((done * 5) / 100);
    return Array.from({ length: n }, (_, i) => i + 1);
  });
  return (
    <div className="cf-bingo" aria-label={`Bingo du défi ${id}`}>
      {BINGO.map((label, i) => {
        const cell = i + 1;
        const on = cells.includes(cell);
        return (
          <button
            key={label}
            type="button"
            className={on ? 'cf-cell cf-cell-on' : 'cf-cell'}
            aria-pressed={on}
            onClick={() => {
              setCells(on ? cells.filter((c) => c !== cell) : [...cells, cell]);
              void onToggle(cell, !on);
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function ChallengesTab() {
  const [list, setList] = useState<ChallengeSummary[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(() => ({
    format: 'relative_effort' as Exclude<ChallengeFormat, 'community'>,
    title: '',
    startsOn: new Date().toISOString().slice(0, 10),
    endsOn: new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10),
    metric: 'km' as 'km' | 'minutes' | 'sessions',
    target: '',
  }));

  const load = useCallback(async () => {
    const { data, error: err } = await listMyChallenges(supabase);
    if (err) {
      setError(socialErrorMessage(err));
      setList([]);
    } else setList((data ?? []) as ChallengeSummary[]);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function create() {
    const { data, error: err } = await createChallenge(supabase, {
      format: form.format,
      title: form.title,
      startsOn: form.startsOn,
      endsOn: form.endsOn,
      metric: form.metric,
      targetValue: form.target ? Number(form.target) : null,
    });
    if (err) return setError(socialErrorMessage(err));
    setForm({ ...form, title: '' });
    await load();
    if (typeof data === 'string') setOpenId(data);
  }

  return (
    <div className="cf-stack">
      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      {list === null ? <LoadingState label="Chargement des défis" lines={2} /> : null}
      {list?.length === 0 ? (
        <EmptyState title="Aucun défi en cours">
          Lancez un défi entre amis : chacun est mesuré à son propre contrat.
        </EmptyState>
      ) : null}
      {list?.map((c) => (
        <article key={c.id} className="cf-post">
          <header className="cf-post-head">
            <strong>{c.title}</strong>
            <span className="cf-muted">{FORMAT_LABELS[c.format]}</span>
          </header>
          <p className="cf-muted">
            Du {c.starts_on} au {c.ends_on}
            {c.my_status === 'invited' ? ' · invitation en attente' : ''}
            {c.cancelled ? ' · annulé' : ''}
          </p>
          <ActionButton
            variant="secondary"
            size="m"
            aria-expanded={openId === c.id}
            onClick={() => setOpenId(openId === c.id ? null : c.id)}
          >
            {openId === c.id ? 'Masquer' : 'Voir le détail'}
          </ActionButton>
          {openId === c.id ? <ChallengeDetail id={c.id} onChanged={() => void load()} /> : null}
        </article>
      ))}

      <details className="cf-card">
        <summary>Lancer un défi</summary>
        <form
          className="cf-stack"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <label className="cf-field">
            <span>Format</span>
            <select
              value={form.format}
              onChange={(e) => setForm({ ...form, format: e.target.value as typeof form.format })}
            >
              {CREATABLE.map((f) => (
                <option key={f} value={f}>
                  {FORMAT_LABELS[f]}
                </option>
              ))}
            </select>
          </label>
          <label className="cf-field">
            <span>Titre</span>
            <input
              value={form.title}
              maxLength={80}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <div className="cf-row">
            <label className="cf-inline-field">
              <span>Début</span>
              <input
                type="date"
                value={form.startsOn}
                onChange={(e) => setForm({ ...form, startsOn: e.target.value })}
              />
            </label>
            <label className="cf-inline-field">
              <span>Fin</span>
              <input
                type="date"
                value={form.endsOn}
                onChange={(e) => setForm({ ...form, endsOn: e.target.value })}
              />
            </label>
          </div>
          {form.format === 'relative_effort' || form.format === 'team_vs_team' ? (
            <div className="cf-row">
              <label className="cf-inline-field">
                <span>Mesure</span>
                <select
                  value={form.metric}
                  onChange={(e) =>
                    setForm({ ...form, metric: e.target.value as typeof form.metric })
                  }
                >
                  <option value="km">Kilomètres</option>
                  <option value="minutes">Minutes</option>
                </select>
              </label>
              <label className="cf-inline-field">
                <span>Mon contrat sur la période</span>
                <input
                  type="number"
                  min={1}
                  value={form.target}
                  onChange={(e) => setForm({ ...form, target: e.target.value })}
                />
              </label>
            </div>
          ) : null}
          {form.format === 'week_contract' ? (
            <label className="cf-field">
              <span>Mes séances prévues</span>
              <input
                type="number"
                min={1}
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
              />
            </label>
          ) : null}
          <ActionButton type="submit" size="m" disabled={form.title.trim().length < 3}>
            Lancer le défi
          </ActionButton>
        </form>
      </details>
    </div>
  );
}

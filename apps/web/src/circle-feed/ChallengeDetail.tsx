import { InlineNotice, LoadingState } from '@myrte/ui';
import {
  chooseMyChallengeTeam,
  getChallenge,
  inviteToChallenge,
  joinCommunityChallenge,
  respondChallenge,
  setBingoCell,
  setChallengeCapProgress,
  type ChallengeFormat,
} from '@myrte/database';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';
import { BINGO, FORMAT_LABELS, periodLabel } from './challenge-labels';
import { TeamBalance } from './TeamBalance';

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
  starts_on: string;
  ends_on: string;
  metric?: 'km' | 'minutes' | 'sessions';
  is_creator?: boolean;
  cancelled?: boolean;
  joined?: boolean;
  participants?: Participant[];
  teams?: { team: number; mean_pct: number }[] | null;
  average_pct?: number | null;
  collective_pct?: number;
  total_sessions?: number;
  target_sessions?: number;
  participants_count?: number;
};
type Friend = { other_user_id: string; display_name: string; relationship_status: string };
type Write = PromiseLike<{ error: unknown }>;

const CONTRACT_LABEL = {
  km: 'Mon contrat personnel (km)',
  minutes: 'Mon contrat personnel (minutes)',
  sessions: 'Mon contrat personnel (séances)',
};

export function Bar({ pct, label }: { pct: number; label: string }) {
  return (
    <div className="cf-bar" role="img" aria-label={`${label} : ${pct} %`}>
      <span style={{ transform: `scaleX(${Math.min(100, pct) / 100})` }} />
    </div>
  );
}

export function ChallengeDetail({
  id,
  onChanged,
  onLeft,
  onLeave,
  onStop,
}: {
  id: string;
  onChanged: () => void;
  /** L'invitation a été refusée : retour à la liste. */
  onLeft: () => void;
  onLeave: () => void;
  /** Le créateur arrête le défi pour tous. */
  onStop: () => void;
}) {
  const { user } = useAuth();
  const userId = user?.id;
  const [detail, setDetail] = useState<Detail | null>(null);
  // null : cases inconnues, on ne les devine pas à partir du pourcentage.
  const [cells, setCells] = useState<number[] | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error: err } = await getChallenge(supabase, id);
    if (err) return setError(socialErrorMessage(err));
    const next = data as Detail;
    if (next.format === 'bingo' && userId) {
      // Le score ne dit pas quelles cases sont cochées : on lit sa propre ligne.
      const own = await supabase
        .from('challenge_participants')
        .select('bingo_cells')
        .eq('challenge_id', id)
        .eq('user_id', userId)
        .maybeSingle();
      if (own.error) setError(socialErrorMessage(own.error));
      else setCells((own.data?.bingo_cells as number[] | undefined) ?? []);
    }
    setDetail(next);
  }, [id, userId]);

  useEffect(() => {
    void load();
    void supabase.rpc('get_circle_relationships').then(({ data }) => {
      setFriends(((data ?? []) as Friend[]).filter((f) => f.relationship_status === 'accepted'));
    });
  }, [load]);

  async function run(write: Write, after?: () => void) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await write;
      if (err) setError(socialErrorMessage(err));
      else {
        onChanged();
        if (after) return after();
      }
      // Après un refus aussi : l'écran revient à ce que le serveur connaît vraiment.
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!detail)
    return error ? (
      <InlineNotice tone="error">{error}</InlineNotice>
    ) : (
      <LoadingState label="Chargement du défi" lines={2} />
    );

  const mine = detail.participants?.find((p) => p.is_me);
  const others = new Set(detail.participants?.map((p) => p.user_id));
  const invitable = friends.filter((f) => !others.has(f.other_user_id));

  return (
    <div className="ak-stack">
      <p className="cf-muted">
        {FORMAT_LABELS[detail.format]} · {periodLabel(detail.starts_on, detail.ends_on)}
        {detail.cancelled ? ' · annulé' : ''}
      </p>
      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}

      {detail.format === 'community' ? (
        <div className="ak-card">
          <p>
            <strong>{detail.total_sessions}</strong> séances sur {detail.target_sessions} ·{' '}
            {detail.participants_count} participant
            {(detail.participants_count ?? 0) > 1 ? 's' : ''}
          </p>
          <Bar pct={detail.collective_pct ?? 0} label="Jauge collective" />
          <p className="ak-fine">
            La jauge est anonyme. Seuls vos amis qui participent peuvent voir votre nom.
          </p>
          {detail.joined ? null : (
            <button
              type="button"
              className="btn now big"
              disabled={busy}
              onClick={() => void run(joinCommunityChallenge(supabase, id))}
            >
              Participer
            </button>
          )}
        </div>
      ) : null}

      {mine?.status === 'invited' && !detail.cancelled ? (
        <Invitation
          metric={
            detail.format === 'bingo' || detail.format === 'crossed_caps'
              ? null
              : (detail.metric ?? 'sessions')
          }
          busy={busy}
          onAccept={(target) => void run(respondChallenge(supabase, id, true, target))}
          onRefuse={() => void run(respondChallenge(supabase, id, false), onLeft)}
        />
      ) : null}

      {detail.format === 'team_vs_team' &&
      mine?.status === 'accepted' &&
      mine.team === null &&
      !detail.cancelled ? (
        <div className="ak-card">
          <h2 className="h3" id="mon-equipe">
            Quelle est votre équipe ?
          </h2>
          <p className="ak-fine">
            Votre avancement compte dans la moyenne de votre équipe. Vous ne pourrez pas en changer
            ensuite.
          </p>
          <div className="ak-pair" role="group" aria-labelledby="mon-equipe">
            {([1, 2] as const).map((team) => (
              <button
                key={team}
                type="button"
                className="btn soft"
                disabled={busy}
                onClick={() => void run(chooseMyChallengeTeam(supabase, id, team))}
              >
                Équipe {team}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {detail.participants && detail.participants.length > 0 ? (
        <ul className="ak-list" aria-label="Participants">
          {detail.participants.map((p) => (
            <li key={p.user_id} className="cf-participant">
              <span>
                <strong>{p.is_me ? 'Vous' : p.display}</strong>
                {p.team || p.goal_label || p.status === 'invited' ? (
                  <small>
                    {[
                      p.team ? `équipe ${p.team}` : null,
                      p.goal_label,
                      p.status === 'invited'
                        ? p.is_me
                          ? 'invitation reçue'
                          : 'invitation envoyée'
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                ) : null}
              </span>
              {p.pct !== null ? (
                <>
                  <Bar
                    pct={p.pct}
                    label={p.is_me ? 'Votre avancement' : `Avancement de ${p.display}`}
                  />
                  <span className="cf-num" aria-hidden="true">
                    {p.pct} %
                  </span>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {detail.teams?.map((t) => (
        <p key={t.team}>
          Équipe {t.team} : {t.mean_pct} % en moyenne
        </p>
      ))}
      {detail.format === 'week_contract' && detail.average_pct != null ? (
        <p>Moyenne du binôme : {detail.average_pct} %</p>
      ) : null}

      {detail.format === 'bingo' && mine?.status === 'accepted' && cells ? (
        <div className="ak-pills" role="group" aria-label="Mes cases">
          {BINGO.map((label, i) => {
            const cell = i + 1;
            const on = cells.includes(cell);
            return (
              <button
                key={label}
                type="button"
                className="ak-pill"
                aria-pressed={on}
                disabled={busy || detail.cancelled}
                onClick={() => {
                  setCells(on ? cells.filter((c) => c !== cell) : [...cells, cell]);
                  void run(setBingoCell(supabase, id, cell, !on));
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      ) : null}
      {detail.format === 'crossed_caps' && mine?.status === 'accepted' && !detail.cancelled ? (
        <CapProgress
          key={mine.pct ?? 0}
          value={mine.pct ?? 0}
          busy={busy}
          onSave={(pct) => void run(setChallengeCapProgress(supabase, id, pct))}
        />
      ) : null}

      {detail.format === 'team_vs_team' && detail.is_creator && !detail.cancelled ? (
        <TeamBalance
          challengeId={id}
          startsOn={detail.starts_on}
          members={detail.participants ?? []}
          onDone={async () => {
            onChanged();
            await load();
          }}
        />
      ) : null}

      {detail.is_creator && !detail.cancelled ? (
        invitable.length > 0 ? (
          <InviteFriend
            friends={invitable}
            teams={detail.format === 'team_vs_team' ? (detail.participants ?? []) : null}
            busy={busy}
            onInvite={(friend, team) => void run(inviteToChallenge(supabase, id, friend, team))}
          />
        ) : (
          <p className="ak-fine">
            {friends.length === 0
              ? 'Ajoutez un ami au Cercle pour l’inviter ici.'
              : 'Tous vos amis sont déjà dans ce défi.'}
          </p>
        )
      ) : null}
      {(detail.format === 'community' && detail.joined) ||
      (mine?.status === 'accepted' && !detail.is_creator) ? (
        <button type="button" className="link ak-aside" disabled={busy} onClick={onLeave}>
          Quitter le défi
        </button>
      ) : null}
      {detail.is_creator && !detail.cancelled ? (
        <button type="button" className="link ak-aside ak-danger" disabled={busy} onClick={onStop}>
          Arrêter le défi pour tout le monde
        </button>
      ) : null}
    </div>
  );
}

function Invitation({
  metric,
  busy,
  onAccept,
  onRefuse,
}: {
  metric: 'km' | 'minutes' | 'sessions' | null;
  busy: boolean;
  onAccept: (target: number | null) => void;
  onRefuse: () => void;
}) {
  const [target, setTarget] = useState('');
  return (
    <form
      className="ak-form ak-card"
      onSubmit={(e) => {
        e.preventDefault();
        onAccept(target ? Number(target) : null);
      }}
    >
      {metric ? (
        <label className="cf-field">
          <span>{CONTRACT_LABEL[metric]}</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
        </label>
      ) : null}
      <div className="ak-after-actions">
        <button type="submit" className="btn now" disabled={busy}>
          Accepter
        </button>
        <button type="button" className="btn soft" disabled={busy} onClick={onRefuse}>
          Refuser
        </button>
      </div>
    </form>
  );
}

/** L'avancement s'enregistre d'un geste explicite, pas à chaque cran du curseur. */
function CapProgress({
  value,
  busy,
  onSave,
}: {
  value: number;
  busy: boolean;
  onSave: (pct: number) => void;
}) {
  const [pct, setPct] = useState(value);
  return (
    <div className="ak-card">
      <label className="cf-field ak-cap">
        <span>Mon avancement : {pct} %</span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={pct}
          onChange={(e) => setPct(Number(e.target.value))}
        />
      </label>
      <button
        type="button"
        className="btn soft"
        disabled={busy || pct === value}
        onClick={() => onSave(pct)}
      >
        Enregistrer mon avancement
      </button>
    </div>
  );
}

function InviteFriend({
  friends,
  teams,
  busy,
  onInvite,
}: {
  friends: Friend[];
  /** Participants déjà placés, ou null si le défi n'a pas d'équipes. */
  teams: { team: number | null }[] | null;
  busy: boolean;
  onInvite: (friendId: string, team: number | null) => void;
}) {
  const [friend, setFriend] = useState('');
  // Équipes équilibrées : la moins nombreuse est proposée, le créateur peut choisir l'autre.
  const size = (n: number) => teams?.filter((p) => p.team === n).length ?? 0;
  const [picked, setPicked] = useState<string | null>(null);
  const team = picked ?? (size(2) < size(1) ? '2' : '1');
  return (
    <form
      className="cf-invite"
      onSubmit={(e) => {
        e.preventDefault();
        if (!friend) return;
        onInvite(friend, teams ? Number(team) : null);
        setFriend('');
        setPicked(null);
      }}
    >
      <label className="cf-field">
        <span>Inviter un ami</span>
        <select value={friend} onChange={(e) => setFriend(e.target.value)}>
          <option value="">Choisir…</option>
          {friends.map((f) => (
            <option key={f.other_user_id} value={f.other_user_id}>
              {f.display_name}
            </option>
          ))}
        </select>
      </label>
      {teams ? (
        <label className="cf-field">
          <span>Équipe</span>
          <select value={team} onChange={(e) => setPicked(e.target.value)}>
            <option value="1">Équipe 1 ({size(1)})</option>
            <option value="2">Équipe 2 ({size(2)})</option>
          </select>
        </label>
      ) : null}
      <button type="submit" className="btn soft" disabled={busy || !friend}>
        Inviter
      </button>
    </form>
  );
}

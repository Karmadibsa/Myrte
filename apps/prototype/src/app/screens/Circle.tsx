/* Cercle (CDC §5) : facultatif et choisi. Pas de classement, jamais.
   Fil (réactions, commentaires, posts), Défis équilibrés (plafonds 110 / 115 %), Sorties locales
   par ville et rayon (sans GPS), Amis et amis proches (lien réciproque). */
import { QrCode } from '../../utils/QrCode';
import { useMemo, useState, type JSX } from 'react';
import {
  BatteryLowIcon,
  CheckIcon,
  ChoiceChips,
  CopyIcon,
  HeartIcon,
  MapPinIcon,
  MessageSquareIcon,
  PlusIcon,
  Segmented,
  Sheet,
  StarIcon,
  Switch,
} from '@myrte/ui';
import { CIRCLE_MEMBERS } from '../../data/cercle-axel-seed';
import {
  INITIAL_COOP_CONTRIBUTIONS,
  INITIAL_TEAM_PARTICIPANTS,
  LOCAL_OUTINGS_SEED,
  type FeedPost,
  type ReactionKind,
} from '../../data/social-seed';
import {
  LORRAINE_CITIES,
  computeBingoProgress,
  computeRelativeEffortPct,
  dispatchBalancedTeams,
  filterCoopGlobalVisibility,
  filterOutingsByCityAndRadius,
  type LorraineCity,
} from '../../social/challenge-scoring';
import {
  acceptFriendRequest,
  addCoopStone,
  addFeedComment,
  addFeedPost,
  declineFriendRequest,
  incrementRelativeEffort,
  joinOutingInRoutine,
  leaveOutingInRoutine,
  sendSosBoostToMember,
  toggleBingoCell,
  toggleCloseFriendReciprocal,
  toggleFeedReaction,
} from '../../state/prototype-store';
import { initials, useMyrte } from '../model';

type Pane = 'feed' | 'challenges' | 'outings' | 'friends';
const REACTIONS: readonly { id: ReactionKind; label: string }[] = [
  { id: 'motivate', label: 'Ça me motive' },
  { id: 'solid', label: 'Solide' },
  { id: 'adapted', label: 'Bien adapté' },
  { id: 'cap', label: 'Cap franchi' },
];

export function CircleScreen(): JSX.Element {
  const { store } = useMyrte();
  const [pane, setPane] = useState<Pane>('feed');
  const requests = store.friendRequests.filter((r) => r.direction === 'incoming').length;
  return (
    <div className="circle">
      <header className="head rv" style={{ ['--i' as string]: 0 }}>
        <div>
          <p className="lead">Ton cercle · choisi par toi, facultatif</p>
          <h1 className="h1">On se pousse, on ne se classe pas.</h1>
        </div>
      </header>
      <Segmented
        className="rv"
        value={pane}
        onChange={setPane}
        label="Vue du cercle"
        options={[
          { id: 'feed', label: 'Fil' },
          { id: 'challenges', label: 'Défis' },
          { id: 'outings', label: 'Sorties' },
          { id: 'friends', label: requests ? `Amis · ${requests}` : 'Amis' },
        ]}
      />
      <div className="circle-body" key={pane} data-defile>
        {pane === 'feed' ? (
          <Feed />
        ) : pane === 'challenges' ? (
          <Challenges />
        ) : pane === 'outings' ? (
          <Outings />
        ) : (
          <Friends />
        )}
      </div>
    </div>
  );
}

/* ---------- Fil ---------- */
/* Un fil avec une fin : les derniers messages, pas un défilement sans limite. */
const FEED_LIMIT = 10;

function Feed(): JSX.Element {
  const { store, persona, apply } = useMyrte();
  const me = store.profileOverrides[persona];
  const [draft, setDraft] = useState('');
  const [vis, setVis] = useState<'friends' | 'close_friends'>('friends');
  const [commentOn, setCommentOn] = useState<FeedPost | null>(null);
  const posts = store.feedPosts.filter(
    (p) => !store.reportedPostIds.includes(p.id) && !store.blockedMemberIds.includes(p.authorId),
  );
  const sos = store.sosAlerts.filter((a) => a.senderId !== persona);
  return (
    <div className="feed-grid">
      <section
        className="feed glass rv"
        style={{ ['--i' as string]: 2 }}
        aria-labelledby="fd"
        data-myrte-label="Fil du cercle"
      >
        <h2 className="h2" id="fd">
          Le fil du cercle
        </h2>
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            apply(
              (s) =>
                addFeedPost(s, {
                  id: `post-${Date.now().toString(36)}`,
                  authorId: persona,
                  authorName: `${me.firstName} ${me.lastName.slice(0, 1)}.`,
                  authorBadge: 'Post libre',
                  visibility: vis,
                  postKind: 'free',
                  title: draft.trim(),
                  summary: '',
                  timeLabel: 'À l’instant',
                  reactions: { motivate: 0, solid: 0, adapted: 0, cap: 0 },
                  comments: [],
                }),
              { toast: 'Publié.', undo: true, event: 'post.created' },
            );
            setDraft('');
          }}
        >
          <label className="sr" htmlFor="post">
            Écrire au cercle
          </label>
          <input
            id="post"
            className="input"
            placeholder="Une sortie, une idée, un mot…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={280}
          />
          <ChoiceChips
            options={[
              { id: 'friends', label: 'Tous mes amis' },
              { id: 'close_friends', label: 'Amis proches' },
            ]}
            value={vis}
            onChange={(v) => setVis((v as 'friends') ?? 'friends')}
            label="Visibilité"
          />
          <button type="submit" className="btn now" disabled={!draft.trim()}>
            Publier
          </button>
        </form>
        <ol className="posts">
          {posts.slice(0, FEED_LIMIT).map((p) => (
            <li key={p.id}>
              <span className="av">{initials(p.authorName)}</span>
              <div>
                <p className="h">
                  <b>{p.authorName}</b>
                  <span>
                    {p.timeLabel}
                    {p.visibility === 'close_friends' ? ' · amis proches' : ''}
                  </span>
                </p>
                <p className="ptitle">{p.title}</p>
                {p.summary ? <p className="muted">{p.summary}</p> : null}
                <div className="reacts" role="group" aria-label="Réagir">
                  {REACTIONS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className="react"
                      aria-pressed={p.myReaction === r.id}
                      onClick={() =>
                        apply((s) => toggleFeedReaction(s, p.id, r.id), { event: 'post.reacted' })
                      }
                    >
                      {r.id === 'motivate' ? <HeartIcon className="ic" size={16} /> : null}
                      {r.label} <span className="num">{p.reactions[r.id]}</span>
                    </button>
                  ))}
                  <button type="button" className="react" onClick={() => setCommentOn(p)}>
                    <MessageSquareIcon className="ic" size={16} /> {p.comments.length}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <p className="hint feed-end" role="note">
          Tu es à jour. Le fil s’arrête ici.
        </p>
      </section>
      <section className="moved glass rv" style={{ ['--i' as string]: 3 }} aria-labelledby="sosl">
        <h2 className="h2" id="sosl">
          Coups de mou
        </h2>
        {sos.length ? (
          <ul className="rows">
            {sos.map((a) => (
              <li key={a.id}>
                <span className="av now">{initials(a.senderName)}</span>
                <span>
                  <b>{a.senderName}</b>
                  <small className="muted block">« {a.message} »</small>
                  {a.boostedByMe ? (
                    <small className="tag st-done">Tu lui as écrit : « {a.boostReply} »</small>
                  ) : null}
                </span>
                {!a.boostedByMe ? (
                  <button
                    type="button"
                    className="btn soft"
                    onClick={() =>
                      apply(
                        (s) =>
                          sendSosBoostToMember(
                            s,
                            a.id,
                            'Même 10 minutes, ça compte. Tu vas gérer.',
                          ),
                        { toast: `Mot envoyé à ${a.senderName}.`, event: 'sos.reply' },
                      )
                    }
                  >
                    <HeartIcon className="ic" size={16} /> Un mot
                  </button>
                ) : (
                  <CheckIcon className="ic" />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">
            <BatteryLowIcon />
            Personne n’a de coup de mou en ce moment.
          </p>
        )}
        <p className="group">
          <b>Pas de classement, jamais.</b> On voit qui a bougé, pas qui est premier.
        </p>
      </section>
      <CommentSheet post={commentOn} onClose={() => setCommentOn(null)} />
    </div>
  );
}

function CommentSheet({
  post,
  onClose,
}: {
  post: FeedPost | null;
  onClose: () => void;
}): JSX.Element {
  const { store, persona, apply } = useMyrte();
  const [text, setText] = useState('');
  const [priv, setPriv] = useState(false);
  const live = post ? store.feedPosts.find((p) => p.id === post.id) : undefined;
  const me = store.profileOverrides[persona];
  return (
    <Sheet
      open={Boolean(post)}
      onClose={onClose}
      kicker={live?.authorName}
      title="Commentaires"
      footer={
        <button
          type="button"
          className="btn now"
          disabled={!text.trim()}
          onClick={() => {
            if (!live) return;
            apply(
              (s) =>
                addFeedComment(s, live.id, {
                  authorId: persona,
                  authorName: `${me.firstName} ${me.lastName.slice(0, 1)}.`,
                  text: text.trim(),
                  isPrivateForAuthor: priv,
                }),
              { toast: 'Commentaire envoyé.', event: 'post.commented' },
            );
            setText('');
          }}
        >
          Envoyer
        </button>
      }
    >
      <p className="h3">{live?.title}</p>
      <ul className="rows">
        {live?.comments.length ? (
          live.comments.map((c) => (
            <li key={c.id}>
              <span className="av">{initials(c.authorName)}</span>
              <span>
                <b>{c.authorName}</b>
                <small className="block">{c.text}</small>
              </span>
              {c.isPrivateForAuthor ? <span className="tag">Privé</span> : <span />}
            </li>
          ))
        ) : (
          <li>
            <span />
            <span className="muted">Pas encore de commentaire.</span>
            <span />
          </li>
        )}
      </ul>
      <label className="field">
        <span>Ton commentaire</span>
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={200}
        />
      </label>
      <Switch
        checked={priv}
        onChange={setPriv}
        title="Visible seulement par l’auteur"
        hint={
          store.commentPrivacy === 'cloisonne'
            ? 'Mode cloisonné : chacun ne voit que ses échanges'
            : 'Mode salon : le cercle voit la discussion'
        }
      />
    </Sheet>
  );
}

/* ---------- Défis ---------- */
function Challenges(): JSX.Element {
  const { store, persona, apply, emit, nm } = useMyrte();
  const bingo = computeBingoProgress(store.bingoCells);
  const coopList = useMemo(
    () =>
      INITIAL_COOP_CONTRIBUTIONS.map((c) =>
        c.memberId === persona
          ? {
              ...c,
              sessionsCount: c.sessionsCount + store.challengeCounters.extraCoopByPersona[persona],
            }
          : c,
      ),
    [persona, store.challengeCounters],
  );
  const coop = filterCoopGlobalVisibility(
    coopList,
    store.closeFriendIds.concat(['prisca', 'william', 'stephane', 'marie']),
    200,
  );
  const duelA = computeRelativeEffortPct(store.challengeCounters.axelEffortKm, 20, 'duel');
  const duelP = computeRelativeEffortPct(store.challengeCounters.priscaEffortKm, 40, 'duel');
  const teams = dispatchBalancedTeams(INITIAL_TEAM_PARTICIPANTS, 2);
  return (
    <div className="ch-grid">
      <section
        className="glass pad rv"
        style={{ ['--i' as string]: 2 }}
        aria-labelledby="coop"
        data-myrte-label="Défi coopératif"
      >
        <p className="kick">Défi communautaire · tous ensemble</p>
        <h2 className="h2" id="coop">
          200 séances en décembre
        </h2>
        <p className="big-pct num">{coop.collectivePct} %</p>
        <span className="track big" aria-hidden="true">
          <i style={{ width: `${Math.min(100, coop.collectivePct)}%` }} />
        </span>
        <p className="hint">
          {coop.totalSessions} séances, dont {coop.otherUsersSessions} par {coop.otherUsersCount}{' '}
          personnes hors de ton cercle. Chaque effort est plafonné à 110 % : personne ne porte le
          groupe seul.
        </p>
        <button
          type="button"
          className="btn soft"
          onClick={() => {
            apply((s) => addCoopStone(s, persona), {
              toast: 'Ta séance rejoint le défi.',
              event: 'challenge.action',
            });
          }}
        >
          <PlusIcon className="ic" size={16} /> Compter ma séance du jour
        </button>
      </section>
      <section
        className="glass pad rv"
        style={{ ['--i' as string]: 3 }}
        aria-labelledby="bingo"
        data-myrte-label="Bingo 5 cases"
      >
        <p className="kick">Bingo de la semaine · {bingo.completedCount}/5</p>
        <h2 className="h2" id="bingo">
          Varier, sans pression
        </h2>
        <ul className="bingo">
          {store.bingoCells.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="cell"
                aria-pressed={c.completed}
                onClick={() => {
                  apply((s) => toggleBingoCell(s, c.id));
                  emit('challenge.action');
                }}
              >
                <span className="mark st-done-if">
                  {c.completed ? <CheckIcon className="ic" size={16} /> : null}
                </span>
                <span>
                  <b>{c.label}</b>
                  <small>{c.hint}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section
        className="glass pad rv"
        style={{ ['--i' as string]: 4 }}
        aria-labelledby="duel"
        data-myrte-label="Duel relatif"
      >
        <p className="kick">Duel relatif · chacun contre son propre objectif</p>
        <h2 className="h2" id="duel">
          {nm('Axel et Prisca')}
        </h2>
        {[
          {
            n: nm('Axel'),
            r: duelA,
            d: `${store.challengeCounters.axelEffortKm} / 20 km`,
            who: 'axel' as const,
          },
          {
            n: nm('Prisca'),
            r: duelP,
            d: `${store.challengeCounters.priscaEffortKm} / 40 km`,
            who: 'prisca' as const,
          },
        ].map((x) => (
          <div key={x.n} className="duel">
            <span>
              <b>{x.n}</b> <small className="muted">{x.d}</small>
            </span>
            <span className="track" aria-hidden="true">
              <i style={{ width: `${(x.r.cappedPct / 115) * 100}%` }} />
            </span>
            <b className="num">{x.r.cappedPct} %</b>
            {x.who === persona ? (
              <button
                type="button"
                className="btn soft"
                onClick={() =>
                  apply((s) => incrementRelativeEffort(s, x.who, 2), { event: 'challenge.action' })
                }
              >
                +2 km
              </button>
            ) : (
              <span />
            )}
          </div>
        ))}
        <p className="hint">
          On compare des pourcentages d’objectif, pas des kilomètres. Plafond 115 %.
        </p>
      </section>
      <section
        className="glass pad rv"
        style={{ ['--i' as string]: 5 }}
        aria-labelledby="teams"
        data-myrte-label="Équipe contre équipe"
      >
        <p className="kick">Équipe contre équipe · équilibrées par rythme</p>
        <h2 className="h2" id="teams">
          Deux équipes de 3
        </h2>
        <div className="teams">
          {teams.map((t) => (
            <div key={t.teamId}>
              <b>{t.teamName}</b>
              <span className="num big-sm">{t.meanCappedPct} %</span>
              <small className="muted">
                {t.members.map((m) => m.name.split(' ')[0]).join(', ')}
              </small>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------- Sorties locales (ville + rayon, sans GPS) ---------- */
function Outings(): JSX.Element {
  const { store, persona, apply } = useMyrte();
  const me = store.profileOverrides[persona];
  const [city, setCity] = useState<LorraineCity>(
    (LORRAINE_CITIES as readonly string[]).includes(me.city)
      ? (me.city as LorraineCity)
      : 'Lunéville',
  );
  const [radius, setRadius] = useState(me.radiusKm || 15);
  const list = filterOutingsByCityAndRadius(
    [...LOCAL_OUTINGS_SEED, ...store.customOutings],
    city,
    radius,
  );
  return (
    <section
      className="glass pad rv outings"
      style={{ ['--i' as string]: 2 }}
      aria-labelledby="out"
      data-myrte-label="Sorties locales"
    >
      <h2 className="h2" id="out">
        Sorties près de chez toi
      </h2>
      <div className="field">
        <span>Ville</span>
        <ChoiceChips
          options={LORRAINE_CITIES.map((c) => ({ id: c, label: c }))}
          value={city}
          onChange={(v) => setCity((v as LorraineCity) ?? 'Lunéville')}
          label="Ville"
        />
      </div>
      <div className="field">
        <span>Rayon</span>
        <ChoiceChips
          options={[5, 10, 20, 40].map((r) => ({ id: String(r), label: `${r} km` }))}
          value={String(radius)}
          onChange={(v) => setRadius(Number(v ?? 15))}
          label="Rayon"
        />
        <small>Choisis ta ville à la main : Myrte n’utilise jamais ta position.</small>
      </div>
      <p className="filter" aria-live="polite">
        {list.length} sortie{list.length > 1 ? 's' : ''} à {radius} km de {city}
      </p>
      <ul className="rows">
        {list.map((o) => {
          const joined = store.joinedOutingIds.includes(o.id);
          return (
            <li key={o.id}>
              <span className="daychip">{o.dayLabel.slice(0, 3)}</span>
              <span>
                <b>{o.title}</b>
                <small className="muted block">
                  <MapPinIcon className="ic inline" size={13} /> {o.city}
                  {o.distanceFromCityKm ? ` · ${o.distanceFromCityKm} km` : ''} · {o.fixedTime} ·{' '}
                  {o.participantsCount + (joined ? 1 : 0)} inscrits
                </small>
              </span>
              <button
                type="button"
                className={`btn ${joined ? 'soft' : 'now'}`}
                aria-pressed={joined}
                onClick={() =>
                  joined
                    ? apply((s) => leaveOutingInRoutine(s, o.id), {
                        toast: 'Tu as quitté la sortie.',
                        undo: true,
                      })
                    : apply(
                        (s) => joinOutingInRoutine(s, persona, { ...o, socialContext: 'group' }),
                        { toast: 'Ajoutée à ta semaine-type.', undo: true, event: 'outing.joined' },
                      )
                }
              >
                {joined ? (
                  <>
                    <CheckIcon className="ic" size={16} /> Inscrit
                  </>
                ) : (
                  'Rejoindre'
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {list.length === 0 ? (
        <p className="empty">Aucune sortie dans ce rayon. Élargis à 40 km ?</p>
      ) : null}
    </section>
  );
}

/* ---------- Amis ---------- */
function Friends(): JSX.Element {
  const { store, persona, apply, toast, nm } = useMyrte();
  const members = [
    ...CIRCLE_MEMBERS.filter((m) => m.id !== persona && m.relation !== 'self'),
    ...store.acceptedExternalFriends,
  ].filter((m) => !store.removedFriendIds.includes(m.id) && !store.blockedMemberIds.includes(m.id));
  const incoming = store.friendRequests.filter((r) => r.direction === 'incoming');
  const invite = `myrte.app/invite/${store.profileOverrides[persona].firstName.toUpperCase()}-7K2`;
  return (
    <div className="friends-grid">
      {incoming.length ? (
        <section className="glass pad rv" style={{ ['--i' as string]: 2 }} aria-labelledby="req">
          <h2 className="h2" id="req">
            Demandes
          </h2>
          <ul className="rows">
            {incoming.map((r) => (
              <li key={r.id}>
                <span className="av">{initials(r.memberName)}</span>
                <span>
                  <b>{r.memberName}</b>
                  <small className="muted block">
                    {r.kind === 'close_friend'
                      ? 'Propose le lien Ami proche'
                      : 'Veut rejoindre ton cercle'}{' '}
                    · {r.mutualCount} amis en commun
                  </small>
                </span>
                <span className="pair">
                  <button
                    type="button"
                    className="btn soft"
                    onClick={() =>
                      apply((s) => declineFriendRequest(s, r.id), {
                        toast: 'Demande refusée.',
                        undo: true,
                      })
                    }
                  >
                    Refuser
                  </button>
                  <button
                    type="button"
                    className="btn now"
                    onClick={() =>
                      apply((s) => acceptFriendRequest(s, r.id), {
                        toast: `${r.memberName} rejoint ton cercle.`,
                        undo: true,
                        event: 'friend.accepted',
                      })
                    }
                  >
                    Accepter
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section
        className="glass pad rv"
        style={{ ['--i' as string]: 3 }}
        aria-labelledby="fr"
        data-myrte-label="Mes amis"
      >
        <h2 className="h2" id="fr">
          Mes amis · {members.length}
        </h2>
        <p className="hint">
          <StarIcon className="ic inline" size={14} /> Ami proche : lien réciproque, il reçoit tes
          coups de mou. Les deux doivent l’accepter.
        </p>
        <ul className="rows">
          {members.map((m) => {
            const close = store.closeFriendIds.includes(m.id);
            const pending = store.pendingCloseFriendIds.includes(m.id);
            return (
              <li key={m.id}>
                <span className="av">{initials(nm(m.name))}</span>
                <span>
                  <b>{nm(m.name)}</b>
                  <small className="muted block">
                    {m.city} · {m.sessionsPerWeek} séances par semaine
                  </small>
                </span>
                <button
                  type="button"
                  className={`chip${close ? ' star' : ''}`}
                  aria-pressed={close}
                  onClick={() => {
                    if (close)
                      apply((s) => toggleCloseFriendReciprocal(s, m.id, 'confirm_remove'), {
                        toast: `${nm(m.name)} n’est plus ami proche.`,
                        undo: true,
                      });
                    else if (pending)
                      apply((s) => toggleCloseFriendReciprocal(s, m.id, 'simulate_accept'), {
                        toast: `${nm(m.name)} a accepté (simulation).`,
                        event: 'friend.close',
                      });
                    else
                      apply((s) => toggleCloseFriendReciprocal(s, m.id, 'propose'), {
                        toast: `Proposition envoyée à ${nm(m.name)}.`,
                        undo: true,
                        event: 'friend.close',
                      });
                  }}
                >
                  <StarIcon className="ic" size={15} />
                  {close ? 'Ami proche' : pending ? 'En attente' : 'Proposer'}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="glass pad rv" style={{ ['--i' as string]: 4 }} aria-labelledby="inv">
        <h2 className="h2" id="inv">
          Inviter un proche
        </h2>
        <p className="lead">Ton lien pré-remplit une demande. Rien n’est activé sans son accord.</p>
        <p className="code">{invite}</p>
        <div className="qr-box">
          <QrCode text={`https://${invite}`} label="QR code de ton lien d’invitation" />
          <p className="small muted">
            Un proche à côté de toi ? Il scanne ce code avec l’appareil photo de son téléphone.
          </p>
        </div>
        <button
          type="button"
          className="btn soft"
          onClick={() => {
            void navigator.clipboard?.writeText(`https://${invite}`).catch(() => undefined);
            toast('Lien copié.');
          }}
        >
          <CopyIcon className="ic" size={16} /> Copier le lien
        </button>
      </section>
    </div>
  );
}

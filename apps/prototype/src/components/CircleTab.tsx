import { useState, type JSX } from 'react';
import {
  AwardIcon,
  Button,
  Card,
  CheckCircleIcon,
  CopyIcon,
  FlameIcon,
  HeartHandshakeIcon,
  LockIcon,
  MapPinIcon,
  MessageSquareIcon,
  PlusIcon,
  QrCodeIcon,
  SendIcon,
  ShieldCheckIcon,
  StarIcon,
  StatusBadge,
  ThumbsUpIcon,
  UsersIcon,
  ZapIcon,
} from '@myrte/ui';
import { CIRCLE_MEMBERS, type ActivePersonaId } from '../data/cercle-axel-seed';
import {
  INITIAL_BINGO_CELLS,
  INITIAL_COOP_CONTRIBUTIONS,
  INITIAL_FEED_POSTS,
  INITIAL_TEAM_PARTICIPANTS,
  LOCAL_OUTINGS_SEED,
  SOS_QUICK_BOOSTS,
  type FeedPost,
  type ReactionKind,
} from '../data/social-seed';
import {
  LORRAINE_CITIES,
  computeBingoProgress,
  computeConsistencyRelayScore,
  computeRelativeEffortPct,
  dispatchBalancedTeams,
  filterCoopGlobalVisibility,
  filterOutingsByCityAndRadius,
  type LorraineCity,
} from '../social/challenge-scoring';
import {
  joinOutingInRoutine,
  sendSosBoostToMember,
  type CommentPrivacyMode,
  type PrototypeStoreState,
} from '../state/prototype-store';

export interface CircleTabProps {
  personaId: ActivePersonaId;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
}

type CircleSubTab = 'feed' | 'challenges' | 'outings';

const QR_MATRIX: readonly string[] = [
  '1111101011111',
  '1000100110001',
  '1010101010101',
  '1000101110001',
  '1111101011111',
  '0000001100000',
  '1011011011011',
  '0000001001010',
  '1111100110110',
  '1000101010001',
  '1010101101101',
  '1000100010110',
  '1111101101011',
];

function renderStaticInviteQrSvg(): JSX.Element {
  return (
    <svg
      width="104"
      height="104"
      viewBox="0 0 13 13"
      role="img"
      aria-label="QR Code d'invitation Myrte pour rencontre en personne"
      className="proto-qr-svg"
    >
      <rect width="13" height="13" fill="#ffffff" />
      {QR_MATRIX.flatMap((row, r) =>
        row
          .split('')
          .map((cell, c) =>
            cell === '1' ? (
              <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#1b1826" />
            ) : null,
          ),
      )}
    </svg>
  );
}

export function CircleTab({ personaId, store, onUpdateStore }: CircleTabProps): JSX.Element {
  const [subTab, setSubTab] = useState<CircleSubTab>('feed');

  // Sub-tab 1 state: Feed, reactions & §10.3 comments visibility demo
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_FEED_POSTS);
  const [newPostOpen, setNewPostOpen] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostText, setNewPostText] = useState('');
  const [newPostVis, setNewPostVis] = useState<'friends' | 'close_friends'>('friends');
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [privateCommentFlags, setPrivateCommentFlags] = useState<Record<string, boolean>>({});
  const [commentViewer, setCommentViewer] = useState<'axel' | 'thomas'>('axel');

  // Sub-tab 2 state: 6 balanced challenges
  const [effortMode, setEffortMode] = useState<'coop' | 'duel'>('coop');
  const [axelEffortKm, setAxelEffortKm] = useState(21);
  const [priscaEffortKm, setPriscaEffortKm] = useState(44);
  const [bingoCells, setBingoCells] = useState(INITIAL_BINGO_CELLS);
  const [axelPullups, setAxelPullups] = useState(2);
  const [williamKm, setWilliamKm] = useState(8);
  const [teamFormat, setTeamFormat] = useState<'2v2' | '3v3'>('2v2');
  const [myCoopSessions, setMyCoopSessions] = useState(13);

  // Sub-tab 3 state: Outings + Friends
  const [selectedCity, setSelectedCity] = useState<LorraineCity>('Lunéville');
  const [radiusKm, setRadiusKm] = useState(15);
  const [friendSearch, setFriendSearch] = useState('');
  const [inviteCopied, setInviteCopied] = useState(false);

  const activeName =
    personaId === 'prisca' ? 'Prisca B.' : personaId === 'stephane' ? 'Stéphane G.' : 'Axel M.';

  const mutualFriendIds = CIRCLE_MEMBERS.filter((m) => m.relation !== 'self').map((m) => m.id);

  const handleToggleReaction = (postId: string, kind: ReactionKind): void => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const alreadySame = post.myReaction === kind;
        const nextReactions = { ...post.reactions };
        if (post.myReaction) {
          nextReactions[post.myReaction] = Math.max(0, nextReactions[post.myReaction] - 1);
        }
        if (!alreadySame) {
          nextReactions[kind] += 1;
        }
        return {
          ...post,
          reactions: nextReactions,
          ...(alreadySame ? {} : { myReaction: kind }),
        };
      }),
    );
    onUpdateStore({ ...store, socialInteractionsCount: store.socialInteractionsCount + 1 });
  };

  const handleAddComment = (postId: string): void => {
    const raw = commentInputs[postId]?.trim();
    if (!raw) return;
    const isPrivate = privateCommentFlags[postId] ?? false;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `com-${Date.now().toString(36)}`,
                  authorId: personaId,
                  authorName: activeName,
                  text: raw,
                  isPrivateForAuthor: isPrivate,
                },
              ],
            }
          : p,
      ),
    );
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    onUpdateStore({ ...store, socialInteractionsCount: store.socialInteractionsCount + 1 });
  };

  const handleCreatePost = (): void => {
    if (!newPostText.trim()) return;
    const created: FeedPost = {
      id: `post-${Date.now().toString(36)}`,
      authorId: personaId,
      authorName: activeName,
      authorBadge: newPostVis === 'close_friends' ? 'Amis proches ★' : 'Tous mes Amis',
      visibility: newPostVis,
      postKind: 'free',
      title: newPostTitle.trim() || 'Mot partagé dans le Cercle',
      summary: newPostText.trim(),
      timeLabel: 'À l’instant',
      reactions: { motivate: 0, solid: 0, adapted: 0, cap: 0 },
      comments: [],
    };
    setPosts((prev) => [created, ...prev]);
    setNewPostTitle('');
    setNewPostText('');
    setNewPostOpen(false);
    onUpdateStore({ ...store, socialInteractionsCount: store.socialInteractionsCount + 1 });
  };

  const axelRel = computeRelativeEffortPct(axelEffortKm, 25, effortMode);
  const priscaRel = computeRelativeEffortPct(priscaEffortKm, 50, effortMode);
  const relayScore = computeConsistencyRelayScore([
    { id: 'axel', name: 'Axel M. (4/sem.)', completedTokens: 3, totalTokens: 4 },
    { id: 'prisca', name: 'Prisca B. (3/sem.)', completedTokens: 2, totalTokens: 3 },
    { id: 'stephane', name: 'Stéphane G. (2/sem.)', completedTokens: 2, totalTokens: 2 },
  ]);
  const bingoSummary = computeBingoProgress(bingoCells);
  const poolSize = teamFormat === '2v2' ? 4 : 6;
  const balancedTeams = dispatchBalancedTeams(INITIAL_TEAM_PARTICIPANTS.slice(0, poolSize), 2);
  const coopFiltered = filterCoopGlobalVisibility(
    INITIAL_COOP_CONTRIBUTIONS.map((c) =>
      c.memberId === 'axel'
        ? {
            ...c,
            sessionsCount: myCoopSessions,
            effortPct: Math.round((myCoopSessions / 14) * 100),
          }
        : c,
    ),
    mutualFriendIds,
    200,
  );

  const visibleOutings = filterOutingsByCityAndRadius(LOCAL_OUTINGS_SEED, selectedCity, radiusKm);
  const visibleMembers = CIRCLE_MEMBERS.filter((m) => {
    if (m.relation === 'self') return false;
    const q = friendSearch.trim().toLowerCase();
    return !q || m.name.toLowerCase().includes(q) || m.city.toLowerCase().includes(q);
  });

  const handleToggleCloseFriend = (memberId: string): void => {
    const exists = store.closeFriendIds.includes(memberId);
    const next = exists
      ? store.closeFriendIds.filter((id) => id !== memberId)
      : [...store.closeFriendIds, memberId];
    onUpdateStore({ ...store, closeFriendIds: next });
  };

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 2 : Cercle & Défis">
      <div className="proto-page-head">
        <h1 className="proto-page-title">Mon Cercle &amp; Défis</h1>
        <p className="proto-page-subtitle">
          Hypothèse H2 · Soutien choisi entre proches (Prisca, Stéphane, Marie, William…) et défis
          équilibrés sans surenchère.
        </p>
      </div>

      {/* 3 Sous-onglets de l'Onglet 2 */}
      <div className="proto-segment" role="tablist" aria-label="Sous-sections Cercle et Défis">
        {(
          [
            ['feed', 'Fil & SOS Coup de mou'],
            ['challenges', '6 Défis équilibrés'],
            ['outings', 'Sorties locales & Amis'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            className={`proto-segment__btn ${subTab === id ? 'proto-segment__btn--active' : ''}`.trim()}
            data-myrte-screen="Onglet 2 : Cercle & Défis"
            data-myrte-type="tab"
            data-myrte-label={label}
            onClick={() => setSubTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ==================== SOUS-ONGLET 1 : FIL & SOS ==================== */}
      {subTab === 'feed' ? (
        <div className="proto-stack">
          {/* Signaux SOS Coup de mou */}
          {store.sosAlerts.map((sos) => (
            <Card
              key={sos.id}
              padding="md"
              variant={sos.boostedByMe ? 'subtle' : 'highlight'}
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="card"
              data-myrte-label={`SOS ${sos.senderName}`}
            >
              <div className="proto-inline-between">
                <StatusBadge
                  tone={sos.boostedByMe ? 'success' : 'danger'}
                  icon={<ZapIcon size={13} />}
                >
                  {sos.boostedByMe
                    ? 'Boost envoyé · Séance sauvée en Adapté'
                    : `SOS Coup de mou · ${sos.senderName}`}
                </StatusBadge>
                <span className="proto-history-meta">{sos.timeLabel}</span>
              </div>
              <p className="proto-card-title proto-mt-2">{sos.sessionTitle}</p>
              <p className="proto-card-text">« {sos.message} »</p>

              {sos.boostedByMe ? (
                <p className="proto-card-text proto-mt-2">
                  <strong>Votre boost :</strong> « {sos.boostReply} » → Séance adaptée validée (25
                  min EF).
                </p>
              ) : (
                <div className="proto-actions-stack proto-mt-2">
                  <span className="proto-field__label">Répondre en 1 clic pour soutenir :</span>
                  <div className="proto-chip-row">
                    {SOS_QUICK_BOOSTS.map((boost) => (
                      <button
                        key={boost}
                        type="button"
                        className="proto-chip"
                        onClick={() => onUpdateStore(sendSosBoostToMember(store, sos.id, boost))}
                      >
                        <HeartHandshakeIcon size={14} />
                        <span>{boost}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))}

          {/* Publier dans mon Cercle + Réglage démo §10.3 */}
          <Card padding="md" variant="subtle">
            <div className="proto-inline-between">
              <Button
                variant="primary"
                size="sm"
                icon={<PlusIcon size={15} />}
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="button"
                data-myrte-label="Publier dans mon Cercle"
                onClick={() => setNewPostOpen((p) => !p)}
              >
                Publier dans mon Cercle
              </Button>

              <div className="proto-actions-row">
                <span className="proto-history-meta">Mode commentaires (§10.3) :</span>
                {(
                  [
                    ['salon_convivial', 'Salon convivial'],
                    ['cloisonne', 'Cloisonné non-amis'],
                  ] as [CommentPrivacyMode, string][]
                ).map(([modeId, label]) => (
                  <button
                    key={modeId}
                    type="button"
                    className={`proto-chip ${store.commentPrivacy === modeId ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => onUpdateStore({ ...store, commentPrivacy: modeId })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {store.commentPrivacy === 'cloisonne' ? (
              <div className="proto-inline-between proto-mt-2">
                <span className="proto-card-text">
                  Simuler la vue de :{' '}
                  <strong>
                    {commentViewer === 'axel'
                      ? 'Axel (auteur)'
                      : 'Thomas P. (collègue, non-ami de Prisca)'}
                  </strong>
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCommentViewer((v) => (v === 'axel' ? 'thomas' : 'axel'))}
                >
                  Changer lecteur
                </Button>
              </div>
            ) : null}

            {newPostOpen ? (
              <div className="proto-stack proto-mt-3">
                <input
                  type="text"
                  className="proto-input"
                  placeholder="Titre court (ex. : Nouveau parcours autour du château)"
                  value={newPostTitle}
                  onChange={(e) => setNewPostTitle(e.target.value)}
                />
                <textarea
                  rows={2}
                  className="proto-textarea"
                  placeholder="Partagez un conseil, une photo ou proposez une sortie..."
                  value={newPostText}
                  onChange={(e) => setNewPostText(e.target.value)}
                />
                <div className="proto-inline-between">
                  <select
                    aria-label="Visibilité de la publication"
                    className="proto-select"
                    value={newPostVis}
                    onChange={(e) => setNewPostVis(e.target.value as 'friends' | 'close_friends')}
                  >
                    <option value="friends">Tous mes Amis</option>
                    <option value="close_friends">Amis proches ★ uniquement</option>
                  </select>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<SendIcon size={14} />}
                    onClick={handleCreatePost}
                  >
                    Publier
                  </Button>
                </div>
              </div>
            ) : null}
          </Card>

          {/* Fil des publications */}
          {posts.map((post) => {
            const visibleComments = post.comments.filter((c) => {
              if (
                c.isPrivateForAuthor &&
                commentViewer !== 'axel' &&
                post.authorId !== commentViewer
              ) {
                return false;
              }
              if (
                store.commentPrivacy === 'cloisonne' &&
                commentViewer === 'thomas' &&
                c.authorId === 'prisca'
              ) {
                return false;
              }
              return true;
            });

            return (
              <Card
                key={post.id}
                padding="md"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="card"
                data-myrte-label={`Post ${post.authorName}`}
              >
                <div className="proto-inline-between">
                  <div className="proto-inline-label">
                    <strong>{post.authorName}</strong>
                    <StatusBadge tone="brand">{post.authorBadge}</StatusBadge>
                  </div>
                  <span className="proto-history-meta">{post.timeLabel}</span>
                </div>

                <h3 className="proto-card-title proto-mt-2">{post.title}</h3>
                <p className="proto-card-text">{post.summary}</p>

                <div className="proto-chip-row proto-mt-3">
                  {(
                    [
                      ['motivate', 'Ça me motive', <FlameIcon key="f" size={14} />],
                      ['solid', 'Solide régularité', <ShieldCheckIcon key="s" size={14} />],
                      ['adapted', 'Bien joué d’avoir adapté', <ThumbsUpIcon key="t" size={14} />],
                      ['cap', 'Cap franchi', <AwardIcon key="a" size={14} />],
                    ] as const
                  ).map(([kind, label, icon]) => (
                    <button
                      key={kind}
                      type="button"
                      className={`proto-chip ${post.myReaction === kind ? 'proto-chip--active' : ''}`.trim()}
                      onClick={() => handleToggleReaction(post.id, kind)}
                    >
                      {icon}
                      <span>
                        {label} ({post.reactions[kind]})
                      </span>
                    </button>
                  ))}
                </div>

                {visibleComments.length > 0 ? (
                  <div className="proto-comments-box proto-mt-3">
                    {visibleComments.map((comment) => (
                      <div key={comment.id} className="proto-comment-item">
                        <div className="proto-inline-label">
                          <strong>{comment.authorName}</strong>
                          {comment.isPrivateForAuthor ? (
                            <StatusBadge tone="info" icon={<LockIcon size={11} />}>
                              Privé pour l’auteur
                            </StatusBadge>
                          ) : null}
                        </div>
                        <div className="proto-card-text">{comment.text}</div>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="proto-comment-form proto-mt-2">
                  <div className="proto-actions-row">
                    <input
                      type="text"
                      className="proto-input"
                      placeholder="Ajouter un encouragement..."
                      aria-label={`Commentaire sur ${post.title}`}
                      value={commentInputs[post.id] ?? ''}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<MessageSquareIcon size={14} />}
                      onClick={() => handleAddComment(post.id)}
                    >
                      Envoyer
                    </Button>
                  </div>
                  <label className="proto-checkbox-row proto-mt-2">
                    <input
                      type="checkbox"
                      checked={privateCommentFlags[post.id] ?? false}
                      onChange={(e) =>
                        setPrivateCommentFlags((prev) => ({
                          ...prev,
                          [post.id]: e.target.checked,
                        }))
                      }
                    />
                    <span>Commentaire privé pour {post.authorName} uniquement (cadenas §10.3)</span>
                  </label>
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* ==================== SOUS-ONGLET 2 : 6 DÉFIS ÉQUILIBRÉS ==================== */}
      {subTab === 'challenges' ? (
        <div className="proto-stack">
          {/* Défi 1 : Effort Relatif Pondéré */}
          <Card
            padding="md"
            data-myrte-screen="Onglet 2 : Cercle & Défis"
            data-myrte-type="challenge"
            data-myrte-label="Défi 1 Effort Relatif Pondéré"
          >
            <div className="proto-inline-between">
              <StatusBadge tone="brand">1 · Effort Relatif Pondéré</StatusBadge>
              <div className="proto-chip-row">
                <button
                  type="button"
                  className={`proto-chip ${effortMode === 'coop' ? 'proto-chip--active' : ''}`.trim()}
                  onClick={() => setEffortMode('coop')}
                >
                  Cagnotte (110 % max)
                </button>
                <button
                  type="button"
                  className={`proto-chip ${effortMode === 'duel' ? 'proto-chip--active' : ''}`.trim()}
                  onClick={() => setEffortMode('duel')}
                >
                  Duel relatif (115 % max)
                </button>
              </div>
            </div>
            <h2 className="proto-card-title proto-mt-2">
              Normalisation par contrat personnel (25 km vs 50 km)
            </h2>
            <p className="proto-card-text">
              2 km de Prisca (contrat 50 km) = 1 km d’Axel (contrat 25 km) = 4 % chacun. Plafond{' '}
              {effortMode === 'coop' ? '110 %' : '115 % (Zone Verte)'} anti-surenchère.
            </p>

            <div className="proto-stack proto-mt-3">
              <div>
                <div className="proto-inline-between proto-card-text myrte-tabular">
                  <span>
                    Axel : {axelEffortKm} / 25 km (brut {axelRel.rawPct} %)
                  </span>
                  <strong>Score retenu : {axelRel.cappedPct} %</strong>
                </div>
                <div className="proto-progress-track proto-mt-2">
                  <div
                    className="proto-progress-fill"
                    style={{ width: `${Math.min(100, axelRel.cappedPct)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="proto-inline-between proto-card-text myrte-tabular">
                  <span>
                    Prisca : {priscaEffortKm} / 50 km (brut {priscaRel.rawPct} %)
                  </span>
                  <strong>Score retenu : {priscaRel.cappedPct} %</strong>
                </div>
                <div className="proto-progress-track proto-mt-2">
                  <div
                    className="proto-progress-fill"
                    style={{ width: `${Math.min(100, priscaRel.cappedPct)}%` }}
                  />
                </div>
              </div>

              <div className="proto-actions-row">
                <Button variant="secondary" size="sm" onClick={() => setAxelEffortKm((k) => k + 4)}>
                  +4 km Axel
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPriscaEffortKm((k) => k + 8)}
                >
                  +8 km Prisca
                </Button>
              </div>
            </div>
          </Card>

          <div className="proto-grid proto-grid--2">
            {/* Défi 2 : Relais de Constance */}
            <Card
              padding="md"
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="challenge"
              data-myrte-label="Défi 2 Relais de Constance"
            >
              <StatusBadge tone="success">2 · Relais de Constance</StatusBadge>
              <h3 className="proto-card-title proto-mt-2">
                Score équipe : {relayScore.averagePct} % des jetons
              </h3>
              <p className="proto-card-text">
                2 séances chez un débutant valent autant que 4 chez un confirmé.
              </p>
              <ul className="proto-clean-list proto-mt-2 myrte-tabular">
                {relayScore.memberPcts.map((m) => (
                  <li key={m.id} className="proto-inline-between">
                    <span>{m.name}</span>
                    <strong>{m.pct} %</strong>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Défi 4 : Caps Croisés */}
            <Card
              padding="md"
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="challenge"
              data-myrte-label="Défi 4 Caps Croisés"
            >
              <StatusBadge tone="warning">4 · Caps Croisés</StatusBadge>
              <h3 className="proto-card-title proto-mt-2">Chacun son cap, même échéance</h3>
              <div className="proto-stack proto-mt-2 myrte-tabular">
                <div>
                  <div className="proto-inline-between proto-card-text">
                    <span>Axel : passer 3 tractions</span>
                    <strong>
                      {axelPullups} / 3 ({Math.min(100, Math.round((axelPullups / 3) * 100))} %)
                    </strong>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setAxelPullups((v) => Math.min(3, v + 1))}
                  >
                    +1 traction
                  </Button>
                </div>
                <div>
                  <div className="proto-inline-between proto-card-text">
                    <span>William : courir 10 km</span>
                    <strong>
                      {williamKm} / 10 km ({Math.min(100, williamKm * 10)} %)
                    </strong>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setWilliamKm((v) => Math.min(10, v + 1))}
                  >
                    +1 km William
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          {/* Défi 3 : Bingo 5 cases */}
          <Card
            padding="md"
            data-myrte-screen="Onglet 2 : Cercle & Défis"
            data-myrte-type="challenge"
            data-myrte-label="Défi 3 Bingo 5 cases"
          >
            <div className="proto-inline-between">
              <StatusBadge tone="brand">
                3 · Bingo d’Équilibre Configurable ({bingoSummary.completedCount}/
                {bingoSummary.totalCount})
              </StatusBadge>
              <strong className="myrte-tabular">{bingoSummary.pct} %</strong>
            </div>
            <p className="proto-card-text proto-mt-2">
              5 dimensions cumulables (max 2 cases par séance) : même à 2 séances/sem., le 5/5 est
              atteignable sans imposer de fractionné.
            </p>
            <div className="proto-stack proto-mt-2">
              {bingoCells.map((cell) => (
                <button
                  key={cell.id}
                  type="button"
                  className={`proto-goal-pick ${cell.completed ? 'proto-goal-pick--active' : ''}`.trim()}
                  onClick={() =>
                    setBingoCells((prev) =>
                      prev.map((c) => (c.id === cell.id ? { ...c, completed: !c.completed } : c)),
                    )
                  }
                >
                  <div>
                    <strong>{cell.label}</strong>
                    <div className="proto-history-meta">{cell.hint}</div>
                  </div>
                  <StatusBadge tone={cell.completed ? 'success' : 'neutral'}>
                    {cell.completed ? 'Validée' : 'À cocher'}
                  </StatusBadge>
                </button>
              ))}
            </div>
          </Card>

          <div className="proto-grid proto-grid--2">
            {/* Défi 5 : Équipe vs Équipe */}
            <Card
              padding="md"
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="challenge"
              data-myrte-label="Défi 5 Équipe vs Équipe"
            >
              <div className="proto-inline-between">
                <StatusBadge tone="info">5 · Équipe vs Équipe équilibré</StatusBadge>
                <div className="proto-chip-row">
                  <button
                    type="button"
                    className={`proto-chip ${teamFormat === '2v2' ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setTeamFormat('2v2')}
                  >
                    2v2
                  </button>
                  <button
                    type="button"
                    className={`proto-chip ${teamFormat === '3v3' ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setTeamFormat('3v3')}
                  >
                    3v3
                  </button>
                </div>
              </div>
              <p className="proto-card-text proto-mt-2">
                Dispatching automatique équilibrant rythmes et affinités (plafond 115 %).
              </p>
              <div className="proto-stack proto-mt-2">
                {balancedTeams.map((team) => (
                  <div key={team.teamId} className="proto-team-box">
                    <div className="proto-inline-between">
                      <strong>{team.teamName}</strong>
                      <StatusBadge tone="brand">{team.meanCappedPct} %</StatusBadge>
                    </div>
                    <div className="proto-history-meta">
                      {team.members.map((m) => `${m.name} (${m.rhythmSessions}/sem.)`).join(' · ')}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Défi 6 : Pierre à l'édifice */}
            <Card
              padding="md"
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="challenge"
              data-myrte-label="Défi 6 Pierre à l'édifice"
            >
              <div className="proto-inline-between">
                <StatusBadge tone="brand">6 · Défi Coopératif « Pierre à l’édifice »</StatusBadge>
                <strong className="myrte-tabular">
                  {coopFiltered.totalSessions} / {coopFiltered.targetSessions} séances
                </strong>
              </div>
              <div className="proto-progress-track proto-mt-2">
                <div
                  className="proto-progress-fill"
                  style={{ width: `${Math.min(100, coopFiltered.collectivePct)}%` }}
                />
              </div>
              <p className="proto-card-text proto-mt-2">
                Confidentialité mutuelle : détail nominatif limité à vos Amis, jauge anonyme pour le
                reste ({coopFiltered.otherUsersSessions} séances anonymes).
              </p>
              <ul className="proto-clean-list proto-mt-2 myrte-tabular">
                {coopFiltered.mutualFriendsBreakdown.map((f) => (
                  <li key={f.memberId} className="proto-inline-between">
                    <span>{f.name}</span>
                    <span>
                      {f.sessionsCount} séances ({f.cappedPct} % pl. 110 %)
                    </span>
                  </li>
                ))}
              </ul>
              <div className="proto-actions-row proto-mt-2">
                <Button variant="primary" size="sm" onClick={() => setMyCoopSessions((s) => s + 1)}>
                  Ajouter ma pierre (+1 séance)
                </Button>
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {/* ==================== SOUS-ONGLET 3 : SORTIES LOCALES & AMIS ==================== */}
      {subTab === 'outings' ? (
        <div className="proto-stack">
          {/* Sorties locales par ville et rayon SANS GPS */}
          <Card
            padding="md"
            data-myrte-screen="Onglet 2 : Cercle & Défis"
            data-myrte-type="card"
            data-myrte-label="Sorties locales sans GPS"
          >
            <div className="proto-inline-between">
              <div className="proto-inline-label">
                <MapPinIcon size={18} />
                <h2 className="proto-card-title">
                  Sorties locales par ville &amp; rayon (Zéro GPS)
                </h2>
              </div>
              <StatusBadge tone="success">Privacy by Design</StatusBadge>
            </div>

            <div className="proto-grid proto-grid--2 proto-mt-2">
              <div className="proto-field">
                <label htmlFor="outing-city" className="proto-field__label">
                  Ville choisie manuellement
                </label>
                <select
                  id="outing-city"
                  className="proto-input"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value as LorraineCity)}
                >
                  {LORRAINE_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
              <div className="proto-field">
                <label htmlFor="outing-radius" className="proto-field__label">
                  Rayon autour de {selectedCity} : {radiusKm} km
                </label>
                <input
                  id="outing-radius"
                  type="range"
                  min={5}
                  max={50}
                  step={5}
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="proto-stack proto-mt-3">
              {visibleOutings.length === 0 ? (
                <p className="proto-card-text">
                  Aucune sortie dans ce périmètre. Élargissez le rayon à 25–35 km !
                </p>
              ) : (
                visibleOutings.map((outing) => {
                  const joined = store.joinedOutingIds.includes(outing.id);
                  return (
                    <Card key={outing.id} padding="sm" variant="subtle">
                      <div className="proto-inline-between">
                        <div>
                          <div className="proto-inline-label">
                            <strong>{outing.title}</strong>
                            <StatusBadge tone="info">
                              {outing.city} ({outing.distanceFromCityKm} km)
                            </StatusBadge>
                          </div>
                          <div className="proto-history-meta">
                            {outing.dayLabel} · {outing.fixedTime} · {outing.minutes} min (
                            {outing.km} km) · Organisé par {outing.organizer} ·{' '}
                            {outing.participantsCount} inscrits
                          </div>
                        </div>
                        <Button
                          variant={joined ? 'secondary' : 'primary'}
                          size="sm"
                          icon={joined ? <CheckCircleIcon size={15} /> : <PlusIcon size={15} />}
                          disabled={joined}
                          onClick={() =>
                            onUpdateStore(
                              joinOutingInRoutine(store, personaId, {
                                id: outing.id,
                                title: outing.title,
                                dayLabel: outing.dayLabel,
                                fixedTime: outing.fixedTime,
                                sportId: outing.sportId,
                                sportLabel: outing.sportLabel,
                                minutes: outing.minutes,
                                km: outing.km,
                                socialContext: 'group',
                              }),
                            )
                          }
                        >
                          {joined ? 'Ajoutée à ma Semaine-Type' : 'Je participe'}
                        </Button>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </Card>

          {/* Invitation directe & QR Code + Amis proches ★ */}
          <div className="proto-grid proto-grid--2">
            <Card
              padding="md"
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="card"
              data-myrte-label="Invitation et QR Code"
            >
              <div className="proto-inline-label">
                <QrCodeIcon size={18} />
                <h3 className="proto-card-title">Inviter un proche (Demande pré-remplie)</h3>
              </div>
              <div className="proto-qr-wrap proto-mt-2">
                {renderStaticInviteQrSvg()}
                <div>
                  <p className="proto-card-text">
                    Aucun lien Ami n’est activé sans acceptation positive de l’invité (§8.3).
                  </p>
                  <div className="proto-actions-row proto-mt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={inviteCopied ? <CheckCircleIcon size={14} /> : <CopyIcon size={14} />}
                      onClick={() => {
                        if (typeof navigator !== 'undefined' && 'clipboard' in navigator) {
                          void navigator.clipboard.writeText(
                            'https://myrte.app/invite/axel-cercle',
                          );
                        }
                        setInviteCopied(true);
                      }}
                    >
                      {inviteCopied ? 'Lien copié !' : 'Copier lien d’invitation'}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            <Card
              padding="md"
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="card"
              data-myrte-label="Gestion Amis et Amis proches"
            >
              <div className="proto-inline-label">
                <UsersIcon size={18} />
                <h3 className="proto-card-title">
                  Amis &amp; Cercle rapproché ★ ({visibleMembers.length})
                </h3>
              </div>
              <input
                type="search"
                className="proto-input proto-mt-2"
                placeholder="Rechercher par prénom ou ville (Lunéville, Nancy)..."
                aria-label="Rechercher un ami par prénom ou ville"
                value={friendSearch}
                onChange={(e) => setFriendSearch(e.target.value)}
              />
              <p className="proto-history-meta proto-mt-2">
                Règle symétrique (§5.1) : retirer l’étoile Ami proche ★ fait repasser les deux
                personnes en simples Amis.
              </p>
              <div className="proto-friends-scroll proto-mt-2">
                {visibleMembers.map((member) => {
                  const isClose = store.closeFriendIds.includes(member.id);
                  return (
                    <div key={member.id} className="proto-friend-row">
                      <div>
                        <strong>{member.name}</strong> ·{' '}
                        <span className="proto-history-meta">
                          {member.city} (
                          {member.group === 'collegues' ? 'Collègue' : 'Famille / Proche'})
                        </span>
                      </div>
                      <Button
                        variant={isClose ? 'primary' : 'secondary'}
                        size="sm"
                        icon={<StarIcon size={13} />}
                        onClick={() => handleToggleCloseFriend(member.id)}
                      >
                        {isClose ? 'Ami proche ★' : 'Ami'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}

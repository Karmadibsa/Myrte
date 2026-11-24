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
  INITIAL_COOP_CONTRIBUTIONS,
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
  addCoopStone,
  addFeedComment,
  addFeedPost,
  incrementAxelPullups,
  incrementRelativeEffort,
  incrementWilliamCap,
  joinOutingInRoutine,
  sendSosBoostToMember,
  toggleBingoCell,
  toggleFeedReaction,
  type CommentPrivacyMode,
  type PrototypeStoreState,
} from '../state/prototype-store';

export interface CircleTabProps {
  personaId: ActivePersonaId;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
}

type CircleSubTab = 'feed' | 'challenges' | 'outings';
type AvatarTone = 'violet' | 'sage' | 'amber' | 'slate';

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

const AVATAR_TONES: readonly AvatarTone[] = ['violet', 'sage', 'amber', 'slate'];

function getInitials(name: string): string {
  const tokens = name.replaceAll('.', '').trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 'MY';
  if (tokens.length === 1) return tokens[0]!.slice(0, 2).toUpperCase();
  return `${tokens[0]![0] ?? ''}${tokens[1]![0] ?? ''}`.toUpperCase();
}

function getAvatarTone(seed: string): AvatarTone {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 97;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length] ?? 'violet';
}

function cleanBadgeText(raw: string): string {
  return raw
    .replaceAll('★', '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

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
              <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#13111c" />
            ) : null,
          ),
      )}
    </svg>
  );
}

export function CircleTab({ personaId, store, onUpdateStore }: CircleTabProps): JSX.Element {
  const [subTab, setSubTab] = useState<CircleSubTab>('feed');

  const [newPostOpen, setNewPostOpen] = useState(false);
  const [privacyPanelOpen, setPrivacyPanelOpen] = useState(false);
  const [challengeSimOpen, setChallengeSimOpen] = useState(false);
  const [capSimOpen, setCapSimOpen] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostText, setNewPostText] = useState('');
  const [newPostVis, setNewPostVis] = useState<'friends' | 'close_friends'>('friends');
  const [openCommentBoxes, setOpenCommentBoxes] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [privateCommentFlags, setPrivateCommentFlags] = useState<Record<string, boolean>>({});
  const [commentViewer, setCommentViewer] = useState<'axel' | 'thomas'>('axel');

  const [effortMode, setEffortMode] = useState<'coop' | 'duel'>('coop');
  const [teamFormat, setTeamFormat] = useState<'2v2' | '3v3'>('2v2');

  const [selectedCity, setSelectedCity] = useState<LorraineCity>('Lunéville');
  const [radiusKm, setRadiusKm] = useState(15);
  const [friendSearch, setFriendSearch] = useState('');
  const [inviteCopied, setInviteCopied] = useState(false);

  const activeName =
    personaId === 'prisca' ? 'Prisca B.' : personaId === 'stephane' ? 'Stéphane G.' : 'Axel M.';

  const mutualFriendIds = CIRCLE_MEMBERS.filter((m) => m.relation !== 'self').map((m) => m.id);

  const handleToggleReaction = (postId: string, kind: ReactionKind): void => {
    onUpdateStore(toggleFeedReaction(store, postId, kind));
  };

  const handleAddComment = (postId: string): void => {
    const raw = commentInputs[postId]?.trim();
    if (!raw) return;
    const isPrivate = privateCommentFlags[postId] ?? false;
    onUpdateStore(
      addFeedComment(store, postId, {
        authorId: personaId,
        authorName: activeName,
        text: raw,
        isPrivateForAuthor: isPrivate,
      }),
    );
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    setOpenCommentBoxes((prev) => ({ ...prev, [postId]: false }));
  };

  const handleCreatePost = (): void => {
    if (!newPostText.trim()) return;
    const created: FeedPost = {
      id: `post-${Date.now().toString(36)}`,
      authorId: personaId,
      authorName: activeName,
      authorBadge: newPostVis === 'close_friends' ? 'Amis proches' : 'Tous mes Amis',
      visibility: newPostVis,
      postKind: 'free',
      title: newPostTitle.trim() || 'Mot partagé dans le Cercle',
      summary: newPostText.trim(),
      timeLabel: 'À l’instant',
      reactions: { motivate: 0, solid: 0, adapted: 0, cap: 0 },
      comments: [],
    };
    onUpdateStore(addFeedPost(store, created));
    setNewPostTitle('');
    setNewPostText('');
    setNewPostOpen(false);
  };

  const { axelEffortKm, priscaEffortKm, williamKm, extraCoopByPersona } = store.challengeCounters;
  const axelPullups = store.goals.find((g) => g.id === 'goal-axel-pullups')?.currentValue ?? 2;

  const doneCountForPersona = store.sessions.filter(
    (s) =>
      s.personaId === personaId &&
      (s.status === 'completed_as_planned' ||
        s.status === 'completed_plus' ||
        s.status === 'completed_adapted'),
  ).length;
  const myCoopSessions = doneCountForPersona + (extraCoopByPersona[personaId] ?? 0);

  const axelRel = computeRelativeEffortPct(axelEffortKm, 25, effortMode);
  const priscaRel = computeRelativeEffortPct(priscaEffortKm, 50, effortMode);
  const relayScore = computeConsistencyRelayScore([
    { id: 'axel', name: 'Axel M. (4/sem.)', completedTokens: 3, totalTokens: 4 },
    { id: 'prisca', name: 'Prisca B. (3/sem.)', completedTokens: 2, totalTokens: 3 },
    { id: 'stephane', name: 'Stéphane G. (2/sem.)', completedTokens: 2, totalTokens: 2 },
  ]);
  const bingoSummary = computeBingoProgress(store.bingoCells);
  const poolSize = teamFormat === '2v2' ? 4 : 6;
  const balancedTeams = dispatchBalancedTeams(INITIAL_TEAM_PARTICIPANTS.slice(0, poolSize), 2);
  const coopFiltered = filterCoopGlobalVisibility(
    INITIAL_COOP_CONTRIBUTIONS.map((c) =>
      c.memberId === personaId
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

  const pendingSos = store.sosAlerts.filter((sos) => !sos.boostedByMe);
  const boostedSos = store.sosAlerts.filter((sos) => sos.boostedByMe);

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 2 : Cercle & Défis">
      <div className="proto-page-head">
        <h1 className="proto-page-title">Cercle &amp; Défis</h1>
        <p className="proto-page-subtitle">
          Soutien bienveillant entre proches et défis calibrés à votre propre rythme.
        </p>
      </div>

      <div className="proto-segment" role="tablist" aria-label="Sous-sections Cercle et Défis">
        {(
          [
            ['feed', 'Fil'],
            ['challenges', 'Défis'],
            ['outings', 'Sorties & Amis'],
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

      <div key={subTab} className="proto-view-pane">
        {subTab === 'feed' ? (
          <div className="proto-stack">
            {pendingSos.map((sos) => (
              <Card
                key={sos.id}
                padding="md"
                variant="highlight"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="card"
                data-myrte-label={`SOS ${sos.senderName}`}
              >
                <div className="proto-inline-between">
                  <div className="proto-inline-label">
                    <span
                      className={`proto-avatar proto-avatar--${getAvatarTone(sos.senderName)}`}
                      aria-hidden="true"
                    >
                      {getInitials(sos.senderName)}
                    </span>
                    <div>
                      <strong>{sos.senderName}</strong>
                      <div className="proto-history-meta">{sos.timeLabel}</div>
                    </div>
                  </div>
                  <StatusBadge tone="danger" icon={<ZapIcon size={13} />}>
                    Coup de mou
                  </StatusBadge>
                </div>

                <p className="proto-card-title proto-mt-2">{sos.sessionTitle}</p>
                <p className="proto-card-text">« {sos.message} »</p>

                <div className="proto-actions-stack proto-mt-3">
                  <span className="proto-field__label">Envoyer un mot d’élan :</span>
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
              </Card>
            ))}

            {boostedSos.length > 0 ? (
              <div className="proto-list-group" aria-label="Soutiens envoyés">
                {boostedSos.map((sos) => (
                  <div key={sos.id} className="proto-list-row">
                    <div className="proto-inline-label">
                      <CheckCircleIcon size={16} />
                      <span className="proto-card-text">
                        <strong>{sos.senderName}</strong> · « {sos.boostReply} »
                      </span>
                    </div>
                    <StatusBadge tone="success">Séance sauvée</StatusBadge>
                  </div>
                ))}
              </div>
            ) : null}

            <Card padding="sm" variant="subtle">
              <div className="proto-inline-between">
                <Button
                  variant="primary"
                  size="sm"
                  icon={<PlusIcon size={15} />}
                  aria-expanded={newPostOpen}
                  data-myrte-screen="Onglet 2 : Cercle & Défis"
                  data-myrte-type="button"
                  data-myrte-label="Publier dans mon Cercle"
                  onClick={() => setNewPostOpen((p) => !p)}
                >
                  Partager un mot
                </Button>

                <button
                  type="button"
                  className={`proto-icon-btn proto-icon-btn--quiet ${privacyPanelOpen ? 'proto-link-action--active' : ''}`.trim()}
                  aria-expanded={privacyPanelOpen}
                  aria-label="Confidentialité des échanges"
                  title="Confidentialité des échanges"
                  onClick={() => setPrivacyPanelOpen((p) => !p)}
                >
                  <LockIcon size={15} />
                </button>
              </div>

              <div
                className={`proto-collapse ${privacyPanelOpen ? 'proto-collapse--open' : ''}`.trim()}
                aria-hidden={!privacyPanelOpen}
              >
                <div className="proto-collapse__inner">
                  <div className="proto-drawer proto-mt-3">
                    <span className="proto-field__label">
                      Visibilité des réponses entre personnes ne se connaissant pas :
                    </span>
                    <div className="proto-chip-row">
                      {(
                        [
                          ['salon_convivial', 'Salon convivial'],
                          ['cloisonne', 'Cloisonné entre non-amis'],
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

                    {store.commentPrivacy === 'cloisonne' ? (
                      <div className="proto-inline-between">
                        <span className="proto-card-text">
                          Aperçu en tant que :{' '}
                          <strong>
                            {commentViewer === 'axel'
                              ? 'Axel (auteur)'
                              : 'Thomas P. (collègue, non-ami de Prisca)'}
                          </strong>
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setCommentViewer((v) => (v === 'axel' ? 'thomas' : 'axel'))
                          }
                        >
                          Changer l’aperçu
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div
                className={`proto-collapse ${newPostOpen ? 'proto-collapse--open' : ''}`.trim()}
                aria-hidden={!newPostOpen}
              >
                <div className="proto-collapse__inner">
                  <div className="proto-stack proto-mt-3">
                    <input
                      type="text"
                      className="proto-input"
                      placeholder="Titre court (ex. Nouveau parcours autour du château)"
                      value={newPostTitle}
                      onChange={(e) => setNewPostTitle(e.target.value)}
                    />
                    <textarea
                      rows={2}
                      className="proto-textarea"
                      placeholder="Partagez un repère, une photo ou proposez une sortie..."
                      value={newPostText}
                      onChange={(e) => setNewPostText(e.target.value)}
                    />
                    <div className="proto-inline-between">
                      <select
                        aria-label="Visibilité de la publication"
                        className="proto-select"
                        value={newPostVis}
                        onChange={(e) =>
                          setNewPostVis(e.target.value as 'friends' | 'close_friends')
                        }
                      >
                        <option value="friends">Tous mes Amis</option>
                        <option value="close_friends">Amis proches uniquement</option>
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
                </div>
              </div>
            </Card>

            {store.feedPosts.map((post) => {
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
              const commentOpen = openCommentBoxes[post.id] ?? false;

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
                      <span
                        className={`proto-avatar proto-avatar--${getAvatarTone(post.authorName)}`}
                        aria-hidden="true"
                      >
                        {getInitials(post.authorName)}
                      </span>
                      <div>
                        <strong>{post.authorName}</strong>
                        <div className="proto-history-meta">{post.timeLabel}</div>
                      </div>
                    </div>
                    <StatusBadge tone="neutral">{cleanBadgeText(post.authorBadge)}</StatusBadge>
                  </div>

                  <h2 className="proto-card-title proto-mt-3">{post.title}</h2>
                  <p className="proto-card-text">{post.summary}</p>

                  <div className="proto-post-footer">
                    <div className="proto-chip-row">
                      {(
                        [
                          ['motivate', 'Encourageant', <FlameIcon key="f" size={14} />],
                          ['solid', 'Régulier', <ShieldCheckIcon key="s" size={14} />],
                          ['adapted', 'Bien adapté', <ThumbsUpIcon key="t" size={14} />],
                          ['cap', 'Cap franchi', <AwardIcon key="a" size={14} />],
                        ] as const
                      ).map(([kind, label, icon]) => (
                        <button
                          key={kind}
                          type="button"
                          className={`proto-chip proto-chip--compact ${post.myReaction === kind ? 'proto-chip--active' : ''}`.trim()}
                          onClick={() => handleToggleReaction(post.id, kind)}
                        >
                          {icon}
                          <span>
                            {label} ({post.reactions[kind]})
                          </span>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      className={`proto-link-action ${commentOpen ? 'proto-link-action--active' : ''}`.trim()}
                      aria-expanded={commentOpen}
                      onClick={() =>
                        setOpenCommentBoxes((prev) => ({ ...prev, [post.id]: !commentOpen }))
                      }
                    >
                      <MessageSquareIcon size={14} />
                      <span>
                        Commenter{visibleComments.length > 0 ? ` (${visibleComments.length})` : ''}
                      </span>
                    </button>
                  </div>

                  {visibleComments.length > 0 ? (
                    <div className="proto-comments-box proto-mt-3">
                      {visibleComments.map((comment) => (
                        <div key={comment.id} className="proto-comment-item">
                          <div className="proto-inline-between">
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

                  <div
                    className={`proto-collapse ${commentOpen ? 'proto-collapse--open' : ''}`.trim()}
                    aria-hidden={!commentOpen}
                  >
                    <div className="proto-collapse__inner">
                      <div className="proto-stack proto-mt-3">
                        <div className="proto-actions-row">
                          <input
                            type="text"
                            className="proto-input"
                            placeholder="Ajouter un encouragement..."
                            aria-label={`Commentaire sur ${post.title}`}
                            value={commentInputs[post.id] ?? ''}
                            onChange={(e) =>
                              setCommentInputs((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                          />
                          <Button
                            variant="primary"
                            size="sm"
                            icon={<SendIcon size={14} />}
                            onClick={() => handleAddComment(post.id)}
                          >
                            Envoyer
                          </Button>
                        </div>
                        <label className="proto-checkbox-row">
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
                          <span>Visible uniquement par {post.authorName} (mot privé)</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : null}

        {subTab === 'challenges' ? (
          <div className="proto-stack">
            <Card
              padding="md"
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="challenge"
              data-myrte-label="Défi 1 Effort Relatif Pondéré"
            >
              <div className="proto-inline-between">
                <StatusBadge tone="brand">Effort relatif pondéré</StatusBadge>
                <div className="proto-chip-row">
                  <button
                    type="button"
                    className={`proto-chip ${effortMode === 'coop' ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setEffortMode('coop')}
                  >
                    Cagnotte (110 %)
                  </button>
                  <button
                    type="button"
                    className={`proto-chip ${effortMode === 'duel' ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setEffortMode('duel')}
                  >
                    Duel relatif (115 %)
                  </button>
                </div>
              </div>
              <h2 className="proto-card-title proto-mt-2">Chacun rapporté à son contrat</h2>
              <p className="proto-card-text">
                1 km pour un objectif de 25 km pèse autant que 2 km pour un objectif de 50 km, avec
                plafond à {effortMode === 'coop' ? '110 %' : '115 %'} pour éviter toute surenchère.
              </p>

              <div className="proto-stack proto-mt-3">
                <div>
                  <div className="proto-inline-between proto-card-text myrte-tabular">
                    <span className="proto-inline-label">
                      <span className="proto-avatar proto-avatar--violet" aria-hidden="true">
                        AM
                      </span>
                      <span>
                        Axel : {axelEffortKm} / 25 km (brut {axelRel.rawPct} %)
                      </span>
                    </span>
                    <strong>Retenu : {axelRel.cappedPct} %</strong>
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
                    <span className="proto-inline-label">
                      <span className="proto-avatar proto-avatar--sage" aria-hidden="true">
                        PB
                      </span>
                      <span>
                        Prisca : {priscaEffortKm} / 50 km (brut {priscaRel.rawPct} %)
                      </span>
                    </span>
                    <strong>Retenu : {priscaRel.cappedPct} %</strong>
                  </div>
                  <div className="proto-progress-track proto-mt-2">
                    <div
                      className="proto-progress-fill"
                      style={{ width: `${Math.min(100, priscaRel.cappedPct)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className={`proto-link-action ${challengeSimOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={challengeSimOpen}
                    onClick={() => setChallengeSimOpen((prev) => !prev)}
                  >
                    <span>Simuler une avancée (démo)</span>
                  </button>
                  <div
                    className={`proto-collapse ${challengeSimOpen ? 'proto-collapse--open' : ''}`.trim()}
                    aria-hidden={!challengeSimOpen}
                  >
                    <div className="proto-collapse__inner">
                      <div className="proto-actions-row proto-mt-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onUpdateStore(incrementRelativeEffort(store, 'axel', 4))}
                        >
                          +4 km Axel
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onUpdateStore(incrementRelativeEffort(store, 'prisca', 8))}
                        >
                          +8 km Prisca
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            <div className="proto-grid proto-grid--2">
              <Card
                padding="md"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 2 Relais de Constance"
              >
                <StatusBadge tone="success">Relais de constance</StatusBadge>
                <h2 className="proto-card-title proto-mt-2">
                  Équipe à {relayScore.averagePct} % des séances prévues
                </h2>
                <p className="proto-card-text">
                  2 séances tenues sur un objectif de 2 valent autant que 4 sur 4.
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

              <Card
                padding="md"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 4 Caps Croisés"
              >
                <StatusBadge tone="warning">Caps croisés</StatusBadge>
                <h2 className="proto-card-title proto-mt-2">Chacun son cap, même échéance</h2>
                <div className="proto-stack proto-mt-2 myrte-tabular">
                  <div className="proto-inline-between proto-card-text">
                    <span>
                      Axel · {axelPullups} / 3 tractions (
                      {Math.min(100, Math.round((axelPullups / 3) * 100))} %)
                    </span>
                    {personaId === 'axel' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onUpdateStore(incrementAxelPullups(store))}
                      >
                        +1 traction
                      </Button>
                    ) : null}
                  </div>
                  <div className="proto-inline-between proto-card-text">
                    <span>
                      William · {williamKm} / 10 km ({Math.min(100, williamKm * 10)} %)
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      className={`proto-link-action ${capSimOpen ? 'proto-link-action--active' : ''}`.trim()}
                      aria-expanded={capSimOpen}
                      onClick={() => setCapSimOpen((prev) => !prev)}
                    >
                      <span>Simuler l’avancée de William</span>
                    </button>
                    <div
                      className={`proto-collapse ${capSimOpen ? 'proto-collapse--open' : ''}`.trim()}
                      aria-hidden={!capSimOpen}
                    >
                      <div className="proto-collapse__inner">
                        <div className="proto-actions-row proto-mt-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onUpdateStore(incrementWilliamCap(store))}
                          >
                            +1 km William
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            <Card
              padding="md"
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="challenge"
              data-myrte-label="Défi 3 Bingo 5 cases"
            >
              <div className="proto-inline-between">
                <StatusBadge tone="brand">
                  Bingo d’équilibre ({bingoSummary.completedCount}/{bingoSummary.totalCount})
                </StatusBadge>
                <strong className="myrte-tabular">{bingoSummary.pct} %</strong>
              </div>
              <p className="proto-card-text proto-mt-2">
                5 dimensions cumulables (max 2 cases par séance) : atteignable même à 2 séances par
                semaine.
              </p>
              <div className="proto-stack proto-mt-2">
                {store.bingoCells.map((cell) => (
                  <button
                    key={cell.id}
                    type="button"
                    className={`proto-goal-pick ${cell.completed ? 'proto-goal-pick--active' : ''}`.trim()}
                    onClick={() => onUpdateStore(toggleBingoCell(store, cell.id))}
                  >
                    <div className="proto-inline-between">
                      <strong>{cell.label}</strong>
                      <StatusBadge tone={cell.completed ? 'success' : 'neutral'}>
                        {cell.completed ? 'Validée' : 'À cocher'}
                      </StatusBadge>
                    </div>
                    <div className="proto-history-meta">{cell.hint}</div>
                  </button>
                ))}
              </div>
            </Card>

            <div className="proto-grid proto-grid--2">
              <Card
                padding="md"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 5 Équipe vs Équipe"
              >
                <div className="proto-inline-between">
                  <StatusBadge tone="info">Équipes équilibrées</StatusBadge>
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
                  Répartition automatique par affinités et régularité (plafond 115 %).
                </p>
                <div className="proto-stack proto-mt-2">
                  {balancedTeams.map((team) => (
                    <div key={team.teamId} className="proto-team-box">
                      <div className="proto-inline-between">
                        <strong>{team.teamName}</strong>
                        <StatusBadge tone="brand">{team.meanCappedPct} %</StatusBadge>
                      </div>
                      <div className="proto-history-meta">
                        {team.members
                          .map((m) => `${m.name} (${m.rhythmSessions}/sem.)`)
                          .join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card
                padding="md"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 6 Pierre à l'édifice"
              >
                <div className="proto-inline-between">
                  <StatusBadge tone="brand">Pierre à l’édifice</StatusBadge>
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
                  Prénoms limités à vos Amis, jauge agrégée anonyme pour la communauté (
                  {coopFiltered.otherUsersSessions} séances).
                </p>
                <ul className="proto-clean-list proto-mt-2 myrte-tabular">
                  {coopFiltered.mutualFriendsBreakdown.map((f) => (
                    <li key={f.memberId} className="proto-inline-between">
                      <span>{f.name}</span>
                      <span>
                        {f.sessionsCount} séances ({f.cappedPct} %)
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="proto-actions-row proto-mt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onUpdateStore(addCoopStone(store, personaId))}
                  >
                    +1 séance démo
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        ) : null}

        {subTab === 'outings' ? (
          <div className="proto-stack">
            <Card
              padding="md"
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="card"
              data-myrte-label="Sorties locales sans GPS"
            >
              <div className="proto-inline-between">
                <div className="proto-inline-label">
                  <MapPinIcon size={18} />
                  <h2 className="proto-card-title">Sorties locales par ville</h2>
                </div>
                <StatusBadge tone="success" icon={<ShieldCheckIcon size={13} />}>
                  Sans suivi GPS
                </StatusBadge>
              </div>

              <div className="proto-grid proto-grid--2 proto-mt-3">
                <div className="proto-field">
                  <label htmlFor="outing-city" className="proto-field__label">
                    Ville repère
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

              <div className="proto-mt-3">
                {visibleOutings.length === 0 ? (
                  <p className="proto-card-text">
                    Aucune sortie dans ce rayon. Élargissez à 25–35 km pour voir plus de créneaux.
                  </p>
                ) : (
                  <div className="proto-list-group">
                    {visibleOutings.map((outing) => {
                      const joined = store.joinedOutingIds.includes(outing.id);
                      return (
                        <div key={outing.id} className="proto-list-row">
                          <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                            <div className="proto-inline-label">
                              <strong>{outing.title}</strong>
                              <StatusBadge tone="info">
                                {outing.city} ({outing.distanceFromCityKm} km)
                              </StatusBadge>
                            </div>
                            <div className="proto-history-meta proto-mt-2">
                              {outing.dayLabel} · {outing.fixedTime} · {outing.minutes} min (
                              {outing.km} km) · {outing.organizer} · {outing.participantsCount}{' '}
                              inscrits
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
                            {joined ? 'Ajoutée à ma semaine' : 'Je participe'}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>

            <div className="proto-grid proto-grid--2">
              <Card
                padding="md"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="card"
                data-myrte-label="Invitation et QR Code"
              >
                <div className="proto-inline-label">
                  <QrCodeIcon size={18} />
                  <h2 className="proto-card-title">Inviter un proche</h2>
                </div>
                <div className="proto-qr-row proto-mt-3">
                  <div className="proto-qr-box">{renderStaticInviteQrSvg()}</div>
                  <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                    <p className="proto-card-text">
                      Lien d’invitation direct : la relation est activée uniquement après
                      acceptation mutuelle.
                    </p>
                    <div className="proto-actions-row proto-mt-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={inviteCopied ? <CheckCircleIcon size={14} /> : <CopyIcon size={14} />}
                        onClick={() => {
                          if (typeof navigator !== 'undefined' && 'clipboard' in navigator) {
                            void navigator.clipboard.writeText(
                              `https://myrte.app/invite/${personaId}-cercle`,
                            );
                          }
                          setInviteCopied(true);
                        }}
                      >
                        {inviteCopied ? 'Lien copié' : 'Copier le lien'}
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
                  <h2 className="proto-card-title">
                    Amis &amp; Cercle rapproché ({visibleMembers.length})
                  </h2>
                </div>
                <input
                  type="search"
                  className="proto-input proto-mt-2"
                  placeholder="Rechercher par prénom ou ville..."
                  aria-label="Rechercher un ami par prénom ou ville"
                  value={friendSearch}
                  onChange={(e) => setFriendSearch(e.target.value)}
                />
                <p className="proto-history-meta proto-mt-2">
                  Statut symétrique : retirer le statut « Ami proche » repasse discrètement la
                  relation en simple Ami.
                </p>
                <div className="proto-friends-scroll proto-mt-2">
                  {visibleMembers.map((member) => {
                    const isClose = store.closeFriendIds.includes(member.id);
                    return (
                      <div key={member.id} className="proto-friend-row">
                        <div className="proto-inline-label">
                          <span
                            className={`proto-avatar proto-avatar--${getAvatarTone(member.id)}`}
                            aria-hidden="true"
                          >
                            {getInitials(member.name)}
                          </span>
                          <div>
                            <strong>{member.name}</strong>
                            <div className="proto-history-meta">
                              {member.city} ·{' '}
                              {member.group === 'collegues' ? 'Collègue' : 'Famille / Proche'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`proto-star-btn ${isClose ? 'proto-star-btn--active' : ''}`.trim()}
                          aria-pressed={isClose}
                          aria-label={
                            isClose
                              ? `Retirer ${member.name} des Amis proches`
                              : `Ajouter ${member.name} aux Amis proches`
                          }
                          title={
                            isClose
                              ? 'Ami proche (cliquer pour retirer)'
                              : 'Ajouter aux Amis proches'
                          }
                          onClick={() => handleToggleCloseFriend(member.id)}
                        >
                          <StarIcon size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

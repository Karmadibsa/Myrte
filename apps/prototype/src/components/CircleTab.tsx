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
type ChallengeId = 'effort' | 'relay' | 'bingo' | 'caps' | 'teams' | 'coop';
type AvatarTone = 'violet' | 'sage' | 'amber' | 'slate';

const REACTION_DEFS: readonly {
  kind: ReactionKind;
  label: string;
  renderIcon: () => JSX.Element;
}[] = [
  { kind: 'motivate', label: 'Encourageant', renderIcon: () => <FlameIcon size={13} /> },
  { kind: 'solid', label: 'Régulier', renderIcon: () => <ShieldCheckIcon size={13} /> },
  { kind: 'adapted', label: 'Bien adapté', renderIcon: () => <ThumbsUpIcon size={13} /> },
  { kind: 'cap', label: 'Cap franchi', renderIcon: () => <AwardIcon size={13} /> },
];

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
  const [sosBoostOpenId, setSosBoostOpenId] = useState<string | null>(null);
  const [showAllSos, setShowAllSos] = useState(false);
  const [openReactionPickerByPost, setOpenReactionPickerByPost] = useState<Record<string, boolean>>(
    {},
  );
  const [activeChallenge, setActiveChallenge] = useState<ChallengeId>('effort');
  const [ruleOpen, setRuleOpen] = useState(false);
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

  const visiblePendingSos = showAllSos ? pendingSos : pendingSos.slice(0, 1);

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 2 : Cercle & Défis">
      <div className="proto-page-head">
        <div className="proto-inline-between">
          <h1 className="proto-page-title">Cercle</h1>
          {subTab === 'feed' ? (
            <div className="proto-actions-row">
              <button
                type="button"
                className={`proto-icon-btn proto-icon-btn--quiet ${privacyPanelOpen ? 'proto-link-action--active' : ''}`.trim()}
                aria-expanded={privacyPanelOpen}
                aria-label="Confidentialité des échanges"
                title="Confidentialité des échanges"
                onClick={() => {
                  setNewPostOpen(false);
                  setPrivacyPanelOpen((p) => !p);
                }}
              >
                <LockIcon size={15} />
              </button>
              <Button
                variant="primary"
                size="sm"
                icon={<PlusIcon size={15} />}
                aria-expanded={newPostOpen}
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="button"
                data-myrte-label="Publier dans mon Cercle"
                onClick={() => {
                  setPrivacyPanelOpen(false);
                  setNewPostOpen((p) => !p);
                }}
              >
                Partager un mot
              </Button>
            </div>
          ) : null}
        </div>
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
            <div
              className={`proto-collapse ${privacyPanelOpen ? 'proto-collapse--open' : ''}`.trim()}
              aria-hidden={!privacyPanelOpen}
            >
              <div className="proto-collapse__inner">
                <div className="proto-drawer">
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
                        onClick={() => setCommentViewer((v) => (v === 'axel' ? 'thomas' : 'axel'))}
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
                <div className="proto-drawer">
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
                      onChange={(e) => setNewPostVis(e.target.value as 'friends' | 'close_friends')}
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

            {visiblePendingSos.map((sos) => {
              const boostOpen = sosBoostOpenId === sos.id;
              return (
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

                  <div className="proto-mt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<HeartHandshakeIcon size={14} />}
                      aria-expanded={boostOpen}
                      onClick={() => setSosBoostOpenId((prev) => (prev === sos.id ? null : sos.id))}
                    >
                      Encourager
                    </Button>
                  </div>

                  <div
                    className={`proto-collapse ${boostOpen ? 'proto-collapse--open' : ''}`.trim()}
                    aria-hidden={!boostOpen}
                  >
                    <div className="proto-collapse__inner">
                      <div className="proto-chip-row proto-mt-3">
                        {SOS_QUICK_BOOSTS.map((boost) => (
                          <button
                            key={boost}
                            type="button"
                            className="proto-chip"
                            onClick={() => {
                              onUpdateStore(sendSosBoostToMember(store, sos.id, boost));
                              setSosBoostOpenId(null);
                            }}
                          >
                            <HeartHandshakeIcon size={14} />
                            <span>{boost}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}

            {pendingSos.length > 1 ? (
              <div>
                <button
                  type="button"
                  className="proto-link-action"
                  aria-expanded={showAllSos}
                  onClick={() => setShowAllSos((prev) => !prev)}
                >
                  <span>
                    {showAllSos
                      ? 'Masquer les autres demandes'
                      : `+ ${pendingSos.length - 1} autre coup de mou`}
                  </span>
                </button>
              </div>
            ) : null}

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
              const pickerOpen = openReactionPickerByPost[post.id] ?? false;
              const activeReactions = REACTION_DEFS.filter((def) => post.reactions[def.kind] > 0);

              return (
                <Card
                  key={post.id}
                  padding="md"
                  data-myrte-screen="Onglet 2 : Cercle & Défis"
                  data-myrte-type="card"
                  data-myrte-label={`Post ${post.authorName}`}
                >
                  <div className="proto-inline-label">
                    <span
                      className={`proto-avatar proto-avatar--${getAvatarTone(post.authorName)}`}
                      aria-hidden="true"
                    >
                      {getInitials(post.authorName)}
                    </span>
                    <div>
                      <strong>{post.authorName}</strong>
                      <div className="proto-history-meta">
                        {post.timeLabel} · {cleanBadgeText(post.authorBadge)}
                      </div>
                    </div>
                  </div>

                  <h2 className="proto-card-title proto-mt-3">{post.title}</h2>
                  <p className="proto-card-text">{post.summary}</p>

                  <div className="proto-post-footer">
                    <div className="proto-chip-row">
                      {activeReactions.map((def) => (
                        <button
                          key={def.kind}
                          type="button"
                          className={`proto-react-pill ${post.myReaction === def.kind ? 'proto-react-pill--active' : ''}`.trim()}
                          aria-pressed={post.myReaction === def.kind}
                          aria-label={`${def.label} (${post.reactions[def.kind]})`}
                          title={def.label}
                          onClick={() => handleToggleReaction(post.id, def.kind)}
                        >
                          {def.renderIcon()}
                          <span>{post.reactions[def.kind]}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        className={`proto-react-add ${pickerOpen ? 'proto-react-pill--active' : ''}`.trim()}
                        aria-expanded={pickerOpen}
                        aria-label={`Réagir à ${post.title}`}
                        title="Ajouter une réaction"
                        onClick={() =>
                          setOpenReactionPickerByPost((prev) => ({
                            ...prev,
                            [post.id]: !pickerOpen,
                          }))
                        }
                      >
                        <PlusIcon size={13} />
                      </button>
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

                  <div
                    className={`proto-collapse ${pickerOpen ? 'proto-collapse--open' : ''}`.trim()}
                    aria-hidden={!pickerOpen}
                  >
                    <div className="proto-collapse__inner">
                      <div className="proto-chip-row proto-mt-2">
                        {REACTION_DEFS.map((def) => (
                          <button
                            key={def.kind}
                            type="button"
                            className={`proto-chip proto-chip--compact ${post.myReaction === def.kind ? 'proto-chip--active' : ''}`.trim()}
                            onClick={() => {
                              handleToggleReaction(post.id, def.kind);
                              setOpenReactionPickerByPost((prev) => ({
                                ...prev,
                                [post.id]: false,
                              }));
                            }}
                          >
                            {def.renderIcon()}
                            <span>{def.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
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
            <div className="proto-chip-row" role="tablist" aria-label="Choisir un défi">
              {(
                [
                  ['effort', 'Effort relatif'],
                  ['relay', `Relais · ${relayScore.averagePct} %`],
                  ['bingo', `Bingo · ${bingoSummary.completedCount}/5`],
                  ['caps', 'Caps croisés'],
                  ['teams', 'Équipes'],
                  [
                    'coop',
                    `Collectif · ${coopFiltered.totalSessions}/${coopFiltered.targetSessions}`,
                  ],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeChallenge === id}
                  className={`proto-chip ${activeChallenge === id ? 'proto-chip--active' : ''}`.trim()}
                  onClick={() => {
                    setActiveChallenge(id);
                    setRuleOpen(false);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeChallenge === 'effort' ? (
              <Card
                padding="lg"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 1 Effort Relatif Pondéré"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">Effort relatif pondéré</h2>
                  <div className="proto-chip-row">
                    <button
                      type="button"
                      className={`proto-chip ${effortMode === 'coop' ? 'proto-chip--active' : ''}`.trim()}
                      onClick={() => setEffortMode('coop')}
                    >
                      Cagnotte 110 %
                    </button>
                    <button
                      type="button"
                      className={`proto-chip ${effortMode === 'duel' ? 'proto-chip--active' : ''}`.trim()}
                      onClick={() => setEffortMode('duel')}
                    >
                      Duel 115 %
                    </button>
                  </div>
                </div>

                <div className="proto-stack proto-mt-3">
                  <div>
                    <div className="proto-inline-between proto-card-text myrte-tabular">
                      <span className="proto-inline-label">
                        <span className="proto-avatar proto-avatar--violet" aria-hidden="true">
                          AM
                        </span>
                        <span>Axel · {axelEffortKm} / 25 km</span>
                      </span>
                      <strong>
                        {axelRel.cappedPct} %
                        {axelRel.rawPct > axelRel.cappedPct ? ' · plafonné' : ''}
                      </strong>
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
                        <span>Prisca · {priscaEffortKm} / 50 km</span>
                      </span>
                      <strong>
                        {priscaRel.cappedPct} %
                        {priscaRel.rawPct > priscaRel.cappedPct ? ' · plafonné' : ''}
                      </strong>
                    </div>
                    <div className="proto-progress-track proto-mt-2">
                      <div
                        className="proto-progress-fill"
                        style={{ width: `${Math.min(100, priscaRel.cappedPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="proto-post-footer">
                  <button
                    type="button"
                    className={`proto-link-action ${ruleOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={ruleOpen}
                    onClick={() => setRuleOpen((prev) => !prev)}
                  >
                    <span>Règle</span>
                  </button>
                  <button
                    type="button"
                    className={`proto-link-action ${challengeSimOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={challengeSimOpen}
                    onClick={() => setChallengeSimOpen((prev) => !prev)}
                  >
                    <span>Simuler (démo)</span>
                  </button>
                </div>

                <div
                  className={`proto-collapse ${ruleOpen ? 'proto-collapse--open' : ''}`.trim()}
                  aria-hidden={!ruleOpen}
                >
                  <div className="proto-collapse__inner">
                    <p className="proto-card-text proto-mt-2">
                      1 km sur un contrat de 25 km pèse autant que 2 km sur 50 km, plafonné à{' '}
                      {effortMode === 'coop' ? '110 %' : '115 %'} pour éviter toute surenchère.
                    </p>
                  </div>
                </div>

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
              </Card>
            ) : null}

            {activeChallenge === 'relay' ? (
              <Card
                padding="lg"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 2 Relais de Constance"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">
                    Relais de constance · {relayScore.averagePct} %
                  </h2>
                  <button
                    type="button"
                    className={`proto-link-action ${ruleOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={ruleOpen}
                    onClick={() => setRuleOpen((prev) => !prev)}
                  >
                    <span>Règle</span>
                  </button>
                </div>

                <div
                  className={`proto-collapse ${ruleOpen ? 'proto-collapse--open' : ''}`.trim()}
                  aria-hidden={!ruleOpen}
                >
                  <div className="proto-collapse__inner">
                    <p className="proto-card-text proto-mt-2">
                      2 séances tenues sur un contrat de 2 valent autant que 4 sur 4.
                    </p>
                  </div>
                </div>

                <ul className="proto-clean-list proto-mt-3 myrte-tabular">
                  {relayScore.memberPcts.map((m) => (
                    <li key={m.id} className="proto-inline-between">
                      <span>{m.name}</span>
                      <strong>{m.pct} %</strong>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}

            {activeChallenge === 'bingo' ? (
              <Card
                padding="lg"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 3 Bingo 5 cases"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">
                    Bingo d’équilibre · {bingoSummary.completedCount}/{bingoSummary.totalCount}
                  </h2>
                  <button
                    type="button"
                    className={`proto-link-action ${ruleOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={ruleOpen}
                    onClick={() => setRuleOpen((prev) => !prev)}
                  >
                    <span>Règle</span>
                  </button>
                </div>

                <div
                  className={`proto-collapse ${ruleOpen ? 'proto-collapse--open' : ''}`.trim()}
                  aria-hidden={!ruleOpen}
                >
                  <div className="proto-collapse__inner">
                    <p className="proto-card-text proto-mt-2">
                      5 dimensions cumulables (max 2 cases par séance) : atteignable dès 2 séances
                      par semaine.
                    </p>
                  </div>
                </div>

                <div className="proto-checklist proto-mt-3">
                  {store.bingoCells.map((cell) => (
                    <button
                      key={cell.id}
                      type="button"
                      aria-pressed={cell.completed}
                      className={`proto-checklist-row ${cell.completed ? 'proto-checklist-row--done' : ''}`.trim()}
                      onClick={() => onUpdateStore(toggleBingoCell(store, cell.id))}
                    >
                      <CheckCircleIcon size={17} />
                      <div className="proto-checklist-row__text">
                        <strong>{cell.label}</strong>
                        <div className="proto-history-meta">{cell.hint}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </Card>
            ) : null}

            {activeChallenge === 'caps' ? (
              <Card
                padding="lg"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 4 Caps Croisés"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">Caps croisés</h2>
                  <button
                    type="button"
                    className={`proto-link-action ${ruleOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={ruleOpen}
                    onClick={() => setRuleOpen((prev) => !prev)}
                  >
                    <span>Règle</span>
                  </button>
                </div>

                <div
                  className={`proto-collapse ${ruleOpen ? 'proto-collapse--open' : ''}`.trim()}
                  aria-hidden={!ruleOpen}
                >
                  <div className="proto-collapse__inner">
                    <p className="proto-card-text proto-mt-2">
                      Chacun progresse vers son propre cap à la même échéance, sans comparaison
                      directe.
                    </p>
                  </div>
                </div>

                <div className="proto-stack proto-mt-3 myrte-tabular">
                  <div className="proto-inline-between proto-card-text">
                    <span>Axel · {axelPullups} / 3 tractions</span>
                    <strong>{Math.min(100, Math.round((axelPullups / 3) * 100))} %</strong>
                  </div>
                  <div className="proto-inline-between proto-card-text">
                    <span>William · {williamKm} / 10 km</span>
                    <strong>{Math.min(100, williamKm * 10)} %</strong>
                  </div>
                </div>

                <div className="proto-post-footer">
                  <span />
                  <button
                    type="button"
                    className={`proto-link-action ${capSimOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={capSimOpen}
                    onClick={() => setCapSimOpen((prev) => !prev)}
                  >
                    <span>Simuler (démo)</span>
                  </button>
                </div>

                <div
                  className={`proto-collapse ${capSimOpen ? 'proto-collapse--open' : ''}`.trim()}
                  aria-hidden={!capSimOpen}
                >
                  <div className="proto-collapse__inner">
                    <div className="proto-actions-row proto-mt-2">
                      {personaId === 'axel' ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onUpdateStore(incrementAxelPullups(store))}
                        >
                          +1 traction Axel
                        </Button>
                      ) : null}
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
              </Card>
            ) : null}

            {activeChallenge === 'teams' ? (
              <Card
                padding="lg"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 5 Équipe vs Équipe"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">Équipes équilibrées</h2>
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

                <div className="proto-stack proto-mt-3">
                  {balancedTeams.map((team) => (
                    <div key={team.teamId} className="proto-team-box">
                      <div className="proto-inline-between">
                        <strong>{team.teamName}</strong>
                        <strong className="myrte-tabular">{team.meanCappedPct} %</strong>
                      </div>
                      <div className="proto-history-meta">
                        {team.members
                          .map((m) => `${m.name} (${m.rhythmSessions}/sem.)`)
                          .join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="proto-post-footer">
                  <button
                    type="button"
                    className={`proto-link-action ${ruleOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={ruleOpen}
                    onClick={() => setRuleOpen((prev) => !prev)}
                  >
                    <span>Règle</span>
                  </button>
                  <span />
                </div>

                <div
                  className={`proto-collapse ${ruleOpen ? 'proto-collapse--open' : ''}`.trim()}
                  aria-hidden={!ruleOpen}
                >
                  <div className="proto-collapse__inner">
                    <p className="proto-card-text proto-mt-2">
                      Répartition automatique par affinités et régularité (plafond 115 %).
                    </p>
                  </div>
                </div>
              </Card>
            ) : null}

            {activeChallenge === 'coop' ? (
              <Card
                padding="lg"
                data-myrte-screen="Onglet 2 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 6 Pierre à l'édifice"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">Pierre à l’édifice</h2>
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

                <ul className="proto-clean-list proto-mt-3 myrte-tabular">
                  {coopFiltered.mutualFriendsBreakdown.map((f) => (
                    <li key={f.memberId} className="proto-inline-between">
                      <span>{f.name}</span>
                      <span>
                        {f.sessionsCount} séances ({f.cappedPct} %)
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="proto-post-footer">
                  <button
                    type="button"
                    className={`proto-link-action ${ruleOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={ruleOpen}
                    onClick={() => setRuleOpen((prev) => !prev)}
                  >
                    <span>Règle</span>
                  </button>
                  <button
                    type="button"
                    className={`proto-link-action ${challengeSimOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={challengeSimOpen}
                    onClick={() => setChallengeSimOpen((prev) => !prev)}
                  >
                    <span>Simuler (démo)</span>
                  </button>
                </div>

                <div
                  className={`proto-collapse ${ruleOpen ? 'proto-collapse--open' : ''}`.trim()}
                  aria-hidden={!ruleOpen}
                >
                  <div className="proto-collapse__inner">
                    <p className="proto-card-text proto-mt-2">
                      Prénoms limités à vos Amis, jauge agrégée anonyme pour la communauté (
                      {coopFiltered.otherUsersSessions} séances).
                    </p>
                  </div>
                </div>

                <div
                  className={`proto-collapse ${challengeSimOpen ? 'proto-collapse--open' : ''}`.trim()}
                  aria-hidden={!challengeSimOpen}
                >
                  <div className="proto-collapse__inner">
                    <div className="proto-actions-row proto-mt-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onUpdateStore(addCoopStone(store, personaId))}
                      >
                        +1 séance démo
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ) : null}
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
                <span className="proto-history-meta">Ville + rayon · sans GPS</span>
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
                    <p className="proto-card-text">Invitation directe · acceptation mutuelle.</p>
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
                <div className="proto-friends-scroll proto-mt-3">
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
                              {member.group === 'collegues' ? 'Collègue' : 'Famille'}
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

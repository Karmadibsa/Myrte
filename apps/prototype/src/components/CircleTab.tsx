import { useEffect, useRef, useState, type ChangeEvent, type JSX } from 'react';
import {
  AwardIcon,
  Button,
  CameraIcon,
  Card,
  CheckCircleIcon,
  CheckSquareIcon,
  ClockIcon,
  CopyIcon,
  EditIcon,
  FlagIcon,
  FlameIcon,
  HeartHandshakeIcon,
  HelpCircleIcon,
  LockIcon,
  MapPinIcon,
  MessageSquareIcon,
  PlusIcon,
  QrCodeIcon,
  RefreshCwIcon,
  SendIcon,
  ShieldCheckIcon,
  SlidersIcon,
  StarIcon,
  StatusBadge,
  TargetIcon,
  ThumbsUpIcon,
  TrashIcon,
  TrendingUpIcon,
  UserPlusIcon,
  UsersIcon,
  UserXIcon,
  XIcon,
  ZapIcon,
} from '@myrte/ui';
import {
  CIRCLE_MEMBERS,
  SPORTS_CATALOG,
  type ActivePersonaId,
  type SportId,
} from '../data/cercle-axel-seed';
import { getShortDayCode } from './SportIcon';
import {
  INITIAL_COOP_CONTRIBUTIONS,
  INITIAL_TEAM_PARTICIPANTS,
  LOCAL_OUTINGS_SEED,
  type CustomChallengeItem,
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
  acceptFriendRequest,
  addCoopStone,
  addFeedComment,
  addFeedPost,
  blockMember,
  createCustomChallenge,
  createLocalOuting,
  declineFriendRequest,
  deleteFeedComment,
  deleteFeedPost,
  editFeedComment,
  editFeedPost,
  incrementAxelPullups,
  incrementRelativeEffort,
  incrementWilliamCap,
  joinOutingInRoutine,
  leaveCustomChallenge,
  leaveOutingInRoutine,
  removeFriend,
  reportFeedPost,
  restoreRemovedFriend,
  sendFriendRequest,
  sendSosBoostToMember,
  toggleBingoCell,
  toggleCloseFriendReciprocal,
  toggleFeedReaction,
  toggleJoinChallenge,
  triggerUserSos,
  unblockMember,
  updateRelationOverride,
  type CommentPrivacyMode,
  type PrototypeStoreState,
} from '../state/prototype-store';
import { useTablistKeyDown } from '../utils/a11y-hooks';
import { MemberAvatar } from './MemberAvatar';
import { EmptyState } from './ViewFeedback';

export interface CircleTabProps {
  personaId: ActivePersonaId;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState, undoMessage?: string) => void;
}

type CircleSubTab = 'feed' | 'challenges' | 'outings' | 'friends';
type ChallengeId = 'effort' | 'relay' | 'bingo' | 'caps' | 'teams' | 'coop';

function resolveLorraineCity(rawCity: string): LorraineCity {
  return (LORRAINE_CITIES as readonly string[]).includes(rawCity)
    ? (rawCity as LorraineCity)
    : 'Lunéville';
}

function formatMemberShortName(first: string, last: string): string {
  const initial = last.trim().slice(0, 1);
  return initial ? `${first} ${initial}.` : first;
}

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

const CHALLENGE_FORMAT_LABELS: Record<CustomChallengeItem['format'], string> = {
  effort: 'Effort relatif pondéré (110 % / 115 %)',
  relay: 'Relais de constance',
  bingo: 'Bingo équilibre 5 cases',
  caps: 'Caps croisés',
  teams: 'Équipes équilibrées',
  coop: 'Collectif Pierre à l’édifice (110 %)',
};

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
  const [feedScopeFilter, setFeedScopeFilter] = useState<'all' | 'close_friends'>('all');
  const [sosReplyDrafts, setSosReplyDrafts] = useState<Record<string, string>>({});
  const [mySosMessage, setMySosMessage] = useState('');
  const [showAllSos, setShowAllSos] = useState(false);
  const [openReactionPickerByPost, setOpenReactionPickerByPost] = useState<Record<string, boolean>>(
    {},
  );

  // Post create/edit/report
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostText, setNewPostText] = useState('');
  const [newPostVis, setNewPostVis] = useState<'friends' | 'close_friends'>(
    store.privacyDefaults.defaultVisibility === 'close_friends' ? 'close_friends' : 'friends',
  );
  const [newPostPhoto, setNewPostPhoto] = useState<string | undefined>(undefined);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editPostTitle, setEditPostTitle] = useState('');
  const [editPostText, setEditPostText] = useState('');
  const [confirmReportPostId, setConfirmReportPostId] = useState<string | null>(null);

  // Comments
  const [openCommentBoxes, setOpenCommentBoxes] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [privateCommentFlags, setPrivateCommentFlags] = useState<Record<string, boolean>>({});
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState('');
  const [commentViewer, setCommentViewer] = useState<'self' | 'thomas'>('self');

  // Challenges
  const [activeChallenge, setActiveChallenge] = useState<ChallengeId>('effort');
  const [ruleOpen, setRuleOpen] = useState(false);
  const [challengeSimOpen, setChallengeSimOpen] = useState(false);
  const [capSimOpen, setCapSimOpen] = useState(false);
  const [effortMode, setEffortMode] = useState<'coop' | 'duel'>('coop');
  const [teamFormat, setTeamFormat] = useState<'2v2' | '3v3'>('2v2');
  const [createChallengeOpen, setCreateChallengeOpen] = useState(false);
  const [chgTitle, setChgTitle] = useState('');
  const [chgFormat, setChgFormat] = useState<CustomChallengeItem['format']>('relay');
  const [chgDuration, setChgDuration] = useState<'1w' | '4w'>('4w');
  const [chgStartMode, setChgStartMode] = useState<'today' | 'next_monday'>('today');
  const [chgInvitedIds, setChgInvitedIds] = useState<string[]>(['prisca', 'stephane']);

  const profile = store.profileOverrides[personaId];
  const activeName = formatMemberShortName(profile.firstName, profile.lastName);

  // Outings & Friends
  const [selectedCity, setSelectedCity] = useState<LorraineCity>(() =>
    resolveLorraineCity(profile.city),
  );
  const [radiusKm, setRadiusKm] = useState(profile.radiusKm);
  const [createOutingOpen, setCreateOutingOpen] = useState(false);
  const [outTitle, setOutTitle] = useState('');
  const [outCity, setOutCity] = useState<LorraineCity>(() => resolveLorraineCity(profile.city));
  const [outDay, setOutDay] = useState('Samedi');
  const [outTime, setOutTime] = useState('10:00');
  const [outSportId, setOutSportId] = useState<SportId>('running');
  const [outMinutes, setOutMinutes] = useState('45');
  const [outKm, setOutKm] = useState('6');

  const [friendSearch, setFriendSearch] = useState('');
  const [inviteCopied, setInviteCopied] = useState(false);
  const inviteCopiedTimerRef = useRef<number | null>(null);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [inviteCodeNotice, setInviteCodeNotice] = useState<string | null>(null);
  const [pendingStarChoiceId, setPendingStarChoiceId] = useState<string | null>(null);
  const [confirmRemoveStarId, setConfirmRemoveStarId] = useState<string | null>(null);
  const [openRelationId, setOpenRelationId] = useState<string | null>(null);
  const [showBlockedList, setShowBlockedList] = useState(false);
  const [showRemovedList, setShowRemovedList] = useState(false);

  useEffect(() => {
    const resolved = resolveLorraineCity(profile.city);
    setSelectedCity(resolved);
    setOutCity(resolved);
    setRadiusKm(profile.radiusKm);
  }, [personaId, profile.city, profile.radiusKm]);

  useEffect(() => {
    return () => {
      if (inviteCopiedTimerRef.current !== null) {
        window.clearTimeout(inviteCopiedTimerRef.current);
      }
    };
  }, []);

  const getAvatarForId = (memberId?: string): string | undefined => {
    if (
      memberId === 'axel' ||
      memberId === 'prisca' ||
      memberId === 'stephane' ||
      memberId === 'new_user'
    ) {
      return store.profileOverrides[memberId]?.avatarDataUrl;
    }
    return undefined;
  };

  const allKnownMembers = [...CIRCLE_MEMBERS, ...store.acceptedExternalFriends];

  const visibleMembers = allKnownMembers.filter((m) => {
    if (m.id === personaId) return false;
    if (store.removedFriendIds.includes(m.id) || store.blockedMemberIds.includes(m.id)) {
      return false;
    }
    const q = friendSearch.trim().toLowerCase();
    return !q || m.name.toLowerCase().includes(q) || m.city.toLowerCase().includes(q);
  });

  const activeFriendsCount = allKnownMembers.filter(
    (m) =>
      m.id !== personaId &&
      !store.removedFriendIds.includes(m.id) &&
      !store.blockedMemberIds.includes(m.id),
  ).length;

  const mutualFriendIds = allKnownMembers
    .filter(
      (m) =>
        m.id !== personaId &&
        !store.removedFriendIds.includes(m.id) &&
        !store.blockedMemberIds.includes(m.id),
    )
    .map((m) => m.id);

  const handleToggleReaction = (postId: string, kind: ReactionKind): void => {
    onUpdateStore(toggleFeedReaction(store, postId, kind));
  };

  const handlePostPhoto = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewPostPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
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
    if (!newPostText.trim() && !newPostPhoto) return;
    const created: FeedPost = {
      id: `post-${Date.now().toString(36)}`,
      authorId: personaId,
      authorName: activeName,
      authorBadge: newPostVis === 'close_friends' ? 'Amis proches' : 'Tous mes Amis',
      visibility: newPostVis,
      postKind: 'free',
      title: newPostTitle.trim() || 'Mot partagé dans le Cercle',
      summary: newPostText.trim() || 'Moment partagé après ma séance.',
      timeLabel: 'À l’instant',
      reactions: { motivate: 0, solid: 0, adapted: 0, cap: 0 },
      comments: [],
      ...(newPostPhoto ? { photoDataUrl: newPostPhoto } : {}),
    };
    onUpdateStore(addFeedPost(store, created));
    setNewPostTitle('');
    setNewPostText('');
    setNewPostPhoto(undefined);
    setNewPostOpen(false);
  };

  const handleCreateChallenge = (): void => {
    if (!chgTitle.trim()) return;
    onUpdateStore(
      createCustomChallenge(store, {
        title: chgTitle.trim(),
        format: chgFormat,
        duration: chgDuration,
        startMode: chgStartMode,
        targetSummary: CHALLENGE_FORMAT_LABELS[chgFormat],
        participantIds: [personaId, ...chgInvitedIds.filter((id) => id !== personaId).slice(0, 5)],
        createdByPersona: personaId,
      }),
    );
    setChgTitle('');
    setCreateChallengeOpen(false);
  };

  const handleCreateOuting = (): void => {
    if (!outTitle.trim()) return;
    const sportDef = SPORTS_CATALOG.find((s) => s.id === outSportId) ?? SPORTS_CATALOG[0]!;
    onUpdateStore(
      createLocalOuting(
        store,
        {
          title: outTitle.trim(),
          city: outCity,
          dayLabel: outDay,
          fixedTime: outTime,
          sportId: sportDef.id,
          sportLabel: sportDef.label,
          minutes: Math.max(15, Number(outMinutes) || 45),
          km: Math.max(0, Number(outKm) || 0),
          organizer: activeName,
        },
        personaId,
      ),
    );
    setOutTitle('');
    setSelectedCity(outCity);
    setCreateOutingOpen(false);
  };

  const handleJoinByCode = (): void => {
    const clean = inviteCodeInput.trim();
    if (!clean) return;
    const lower = clean.toLowerCase();
    const matched = allKnownMembers.find(
      (m) =>
        m.id !== personaId &&
        (lower.includes(m.id) || lower.includes(m.name.split(' ')[0]!.toLowerCase())),
    );
    if (matched) {
      const alreadyActiveFriend =
        !store.removedFriendIds.includes(matched.id) &&
        !store.blockedMemberIds.includes(matched.id);
      if (alreadyActiveFriend) {
        setInviteCodeNotice(`${matched.name} fait déjà partie de votre Cercle d’amis.`);
        setInviteCodeInput('');
        return;
      }
      if (store.friendRequests.some((r) => r.memberId === matched.id)) {
        setInviteCodeNotice(`Une invitation est déjà en attente pour ${matched.name}.`);
        setInviteCodeInput('');
        return;
      }
      onUpdateStore(
        sendFriendRequest(store, {
          memberId: matched.id,
          memberName: matched.name,
          city: matched.city,
          kind: 'friend',
        }),
      );
      setInviteCodeNotice(`Invitation envoyée à ${matched.name} via le code « ${clean} ».`);
    } else {
      const slug = lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'proche';
      const customId = `invite-${slug}`;
      if (store.friendRequests.some((r) => r.memberId === customId)) {
        setInviteCodeNotice(`Une demande pour le code « ${clean} » est déjà en attente.`);
      } else {
        onUpdateStore(
          sendFriendRequest(store, {
            memberId: customId,
            memberName: clean,
            city: selectedCity,
            kind: 'friend',
          }),
        );
        setInviteCodeNotice(`Demande envoyée pour « ${clean} » (visible dans Demandes).`);
      }
    }
    setInviteCodeInput('');
  };

  // Dynamic Week 4 metrics for challenges
  const countW4Done = (pid: ActivePersonaId): { done: number; contract: number } => {
    const list = store.sessions.filter(
      (s) => s.personaId === pid && s.weekIndex === 4 && s.inInitialContract,
    );
    const done = list.filter(
      (s) =>
        s.status === 'completed_as_planned' ||
        s.status === 'completed_plus' ||
        s.status === 'completed_adapted',
    ).length;
    const restCount = list.filter((s) => s.status === 'rest_decision').length;
    return { done, contract: Math.max(1, list.length - restCount) };
  };

  const axW4 = countW4Done('axel');
  const prW4 = countW4Done('prisca');
  const stW4 = countW4Done('stephane');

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

  const axelName = formatMemberShortName(
    store.profileOverrides.axel.firstName,
    store.profileOverrides.axel.lastName,
  );
  const priscaName = formatMemberShortName(
    store.profileOverrides.prisca.firstName,
    store.profileOverrides.prisca.lastName,
  );
  const stephaneName = formatMemberShortName(
    store.profileOverrides.stephane.firstName,
    store.profileOverrides.stephane.lastName,
  );

  const axelRel = computeRelativeEffortPct(axelEffortKm, 25, effortMode);
  const priscaRel = computeRelativeEffortPct(priscaEffortKm, 50, effortMode);
  const relayScore = computeConsistencyRelayScore([
    {
      id: 'axel',
      name: `${axelName} (${axW4.contract}/sem.)`,
      completedTokens: axW4.done,
      totalTokens: axW4.contract,
    },
    {
      id: 'prisca',
      name: `${priscaName} (${prW4.contract}/sem.)`,
      completedTokens: prW4.done,
      totalTokens: prW4.contract,
    },
    {
      id: 'stephane',
      name: `${stephaneName} (${stW4.contract}/sem.)`,
      completedTokens: stW4.done,
      totalTokens: stW4.contract,
    },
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

  const allOutings = [...store.customOutings, ...LOCAL_OUTINGS_SEED];
  const visibleOutings = filterOutingsByCityAndRadius(allOutings, selectedCity, radiusKm);

  const allVisibleCirclePosts = store.feedPosts.filter(
    (post) =>
      !store.blockedMemberIds.includes(post.authorId) && !store.reportedPostIds.includes(post.id),
  );

  const filteredPosts = allVisibleCirclePosts.filter((post) => {
    if (feedScopeFilter === 'close_friends') {
      return (
        post.authorId === personaId ||
        post.visibility === 'close_friends' ||
        store.closeFriendIds.includes(post.authorId)
      );
    }
    return true;
  });

  const visibleSos = store.sosAlerts.filter((sos) => {
    if (sos.senderId === personaId) return false;
    if (sos.senderId && store.blockedMemberIds.includes(sos.senderId)) return false;
    if (sos.senderId && store.relationOverrides[sos.senderId]?.allowSos === false) return false;
    return true;
  });
  const pendingSos = visibleSos.filter((sos) => !sos.boostedByMe);
  const boostedSos = visibleSos.filter((sos) => sos.boostedByMe);
  const visiblePendingSos = showAllSos ? pendingSos : pendingSos.slice(0, 1);

  const renderRuleToggle = (): JSX.Element => (
    <button
      type="button"
      className={`proto-icon-btn proto-icon-btn--quiet ${ruleOpen ? 'proto-link-action--active' : ''}`.trim()}
      aria-expanded={ruleOpen}
      aria-label="Règle du défi"
      title="Règle du défi"
      onClick={() => setRuleOpen((prev) => !prev)}
    >
      <HelpCircleIcon size={16} />
    </button>
  );

  const incomingReqCount = store.friendRequests.filter((r) => r.direction === 'incoming').length;

  const handleCircleTabKeyDown = useTablistKeyDown(
    ['feed', 'challenges', 'outings', 'friends'] as const,
    subTab,
    setSubTab,
  );
  const handleChallengeTabKeyDown = useTablistKeyDown(
    ['effort', 'relay', 'bingo', 'caps', 'teams', 'coop'] as const,
    activeChallenge,
    (id) => {
      setActiveChallenge(id);
      setRuleOpen(false);
    },
  );

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 3 : Cercle & Défis">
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
                data-myrte-screen="Onglet 3 : Cercle & Défis"
                data-myrte-type="button"
                data-myrte-label="Publier dans mon Cercle"
                onClick={() => {
                  setPrivacyPanelOpen(false);
                  setNewPostOpen((p) => !p);
                }}
              >
                Publier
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
            ['outings', 'Sorties'],
            [
              'friends',
              incomingReqCount > 0
                ? `Amis (${activeFriendsCount}) · ${incomingReqCount}`
                : `Amis (${activeFriendsCount})`,
            ],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            id={`circle-tab-${id}`}
            type="button"
            role="tab"
            tabIndex={subTab === id ? 0 : -1}
            aria-selected={subTab === id}
            aria-controls={`circle-panel-${id}`}
            className={`proto-segment__btn ${subTab === id ? 'proto-segment__btn--active' : ''}`.trim()}
            data-myrte-screen="Onglet 3 : Cercle & Défis"
            data-myrte-type="tab"
            data-myrte-label={label}
            onKeyDown={handleCircleTabKeyDown}
            onClick={() => setSubTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        key={subTab}
        id={`circle-panel-${subTab}`}
        role="tabpanel"
        aria-labelledby={`circle-tab-${subTab}`}
        className="proto-view-pane"
      >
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
                          {commentViewer === 'self'
                            ? `${activeName} (auteur)`
                            : 'Thomas M. (collègue, non-ami de Prisca)'}
                        </strong>
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setCommentViewer((v) => (v === 'self' ? 'thomas' : 'self'))}
                      >
                        Changer l’aperçu
                      </Button>
                    </div>
                  ) : null}

                  <div className="proto-stack-sm proto-mt-2">
                    <span className="proto-field__label">
                      Partage par défaut (synchronisé avec Profil → Confidentialité) :
                    </span>
                    <div className="proto-privacy-matrix">
                      <label className="proto-check-row">
                        <input
                          type="checkbox"
                          checked={store.privacyDefaults.friendsCanSeeSessions}
                          onChange={(e) =>
                            onUpdateStore({
                              ...store,
                              privacyDefaults: {
                                ...store.privacyDefaults,
                                friendsCanSeeSessions: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>Amis : séances partagées</span>
                      </label>
                      <label className="proto-check-row">
                        <input
                          type="checkbox"
                          checked={store.privacyDefaults.closeFriendsCanSeePlanB}
                          onChange={(e) =>
                            onUpdateStore({
                              ...store,
                              privacyDefaults: {
                                ...store.privacyDefaults,
                                closeFriendsCanSeePlanB: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>Amis proches ★ : voir Plan B</span>
                      </label>
                    </div>
                  </div>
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
                    aria-label="Titre de votre publication"
                    placeholder="Titre court (ex. Nouveau parcours autour du château)"
                    value={newPostTitle}
                    onChange={(e) => setNewPostTitle(e.target.value)}
                  />
                  <textarea
                    rows={2}
                    className="proto-textarea"
                    aria-label="Contenu de votre publication"
                    placeholder="Partagez un repère, une photo ou proposez une sortie…"
                    value={newPostText}
                    onChange={(e) => setNewPostText(e.target.value)}
                  />
                  {newPostPhoto ? (
                    <div className="proto-post-photo-preview">
                      <img
                        src={newPostPhoto}
                        alt="Aperçu avant publication"
                        width={640}
                        height={360}
                        className="proto-session-photo"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<XIcon size={14} />}
                        onClick={() => setNewPostPhoto(undefined)}
                      >
                        Retirer photo
                      </Button>
                    </div>
                  ) : null}
                  <div className="proto-inline-between">
                    <div className="proto-actions-row">
                      <select
                        aria-label="Visibilité de la publication"
                        className="proto-select"
                        value={newPostVis}
                        onChange={(e) =>
                          setNewPostVis(e.target.value as 'friends' | 'close_friends')
                        }
                      >
                        <option value="friends">Tous mes Amis</option>
                        <option value="close_friends">Amis proches ★ uniquement</option>
                      </select>
                      <label className="proto-file-label proto-file-label--sm">
                        <CameraIcon size={14} />
                        <span>Ajouter photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="proto-sr-file"
                          onChange={handlePostPhoto}
                        />
                      </label>
                    </div>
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

            <div className="proto-chip-row" role="group" aria-label="Filtrer le fil social">
              <button
                type="button"
                className={`proto-chip ${feedScopeFilter === 'all' ? 'proto-chip--active' : ''}`.trim()}
                onClick={() => setFeedScopeFilter('all')}
              >
                Tout le Cercle ({allVisibleCirclePosts.length})
              </button>
              <button
                type="button"
                className={`proto-chip ${feedScopeFilter === 'close_friends' ? 'proto-chip--active' : ''}`.trim()}
                onClick={() => setFeedScopeFilter('close_friends')}
              >
                <StarIcon size={12} />
                <span>Amis proches uniquement</span>
              </button>
            </div>

            <div className="proto-circle-layout">
              <div className="proto-circle-feed proto-stack">
                {filteredPosts.length === 0 ? (
                  <EmptyState
                    title="Aucune publication sur ce filtre"
                    description="Publiez un repère ou revenez à l’ensemble des échanges du Cercle."
                    actionLabel="Afficher tout le cercle"
                    onAction={() => setFeedScopeFilter('all')}
                  />
                ) : null}

                {filteredPosts.map((post) => {
                  const visibleComments = post.comments.filter((c) => {
                    if (store.blockedMemberIds.includes(c.authorId)) {
                      return false;
                    }
                    if (
                      c.isPrivateForAuthor &&
                      commentViewer !== 'self' &&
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
                  const activeReactions = REACTION_DEFS.filter(
                    (def) => post.reactions[def.kind] > 0,
                  );
                  const isOwnPost = post.authorId === personaId;

                  return (
                    <Card
                      key={post.id}
                      padding="md"
                      data-myrte-screen="Onglet 3 : Cercle & Défis"
                      data-myrte-type="card"
                      data-myrte-label={`Post ${post.authorName}`}
                    >
                      <div className="proto-inline-between">
                        <div className="proto-inline-label">
                          <MemberAvatar
                            memberId={post.authorId}
                            name={post.authorName}
                            avatarUrl={getAvatarForId(post.authorId)}
                          />
                          <div>
                            <strong>{post.authorName}</strong>
                            <div className="proto-history-meta">
                              {post.timeLabel}
                              {post.editedAt ? ' · modifié' : ''}
                              {post.visibility === 'close_friends' ? (
                                <span className="proto-close-inline">
                                  {' '}
                                  · <StarIcon size={11} /> Proches
                                </span>
                              ) : cleanBadgeText(post.authorBadge) &&
                                cleanBadgeText(post.authorBadge) !== 'Tous mes Amis' ? (
                                ` · ${cleanBadgeText(post.authorBadge)}`
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="proto-inline-label">
                          {isOwnPost ? (
                            <>
                              <button
                                type="button"
                                className="proto-icon-btn proto-icon-btn--quiet"
                                aria-label={`Modifier ${post.title}`}
                                onClick={() => {
                                  setEditingPostId(editingPostId === post.id ? null : post.id);
                                  setEditPostTitle(post.title);
                                  setEditPostText(post.summary);
                                }}
                              >
                                <EditIcon size={14} />
                              </button>
                              <button
                                type="button"
                                className="proto-icon-btn proto-icon-btn--quiet proto-icon-btn--danger"
                                aria-label={`Supprimer ${post.title}`}
                                onClick={() =>
                                  onUpdateStore(
                                    deleteFeedPost(store, post.id),
                                    'Publication supprimée.',
                                  )
                                }
                              >
                                <TrashIcon size={14} />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="proto-icon-btn proto-icon-btn--quiet"
                              aria-label={`Signaler ${post.title}`}
                              title="Signaler ce contenu"
                              onClick={() =>
                                setConfirmReportPostId((prev) =>
                                  prev === post.id ? null : post.id,
                                )
                              }
                            >
                              <FlagIcon size={14} />
                            </button>
                          )}
                        </div>
                      </div>

                      {confirmReportPostId === post.id ? (
                        <div
                          className="proto-callout proto-callout--warning proto-mt-2"
                          role="alert"
                        >
                          <div className="proto-inline-between">
                            <span>Masquer et signaler cette publication ?</span>
                            <div className="proto-actions-row">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setConfirmReportPostId(null)}
                              >
                                Annuler
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                  onUpdateStore(reportFeedPost(store, post.id));
                                  setConfirmReportPostId(null);
                                }}
                              >
                                Signaler
                              </Button>
                            </div>
                          </div>
                        </div>
                      ) : null}

                      {editingPostId === post.id ? (
                        <div className="proto-drawer proto-mt-2 proto-stack-sm">
                          <input
                            type="text"
                            aria-label="Modifier le titre de la publication"
                            className="proto-input"
                            value={editPostTitle}
                            onChange={(e) => setEditPostTitle(e.target.value)}
                          />
                          <textarea
                            rows={2}
                            aria-label="Modifier le texte de la publication"
                            className="proto-textarea"
                            value={editPostText}
                            onChange={(e) => setEditPostText(e.target.value)}
                          />
                          <div className="proto-actions-row">
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                onUpdateStore(
                                  editFeedPost(store, post.id, {
                                    title: editPostTitle.trim() || post.title,
                                    summary: editPostText.trim() || post.summary,
                                  }),
                                );
                                setEditingPostId(null);
                              }}
                            >
                              Enregistrer
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingPostId(null)}
                            >
                              Annuler
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <h2 className="proto-card-title proto-mt-3">{post.title}</h2>
                          <p className="proto-card-text">{post.summary}</p>
                        </>
                      )}

                      {post.photoDataUrl ? (
                        <div className="proto-mt-2">
                          <img
                            src={post.photoDataUrl}
                            alt={`Illustration de ${post.title}`}
                            width={640}
                            height={360}
                            loading="lazy"
                            className="proto-session-photo"
                          />
                        </div>
                      ) : null}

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
                          className={`proto-react-pill ${commentOpen ? 'proto-react-pill--active' : ''}`.trim()}
                          aria-expanded={commentOpen}
                          aria-label={`Commenter ${post.title}${visibleComments.length > 0 ? ` (${visibleComments.length})` : ''}`}
                          title="Commenter"
                          onClick={() =>
                            setOpenCommentBoxes((prev) => ({ ...prev, [post.id]: !commentOpen }))
                          }
                        >
                          <MessageSquareIcon size={13} />
                          {visibleComments.length > 0 ? (
                            <span>{visibleComments.length}</span>
                          ) : null}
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
                          {visibleComments.map((comment) => {
                            const canDelete = isOwnPost || comment.authorId === personaId;
                            const isOwnComment = comment.authorId === personaId;
                            const isEditingThisComment = editingCommentId === comment.id;
                            return (
                              <div key={comment.id} className="proto-comment-item">
                                <div className="proto-inline-between">
                                  <strong>
                                    {comment.authorName}
                                    {comment.editedAt ? ' · modifié' : ''}
                                  </strong>
                                  <div className="proto-inline-label">
                                    {comment.isPrivateForAuthor ? (
                                      <StatusBadge tone="info" icon={<LockIcon size={11} />}>
                                        Privé pour l’auteur
                                      </StatusBadge>
                                    ) : null}
                                    {isOwnComment ? (
                                      <button
                                        type="button"
                                        className="proto-icon-btn proto-icon-btn--quiet"
                                        aria-label="Modifier ce commentaire"
                                        onClick={() => {
                                          setEditingCommentId(
                                            isEditingThisComment ? null : comment.id,
                                          );
                                          setEditCommentText(comment.text);
                                        }}
                                      >
                                        <EditIcon size={12} />
                                      </button>
                                    ) : null}
                                    {canDelete ? (
                                      <button
                                        type="button"
                                        className="proto-metric-chip__del"
                                        aria-label="Supprimer ce commentaire"
                                        onClick={() =>
                                          onUpdateStore(
                                            deleteFeedComment(store, post.id, comment.id),
                                          )
                                        }
                                      >
                                        ×
                                      </button>
                                    ) : null}
                                  </div>
                                </div>
                                {isEditingThisComment ? (
                                  <div className="proto-actions-row proto-mt-1">
                                    <input
                                      type="text"
                                      className="proto-input"
                                      aria-label="Modifier votre commentaire"
                                      value={editCommentText}
                                      onChange={(e) => setEditCommentText(e.target.value)}
                                    />
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      onClick={() => {
                                        onUpdateStore(
                                          editFeedComment(
                                            store,
                                            post.id,
                                            comment.id,
                                            editCommentText,
                                          ),
                                        );
                                        setEditingCommentId(null);
                                      }}
                                    >
                                      OK
                                    </Button>
                                  </div>
                                ) : (
                                  <div className="proto-card-text">{comment.text}</div>
                                )}
                              </div>
                            );
                          })}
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
                                placeholder="Ajouter un encouragement…"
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

              <aside
                className="proto-circle-rail proto-stack"
                aria-label="Soutiens du Cercle proche"
              >
                <Card padding="md" variant="subtle">
                  <div className="proto-inline-label">
                    <HeartHandshakeIcon size={16} />
                    <strong>Demander un boost à mes Amis proches</strong>
                  </div>
                  {!store.privacyDefaults.closeFriendsCanReceiveSos ? (
                    <div className="proto-stack-sm proto-mt-2">
                      <p className="proto-history-meta">
                        Envoi SOS désactivé dans Confidentialité.
                      </p>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          onUpdateStore({
                            ...store,
                            privacyDefaults: {
                              ...store.privacyDefaults,
                              closeFriendsCanReceiveSos: true,
                            },
                          })
                        }
                      >
                        Réactiver SOS Amis proches
                      </Button>
                    </div>
                  ) : (
                    <form
                      className="proto-sos-reply-form proto-mt-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!mySosMessage.trim()) return;
                        onUpdateStore(
                          triggerUserSos(
                            store,
                            personaId,
                            activeName,
                            'Séance à venir',
                            mySosMessage,
                          ),
                        );
                        setMySosMessage('');
                      }}
                    >
                      <input
                        type="text"
                        className="proto-input"
                        aria-label="Message SOS coup de mou"
                        placeholder="Petit coup de mou avant la séance…"
                        value={mySosMessage}
                        onChange={(e) => setMySosMessage(e.target.value)}
                      />
                      <Button
                        type="submit"
                        variant="secondary"
                        size="sm"
                        disabled={!mySosMessage.trim()}
                      >
                        SOS
                      </Button>
                    </form>
                  )}
                </Card>

                {visiblePendingSos.map((sos) => {
                  const draft = sosReplyDrafts[sos.id] ?? '';
                  return (
                    <Card
                      key={sos.id}
                      padding="md"
                      variant="highlight"
                      className="proto-sos-card"
                      data-myrte-screen="Onglet 3 : Cercle & Défis"
                      data-myrte-type="card"
                      data-myrte-label={`SOS ${sos.senderName}`}
                    >
                      <div className="proto-inline-between">
                        <div className="proto-inline-label">
                          <MemberAvatar
                            memberId={sos.senderId}
                            name={sos.senderName}
                            avatarUrl={getAvatarForId(sos.senderId)}
                          />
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
                      {sos.message.trim().length > 0 ? (
                        <p className="proto-card-text">« {sos.message} »</p>
                      ) : null}

                      <form
                        className="proto-sos-reply-form proto-mt-3"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const text = draft.trim();
                          if (!text) return;
                          onUpdateStore(sendSosBoostToMember(store, sos.id, text));
                          setSosReplyDrafts((prev) => ({ ...prev, [sos.id]: '' }));
                        }}
                      >
                        <input
                          type="text"
                          className="proto-input"
                          aria-label={`Écrire un mot à ${sos.senderName}`}
                          placeholder={`Écrire un mot à ${sos.senderName.split(' ')[0]}…`}
                          value={draft}
                          onChange={(e) =>
                            setSosReplyDrafts((prev) => ({ ...prev, [sos.id]: e.target.value }))
                          }
                        />
                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          icon={<SendIcon size={14} />}
                          disabled={!draft.trim()}
                        >
                          Envoyer
                        </Button>
                      </form>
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
                            <strong>{sos.senderName}</strong>
                            {sos.boostReply ? ` · « ${sos.boostReply} »` : ''}
                          </span>
                        </div>
                        <StatusBadge tone="success">Soutenu</StatusBadge>
                      </div>
                    ))}
                  </div>
                ) : null}
              </aside>
            </div>
          </div>
        ) : null}

        {subTab === 'challenges' ? (
          <div className="proto-stack">
            <div className="proto-inline-between">
              <div
                className="proto-chip-row proto-chip-row--scroll"
                role="tablist"
                aria-label="Choisir un défi"
              >
                {(
                  [
                    { id: 'effort', label: 'Effort', icon: <TrendingUpIcon size={13} /> },
                    {
                      id: 'relay',
                      label: `Relais · ${relayScore.averagePct} %`,
                      icon: <RefreshCwIcon size={13} />,
                    },
                    {
                      id: 'bingo',
                      label: `Bingo · ${bingoSummary.completedCount}/5`,
                      icon: <CheckSquareIcon size={13} />,
                    },
                    { id: 'caps', label: 'Caps', icon: <TargetIcon size={13} /> },
                    { id: 'teams', label: 'Équipes', icon: <UsersIcon size={13} /> },
                    { id: 'coop', label: 'Collectif', icon: <AwardIcon size={13} /> },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    tabIndex={activeChallenge === item.id ? 0 : -1}
                    aria-selected={activeChallenge === item.id}
                    className={`proto-chip ${activeChallenge === item.id ? 'proto-chip--active' : ''}`.trim()}
                    onKeyDown={handleChallengeTabKeyDown}
                    onClick={() => {
                      setActiveChallenge(item.id);
                      setRuleOpen(false);
                    }}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<PlusIcon size={14} />}
                onClick={() => setCreateChallengeOpen((prev) => !prev)}
              >
                Créer un défi
              </Button>
            </div>

            {createChallengeOpen ? (
              <Card padding="md" variant="subtle" className="proto-stack-sm">
                <h2 className="proto-card-title">Lancer un nouveau défi équilibré</h2>
                <div className="proto-two-cols">
                  <input
                    type="text"
                    className="proto-input"
                    aria-label="Nom du défi"
                    placeholder="Ex. Défi Relais de décembre"
                    value={chgTitle}
                    onChange={(e) => setChgTitle(e.target.value)}
                  />
                  <select
                    aria-label="Format du défi"
                    className="proto-select"
                    value={chgFormat}
                    onChange={(e) => setChgFormat(e.target.value as CustomChallengeItem['format'])}
                  >
                    {Object.entries(CHALLENGE_FORMAT_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="proto-two-cols">
                  <select
                    aria-label="Durée du défi"
                    className="proto-select"
                    value={chgDuration}
                    onChange={(e) => setChgDuration(e.target.value as '1w' | '4w')}
                  >
                    <option value="1w">1 semaine (Lun 00h – Dim 23h59)</option>
                    <option value="4w">4 semaines continues</option>
                  </select>
                  <select
                    aria-label="Démarrage du défi"
                    className="proto-select"
                    value={chgStartMode}
                    onChange={(e) => setChgStartMode(e.target.value as 'today' | 'next_monday')}
                  >
                    <option value="today">Dès aujourd’hui (séances depuis lundi incluses)</option>
                    <option value="next_monday">Lundi prochain</option>
                  </select>
                </div>
                <div className="proto-field">
                  <span className="proto-field__label">
                    Inviter jusqu’à 5 amis ({chgInvitedIds.length} / 5 sélectionnés) :
                  </span>
                  <div className="proto-chip-row">
                    {visibleMembers.slice(0, 6).map((m) => {
                      const picked = chgInvitedIds.includes(m.id);
                      const atLimit = !picked && chgInvitedIds.length >= 5;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={atLimit}
                          className={`proto-chip ${picked ? 'proto-chip--active' : ''}`.trim()}
                          onClick={() =>
                            setChgInvitedIds((prev) =>
                              picked
                                ? prev.filter((id) => id !== m.id)
                                : prev.length < 5
                                  ? [...prev, m.id]
                                  : prev,
                            )
                          }
                        >
                          {m.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="proto-actions-row">
                  <Button variant="primary" size="sm" onClick={handleCreateChallenge}>
                    Lancer le défi
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setCreateChallengeOpen(false)}>
                    Annuler
                  </Button>
                </div>
              </Card>
            ) : null}

            {store.customChallenges.length > 0 ? (
              <div className="proto-stack-sm">
                {store.customChallenges.map((chg) => {
                  const isCreator = chg.createdByPersona === personaId;
                  return (
                    <Card key={chg.id} padding="md" variant="subtle">
                      <div className="proto-inline-between">
                        <div>
                          <strong>{chg.title}</strong>
                          <div className="proto-history-meta">
                            {chg.targetSummary} ·{' '}
                            {chg.duration === '1w' ? '1 semaine' : '4 semaines'} ·{' '}
                            {chg.participantIds.length} participants
                          </div>
                        </div>
                        <div className="proto-actions-row">
                          {isCreator ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Supprimer ${chg.title}`}
                              onClick={() =>
                                onUpdateStore(
                                  leaveCustomChallenge(store, chg.id),
                                  `Défi « ${chg.title} » supprimé.`,
                                )
                              }
                            >
                              Supprimer
                            </Button>
                          ) : (
                            <Button
                              variant={chg.joined ? 'secondary' : 'primary'}
                              size="sm"
                              onClick={() => onUpdateStore(toggleJoinChallenge(store, chg.id))}
                            >
                              {chg.joined ? 'Quitter' : 'Rejoindre'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : null}

            {activeChallenge === 'effort' ? (
              <Card
                padding="lg"
                data-myrte-screen="Onglet 3 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 1 Effort Relatif Pondéré"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">Effort relatif pondéré</h2>
                  <div className="proto-actions-row">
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
                    {renderRuleToggle()}
                  </div>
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

                <div className="proto-stack proto-mt-3">
                  <div>
                    <div className="proto-inline-between proto-card-text myrte-tabular">
                      <span className="proto-inline-label">
                        <MemberAvatar
                          memberId="axel"
                          name={axelName}
                          avatarUrl={getAvatarForId('axel')}
                        />
                        <span>
                          {store.profileOverrides.axel.firstName} · {axelEffortKm} / 25 km
                        </span>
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
                        <MemberAvatar
                          memberId="prisca"
                          name={priscaName}
                          avatarUrl={getAvatarForId('prisca')}
                        />
                        <span>
                          {store.profileOverrides.prisca.firstName} · {priscaEffortKm} / 50 km
                        </span>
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

                <div className="proto-post-footer proto-post-footer--end">
                  <button
                    type="button"
                    className={`proto-link-action ${challengeSimOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={challengeSimOpen}
                    onClick={() => setChallengeSimOpen((prev) => !prev)}
                  >
                    <SlidersIcon size={13} />
                    <span>Enregistrer une sortie</span>
                  </button>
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
                data-myrte-screen="Onglet 3 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 2 Relais de Constance"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">
                    Relais de constance · {relayScore.averagePct} %
                  </h2>
                  {renderRuleToggle()}
                </div>

                <div
                  className={`proto-collapse ${ruleOpen ? 'proto-collapse--open' : ''}`.trim()}
                  aria-hidden={!ruleOpen}
                >
                  <div className="proto-collapse__inner">
                    <p className="proto-card-text proto-mt-2">
                      Calculé en direct sur les séances de la semaine : 2 tenues sur un contrat de 2
                      valent autant que 4 sur 4.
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
                data-myrte-screen="Onglet 3 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 3 Bingo 5 cases"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">
                    Bingo d’équilibre · {bingoSummary.completedCount}/{bingoSummary.totalCount}
                  </h2>
                  {renderRuleToggle()}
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
                data-myrte-screen="Onglet 3 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 4 Caps Croisés"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">Caps croisés</h2>
                  {renderRuleToggle()}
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

                <div className="proto-post-footer proto-post-footer--end">
                  <button
                    type="button"
                    className={`proto-link-action ${capSimOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={capSimOpen}
                    onClick={() => setCapSimOpen((prev) => !prev)}
                  >
                    <SlidersIcon size={13} />
                    <span>Mettre à jour</span>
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
                data-myrte-screen="Onglet 3 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 5 Équipe vs Équipe"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">Équipes équilibrées</h2>
                  <div className="proto-actions-row">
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
                    {renderRuleToggle()}
                  </div>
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
              </Card>
            ) : null}

            {activeChallenge === 'coop' ? (
              <Card
                padding="lg"
                data-myrte-screen="Onglet 3 : Cercle & Défis"
                data-myrte-type="challenge"
                data-myrte-label="Défi 6 Pierre à l'édifice"
              >
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">Pierre à l’édifice</h2>
                  <div className="proto-actions-row">
                    <strong className="myrte-tabular">
                      {coopFiltered.totalSessions} / {coopFiltered.targetSessions}
                    </strong>
                    {renderRuleToggle()}
                  </div>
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

                <div className="proto-post-footer proto-post-footer--end">
                  <button
                    type="button"
                    className={`proto-link-action ${challengeSimOpen ? 'proto-link-action--active' : ''}`.trim()}
                    aria-expanded={challengeSimOpen}
                    onClick={() => setChallengeSimOpen((prev) => !prev)}
                  >
                    <SlidersIcon size={13} />
                    <span>Contribuer</span>
                  </button>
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
                        +1 séance collective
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
            {/* Local Outings + Create Outing + Un-RSVP */}
            <Card
              padding="md"
              data-myrte-screen="Onglet 2 : Cercle & Défis"
              data-myrte-type="card"
              data-myrte-label="Sorties locales sans GPS"
            >
              <div className="proto-inline-between">
                <div className="proto-inline-label">
                  <MapPinIcon size={18} />
                  <h2 className="proto-card-title">Sorties locales (sans GPS)</h2>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<PlusIcon size={14} />}
                  onClick={() => setCreateOutingOpen((prev) => !prev)}
                >
                  Proposer une sortie
                </Button>
              </div>

              {createOutingOpen ? (
                <div className="proto-drawer proto-mt-3 proto-stack-sm">
                  <div className="proto-two-cols">
                    <input
                      type="text"
                      className="proto-input"
                      aria-label="Titre de la sortie"
                      placeholder="Ex. Marche matinale Parc des Bosquets"
                      value={outTitle}
                      onChange={(e) => setOutTitle(e.target.value)}
                    />
                    <select
                      aria-label="Ville de la sortie"
                      className="proto-select"
                      value={outCity}
                      onChange={(e) => setOutCity(e.target.value as LorraineCity)}
                    >
                      {LORRAINE_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="proto-grid proto-grid--3">
                    <select
                      aria-label="Jour de la sortie"
                      className="proto-select"
                      value={outDay}
                      onChange={(e) => setOutDay(e.target.value)}
                    >
                      {[
                        'Lundi',
                        'Mardi',
                        'Mercredi',
                        'Jeudi',
                        'Vendredi',
                        'Samedi',
                        'Dimanche',
                      ].map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      aria-label="Heure fixe"
                      className="proto-input"
                      value={outTime}
                      onChange={(e) => setOutTime(e.target.value)}
                    />
                    <select
                      aria-label="Sport de la sortie"
                      className="proto-select"
                      value={outSportId}
                      onChange={(e) => setOutSportId(e.target.value as SportId)}
                    >
                      {SPORTS_CATALOG.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="proto-two-cols">
                    <input
                      type="number"
                      aria-label="Durée (min)"
                      className="proto-input"
                      value={outMinutes}
                      onChange={(e) => setOutMinutes(e.target.value)}
                    />
                    <input
                      type="number"
                      step="0.5"
                      aria-label="Distance estimée (km)"
                      className="proto-input"
                      value={outKm}
                      onChange={(e) => setOutKm(e.target.value)}
                    />
                  </div>
                  <div className="proto-actions-row">
                    <Button variant="primary" size="sm" onClick={handleCreateOuting}>
                      Publier la sortie locale
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setCreateOutingOpen(false)}>
                      Annuler
                    </Button>
                  </div>
                </div>
              ) : null}

              <div className="proto-filter-bar proto-mt-3">
                <MapPinIcon size={15} className="proto-filter-bar__icon" />
                <select
                  id="outing-city"
                  aria-label="Ville repère"
                  className="proto-select proto-filter-bar__city"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value as LorraineCity)}
                >
                  {LORRAINE_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <input
                  id="outing-radius"
                  aria-label={`Rayon autour de ${selectedCity} : ${radiusKm} km`}
                  type="range"
                  min={5}
                  max={50}
                  step={5}
                  className="proto-filter-bar__range"
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(Number(e.target.value))}
                />
                <span className="proto-filter-bar__km myrte-tabular">{radiusKm} km</span>
              </div>

              <div className="proto-mt-3">
                {visibleOutings.length === 0 ? (
                  <EmptyState
                    title="Aucune sortie dans ce rayon"
                    description="Élargissez le rayon de recherche ou réinitialisez les filtres pour afficher les sorties disponibles."
                    actionLabel="Élargir le rayon (50 km)"
                    onAction={() => setRadiusKm(50)}
                  />
                ) : (
                  <div className="proto-list-group">
                    {visibleOutings.map((outing) => {
                      const joined = store.joinedOutingIds.includes(outing.id);
                      const isCustom = store.customOutings.some((o) => o.id === outing.id);
                      const displayParticipants = isCustom
                        ? joined
                          ? outing.participantsCount
                          : Math.max(0, outing.participantsCount - 1)
                        : outing.participantsCount + (joined ? 1 : 0);
                      return (
                        <div key={outing.id} className="proto-list-row proto-outing-row">
                          <div className="proto-day-chip" aria-hidden="true">
                            <strong>{getShortDayCode(outing.dayLabel)}</strong>
                            <span>{outing.fixedTime}</span>
                          </div>
                          <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                            <strong>{outing.title}</strong>
                            <div className="proto-meta-icons proto-meta-icons--tight">
                              <span className="proto-meta-icon">
                                <MapPinIcon size={12} />
                                <span>{outing.city}</span>
                              </span>
                              <span className="proto-meta-icon">
                                <ClockIcon size={12} />
                                <span>{outing.minutes} min</span>
                              </span>
                              <span className="proto-meta-icon">
                                <UsersIcon size={12} />
                                <span>{displayParticipants}</span>
                              </span>
                            </div>
                          </div>
                          {joined ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={<CheckCircleIcon size={15} />}
                              onClick={() => onUpdateStore(leaveOutingInRoutine(store, outing.id))}
                            >
                              Inscrit · Quitter
                            </Button>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              icon={<PlusIcon size={15} />}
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
                              Rejoindre
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          </div>
        ) : null}

        {subTab === 'friends' ? (
          <div className="proto-stack">
            {/* Incoming / Outgoing Friend Requests */}
            {store.friendRequests.length > 0 ? (
              <Card padding="md">
                <div className="proto-inline-label">
                  <UserPlusIcon size={17} />
                  <h2 className="proto-card-title">
                    Demandes en attente ({store.friendRequests.length})
                  </h2>
                </div>
                <div className="proto-stack-sm proto-mt-2">
                  {store.friendRequests.map((req) => (
                    <div key={req.id} className="proto-list-row">
                      <div>
                        <strong>{req.memberName}</strong> ·{' '}
                        <span className="proto-history-meta">
                          {req.city} · {req.mutualCount} amis en commun
                          {req.kind === 'close_friend' ? ' · Demande Ami proche ★' : ''}
                        </span>
                        {req.note ? <div className="proto-history-meta">{req.note}</div> : null}
                      </div>
                      <div className="proto-actions-row">
                        {req.direction === 'incoming' ? (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => onUpdateStore(acceptFriendRequest(store, req.id))}
                            >
                              Accepter
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onUpdateStore(declineFriendRequest(store, req.id))}
                            >
                              Refuser
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onUpdateStore(declineFriendRequest(store, req.id))}
                          >
                            Annuler demande
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}

            <div className="proto-grid proto-grid--2">
              <Card
                padding="md"
                data-myrte-screen="Onglet 3 : Cercle & Défis"
                data-myrte-type="card"
                data-myrte-label="Invitation et QR Code"
              >
                <div className="proto-inline-label">
                  <QrCodeIcon size={18} />
                  <h2 className="proto-card-title">Inviter un proche</h2>
                </div>
                <div className="proto-qr-row proto-mt-3">
                  <div className="proto-qr-box">{renderStaticInviteQrSvg()}</div>
                  <div className="proto-stack-sm" style={{ flex: '1 1 150px', minWidth: 0 }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={inviteCopied ? <CheckCircleIcon size={14} /> : <CopyIcon size={14} />}
                      onClick={() => {
                        if (typeof navigator !== 'undefined' && 'clipboard' in navigator) {
                          void navigator.clipboard.writeText(
                            `https://myrte-app.axel-momper.fr/invite/${personaId}-cercle`,
                          );
                        }
                        setInviteCopied(true);
                        if (inviteCopiedTimerRef.current !== null) {
                          window.clearTimeout(inviteCopiedTimerRef.current);
                        }
                        inviteCopiedTimerRef.current = window.setTimeout(
                          () => setInviteCopied(false),
                          2500,
                        );
                      }}
                    >
                      {inviteCopied ? 'Lien copié !' : 'Copier le lien'}
                    </Button>
                    <div className="proto-actions-row">
                      <input
                        type="text"
                        className="proto-input"
                        aria-label="Saisir un code ou lien d'invitation"
                        placeholder="Code ami (ex. FLORIAN)"
                        spellCheck={false}
                        value={inviteCodeInput}
                        onChange={(e) => setInviteCodeInput(e.target.value)}
                      />
                      <Button variant="ghost" size="sm" onClick={handleJoinByCode}>
                        Rejoindre
                      </Button>
                    </div>
                    {inviteCodeNotice ? (
                      <span className="proto-history-meta">{inviteCodeNotice}</span>
                    ) : null}
                  </div>
                </div>
              </Card>

              <Card
                padding="md"
                data-myrte-screen="Onglet 3 : Cercle & Défis"
                data-myrte-type="card"
                data-myrte-label="Gestion Amis et Amis proches"
              >
                <div className="proto-inline-between">
                  <div className="proto-inline-label">
                    <UsersIcon size={18} />
                    <h2 className="proto-card-title">Amis ({visibleMembers.length})</h2>
                  </div>
                  <div className="proto-actions-row">
                    {store.removedFriendIds.length > 0 ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowRemovedList((prev) => !prev)}
                      >
                        Retirés ({store.removedFriendIds.length})
                      </Button>
                    ) : null}
                    {store.blockedMemberIds.length > 0 ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowBlockedList((prev) => !prev)}
                      >
                        Bloqués ({store.blockedMemberIds.length})
                      </Button>
                    ) : null}
                  </div>
                </div>
                <input
                  type="search"
                  className="proto-input proto-mt-2"
                  placeholder="Filtrer par prénom ou ville…"
                  aria-label="Filtrer un ami par prénom ou ville"
                  value={friendSearch}
                  onChange={(e) => setFriendSearch(e.target.value)}
                />
                <div className="proto-friends-scroll proto-mt-3">
                  {visibleMembers.map((member) => {
                    const isClose = store.closeFriendIds.includes(member.id);
                    const isPendingStar = store.pendingCloseFriendIds.includes(member.id);
                    const relOpen = openRelationId === member.id;
                    const override = store.relationOverrides[member.id];

                    return (
                      <div key={member.id} className="proto-friend-entry">
                        <div className="proto-friend-row">
                          <div className="proto-inline-label">
                            <MemberAvatar
                              memberId={member.id}
                              name={member.name}
                              avatarUrl={getAvatarForId(member.id)}
                            />
                            <div>
                              <strong>{member.name}</strong>
                              <div className="proto-history-meta">
                                {member.city} ·{' '}
                                {member.group === 'collegues'
                                  ? 'Collègue'
                                  : member.group === 'communaute'
                                    ? 'Cercle'
                                    : 'Famille'}
                                {isPendingStar ? ' · Demande ★ envoyée' : ''}
                              </div>
                            </div>
                          </div>
                          <div className="proto-inline-label">
                            <button
                              type="button"
                              className={`proto-star-btn ${isClose ? 'proto-star-btn--active' : ''}`.trim()}
                              aria-pressed={isClose}
                              aria-label={
                                isClose
                                  ? `Retirer ${member.name} des Amis proches (réciproque)`
                                  : isPendingStar
                                    ? `Demande Ami proche en attente pour ${member.name}`
                                    : `Proposer le lien réciproque Ami proche à ${member.name}`
                              }
                              title={
                                isClose
                                  ? 'Ami proche réciproque ★'
                                  : isPendingStar
                                    ? 'Demande réciproque en attente'
                                    : 'Proposer Ami proche réciproque ★'
                              }
                              onClick={() => {
                                if (isClose) {
                                  setPendingStarChoiceId(null);
                                  setConfirmRemoveStarId(
                                    confirmRemoveStarId === member.id ? null : member.id,
                                  );
                                } else if (isPendingStar) {
                                  setConfirmRemoveStarId(null);
                                  setPendingStarChoiceId((prev) =>
                                    prev === member.id ? null : member.id,
                                  );
                                } else {
                                  onUpdateStore(
                                    toggleCloseFriendReciprocal(store, member.id, 'propose'),
                                  );
                                }
                              }}
                            >
                              <StarIcon size={15} />
                            </button>
                            <button
                              type="button"
                              className="proto-icon-btn proto-icon-btn--quiet"
                              aria-label={`Gérer la relation avec ${member.name}`}
                              onClick={() =>
                                setOpenRelationId((prev) => (prev === member.id ? null : member.id))
                              }
                            >
                              <SlidersIcon size={14} />
                            </button>
                          </div>
                        </div>

                        {pendingStarChoiceId === member.id ? (
                          <div
                            className="proto-callout proto-callout--info proto-mt-1"
                            role="region"
                          >
                            <p className="proto-history-meta">
                              Demande ★ en attente de réciprocité par {member.name}.
                            </p>
                            <div className="proto-actions-row proto-mt-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  onUpdateStore(
                                    toggleCloseFriendReciprocal(store, member.id, 'cancel_pending'),
                                  );
                                  setPendingStarChoiceId(null);
                                }}
                              >
                                Annuler la demande ★
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  onUpdateStore(
                                    toggleCloseFriendReciprocal(
                                      store,
                                      member.id,
                                      'simulate_accept',
                                    ),
                                  );
                                  setPendingStarChoiceId(null);
                                }}
                              >
                                Simuler acceptation
                              </Button>
                            </div>
                          </div>
                        ) : null}

                        {confirmRemoveStarId === member.id ? (
                          <div
                            className="proto-callout proto-callout--info proto-mt-1"
                            role="alert"
                          >
                            <p className="proto-history-meta">
                              Retirer ★ désactive le statut Ami proche des deux côtés (réciprocité).
                            </p>
                            <div className="proto-actions-row proto-mt-1">
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                  onUpdateStore(
                                    toggleCloseFriendReciprocal(store, member.id, 'confirm_remove'),
                                  );
                                  setConfirmRemoveStarId(null);
                                }}
                              >
                                Retirer ★ des deux côtés
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setConfirmRemoveStarId(null)}
                              >
                                Annuler
                              </Button>
                            </div>
                          </div>
                        ) : null}

                        {relOpen ? (
                          <div className="proto-drawer proto-mt-2 proto-stack-sm">
                            <strong>Permissions pour {member.name}</strong>
                            <label className="proto-check-row">
                              <input
                                type="checkbox"
                                checked={override?.allowSos ?? true}
                                onChange={(e) =>
                                  onUpdateStore(
                                    updateRelationOverride(store, member.id, {
                                      allowSos: e.target.checked,
                                    }),
                                  )
                                }
                              />
                              <span>Recevoir ses demandes SOS Coup de mou</span>
                            </label>
                            <label className="proto-check-row">
                              <input
                                type="checkbox"
                                checked={(override?.sharePlanB ?? 'inherit') !== 'deny'}
                                onChange={(e) =>
                                  onUpdateStore(
                                    updateRelationOverride(store, member.id, {
                                      sharePlanB: e.target.checked ? 'allow' : 'deny',
                                    }),
                                  )
                                }
                              />
                              <span>Autoriser l’accès à mon Plan B</span>
                            </label>
                            <div className="proto-actions-row">
                              <Button
                                variant="ghost"
                                size="sm"
                                icon={<UserXIcon size={14} />}
                                onClick={() => {
                                  onUpdateStore(
                                    removeFriend(store, member.id),
                                    `${member.name} retiré(e) de vos amis.`,
                                  );
                                  setOpenRelationId(null);
                                }}
                              >
                                Retirer ami
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                  onUpdateStore(
                                    blockMember(store, member.id),
                                    `${member.name} bloqué(e).`,
                                  );
                                  setOpenRelationId(null);
                                }}
                              >
                                Bloquer
                              </Button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {showRemovedList && store.removedFriendIds.length > 0 ? (
                  <div className="proto-drawer proto-mt-3 proto-stack-sm">
                    <strong>Amis retirés du Cercle</strong>
                    {store.removedFriendIds.map((id) => {
                      const info = allKnownMembers.find((m) => m.id === id);
                      return (
                        <div key={id} className="proto-inline-between">
                          <span>{info?.name ?? id}</span>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onUpdateStore(restoreRemovedFriend(store, id))}
                          >
                            Réintégrer
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {showBlockedList && store.blockedMemberIds.length > 0 ? (
                  <div className="proto-drawer proto-mt-3 proto-stack-sm">
                    <strong>Personnes bloquées</strong>
                    {store.blockedMemberIds.map((id) => {
                      const info = allKnownMembers.find((m) => m.id === id);
                      return (
                        <div key={id} className="proto-inline-between">
                          <span>{info?.name ?? id}</span>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onUpdateStore(unblockMember(store, id))}
                          >
                            Débloquer
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </Card>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

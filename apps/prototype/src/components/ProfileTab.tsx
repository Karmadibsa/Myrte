import { useId, useRef, useState, type ChangeEvent, type JSX } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircleIcon,
  BellIcon,
  Button,
  CameraIcon,
  Card,
  CheckCircleIcon,
  DisclosurePanel,
  DownloadIcon,
  EditIcon,
  FileTextIcon,
  LockIcon,
  LogOutIcon,
  MoonIcon,
  PaletteIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  StatusBadge,
  SunIcon,
  TrashIcon,
  WifiOffIcon,
  XIcon,
} from '@myrte/ui';
import type { FeedbackWidgetMode } from '../feedback/feedback-types';
import { LORRAINE_CITIES, type LorraineCity } from '../social/challenge-scoring';
import { SPORTS_CATALOG, type ActivePersonaId, type SportId } from '../data/cercle-axel-seed';
import {
  ACCENT_THEME_OPTIONS,
  getPersonaInfo,
  type CoachToneId,
  type ThemeMode,
  type UiCustomizationPrefs,
  type UiDensityId,
} from '../state/prototype-state';
import {
  deleteAccountDemo,
  getPersonaStudy,
  reEnrollInStudy,
  signOutDemo,
  updateProfileIdentity,
  withdrawFromStudy,
  type CommentPrivacyMode,
  type PrototypeStoreState,
  type QuietHoursWindow,
  type StudyWithdrawalRecord,
} from '../state/prototype-store';
import { downloadPersonalExportCsv, downloadPersonalExportJson } from '../utils/personal-export';
import { useDialogFocusTrap, useTablistKeyDown } from '../utils/a11y-hooks';
import type { AuthModalMode } from './AuthFlowModal';
import type { LegalDocTabId } from './LegalDocsModal';
import { MemberAvatar } from './MemberAvatar';

export interface ProfileTabProps {
  personaId: ActivePersonaId;
  theme: ThemeMode;
  feedbackCount: number;
  store: PrototypeStoreState;
  uiCustomization: UiCustomizationPrefs;
  onChangeUiCustomization: (next: UiCustomizationPrefs) => void;
  onUpdateStore: (next: PrototypeStoreState) => void;
  onToggleTheme: () => void;
  onOpenFeedback: (mode: FeedbackWidgetMode) => void;
  onOpenAuth: (mode: AuthModalMode) => void;
  onOpenLegalDoc: (doc: LegalDocTabId) => void;
  onResetDemo: () => void;
}

export type ProfileSubTab = 'account' | 'privacy' | 'device';

const COACH_TONE_OPTIONS: readonly { id: CoachToneId; label: string; sample: string }[] = [
  {
    id: 'apaisant',
    label: 'Apaisant',
    sample: 'Soirée chargée ? Un Plan B de 20 min préserve votre élan sans forcer.',
  },
  {
    id: 'encourageant',
    label: 'Encourageant',
    sample: 'Déjà deux séances tenues : 20 minutes ce soir gardent le rythme intact !',
  },
  {
    id: 'factuel',
    label: 'Factuel',
    sample: 'Créneau initial 45 min. Plan B prêt : 20 min EF. Aucun impact sur le repos choisi.',
  },
];

export function ProfileTab({
  personaId,
  theme,
  feedbackCount,
  store,
  uiCustomization,
  onChangeUiCustomization,
  onUpdateStore,
  onToggleTheme,
  onOpenFeedback,
  onOpenAuth,
  onOpenLegalDoc,
  onResetDemo,
}: ProfileTabProps): JSX.Element {
  const personaInfo = getPersonaInfo(personaId);
  const profile = store.profileOverrides[personaId];
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const notifPrefs = store.notificationPrefs;
  const personaStudy = getPersonaStudy(store, personaId);

  const [subTab, setSubTab] = useState<ProfileSubTab>('account');
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftFirst, setDraftFirst] = useState(profile.firstName);
  const [draftLast, setDraftLast] = useState(profile.lastName);
  const [draftHandle, setDraftHandle] = useState(profile.handle);
  const [draftCity, setDraftCity] = useState(profile.city);
  const [draftRadius, setDraftRadius] = useState(profile.radiusKm);
  const [draftWhy, setDraftWhy] = useState(profile.whyText);
  const [draftMoment, setDraftMoment] = useState(profile.weeklyReviewMoment);
  const [draftSports, setDraftSports] = useState<SportId[]>(profile.favoriteSports);
  const [draftAvatar, setDraftAvatar] = useState<string | undefined>(profile.avatarDataUrl);
  const [profileSavedNotice, setProfileSavedNotice] = useState<string | null>(null);

  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawDataChoice, setWithdrawDataChoice] = useState<StudyWithdrawalRecord['dataChoice']>(
    'purge_before_publication',
  );
  const [withdrawReason, setWithdrawReason] = useState('');

  const [signOutWarningOpen, setSignOutWarningOpen] = useState(false);
  const [deleteAccountModalOpen, setDeleteAccountModalOpen] = useState(false);
  const [deleteUnderstood, setDeleteUnderstood] = useState(false);
  const [deleteConfirmWord, setDeleteConfirmWord] = useState('');

  const withdrawDialogRef = useRef<HTMLDivElement | null>(null);
  const deleteDialogRef = useRef<HTMLDivElement | null>(null);

  const avatarInputId = useId();
  const firstInputId = useId();
  const lastInputId = useId();
  const handleInputId = useId();

  useDialogFocusTrap(withdrawModalOpen, withdrawDialogRef, () => setWithdrawModalOpen(false));
  useDialogFocusTrap(deleteAccountModalOpen, deleteDialogRef, () =>
    setDeleteAccountModalOpen(false),
  );
  const handleProfileTabKeyDown = useTablistKeyDown<ProfileSubTab>(
    ['account', 'privacy', 'device'],
    subTab,
    setSubTab,
  );

  const activeToneSample =
    COACH_TONE_OPTIONS.find((item) => item.id === uiCustomization.coachTone)?.sample ??
    COACH_TONE_OPTIONS[0]!.sample;

  const openProfileEditor = (): void => {
    setDraftFirst(profile.firstName);
    setDraftLast(profile.lastName);
    setDraftHandle(profile.handle);
    setDraftCity(profile.city);
    setDraftRadius(profile.radiusKm);
    setDraftWhy(profile.whyText);
    setDraftMoment(profile.weeklyReviewMoment);
    setDraftSports(profile.favoriteSports);
    setDraftAvatar(profile.avatarDataUrl);
    setEditingProfile(true);
    setProfileSavedNotice(null);
  };

  const handleAvatarFile = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (): void => {
    onUpdateStore(
      updateProfileIdentity(store, personaId, {
        firstName: draftFirst.trim() || profile.firstName,
        lastName: draftLast.trim() || profile.lastName,
        handle: draftHandle.trim() || profile.handle,
        city: draftCity,
        radiusKm: draftRadius,
        whyText: draftWhy.trim(),
        weeklyReviewMoment: draftMoment.trim() || profile.weeklyReviewMoment,
        favoriteSports: draftSports.length > 0 ? draftSports : ['running'],
        ...(draftAvatar !== undefined ? { avatarDataUrl: draftAvatar } : {}),
      }),
    );
    setEditingProfile(false);
    setProfileSavedNotice('Profil mis à jour.');
  };

  const toggleSportPref = (sportId: SportId): void => {
    setDraftSports((prev) =>
      prev.includes(sportId) ? prev.filter((item) => item !== sportId) : [...prev, sportId],
    );
  };

  const handleRequestSignOut = (): void => {
    if (store.offlineDemo.pendingSyncCount > 0 || store.authDemo.hasUnsyncedDrafts) {
      setSignOutWarningOpen(true);
      return;
    }
    onUpdateStore(signOutDemo(store));
  };

  const withdrawModal = withdrawModalOpen ? (
    <div className="proto-modal-backdrop" data-myrte-feedback-ui="true">
      <button
        type="button"
        className="proto-modal-scrim"
        tabIndex={-1}
        aria-label="Fermer la confirmation de retrait d'étude"
        onClick={() => setWithdrawModalOpen(false)}
      />
      <Card
        padding="lg"
        variant="default"
        className="proto-modal-card"
        as="section"
        aria-label="Retrait de l’étude pilote"
      >
        <div
          ref={withdrawDialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="withdraw-study-title"
        >
          <div className="proto-modal-header">
            <div className="proto-inline-label">
              <ShieldCheckIcon size={18} />
              <h2 id="withdraw-study-title" className="proto-modal-title">
                Me retirer de l’étude pilote
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<XIcon size={16} />}
              onClick={() => setWithdrawModalOpen(false)}
            >
              Fermer
            </Button>
          </div>
          <div className="proto-modal-body">
            <div className="proto-callout proto-callout--info">
              <strong>Votre compte Myrte reste intégralement actif.</strong>
              <p className="proto-card-text proto-mt-1">
                Seule votre participation aux questionnaires et jeux d’analyse académiques s’arrête
                immédiatement. Vous conservez vos séances, votre Cercle, vos objectifs et votre
                Bilan.
              </p>
            </div>

            <div className="proto-field">
              <span className="proto-field__label">
                Que faire des réponses d’étude déjà saisies ?
              </span>
              <div className="proto-radio-card">
                <input
                  id="withdraw-purge"
                  type="radio"
                  name="withdraw-data-choice"
                  checked={withdrawDataChoice === 'purge_before_publication'}
                  onChange={() => setWithdrawDataChoice('purge_before_publication')}
                />
                <label htmlFor="withdraw-purge">
                  <strong>Purger mes réponses d’étude avant l’analyse</strong>
                  <span className="proto-history-meta" style={{ display: 'block' }}>
                    Efface T0/J14/J28/J42+ et exclut votre code participant des exports recherche.
                  </span>
                </label>
              </div>
              <div className="proto-radio-card">
                <input
                  id="withdraw-keep"
                  type="radio"
                  name="withdraw-data-choice"
                  checked={withdrawDataChoice === 'keep_anonymized'}
                  onChange={() => setWithdrawDataChoice('keep_anonymized')}
                />
                <label htmlFor="withdraw-keep">
                  <strong>Conserver uniquement les données déjà anonymisées jusqu’ici</strong>
                  <span className="proto-history-meta" style={{ display: 'block' }}>
                    Arrête tous les questionnaires futurs sans effacer l’historique déjà validé.
                  </span>
                </label>
              </div>
            </div>

            <div className="proto-field">
              <label htmlFor="withdraw-reason-input" className="proto-field__label">
                Motif facultatif (pour le bilan méthodologique)
              </label>
              <textarea
                id="withdraw-reason-input"
                rows={2}
                className="proto-textarea"
                placeholder="Facultatif : manque de temps, questionnaires trop longs…"
                value={withdrawReason}
                onChange={(e) => setWithdrawReason(e.target.value)}
              />
            </div>

            <div className="proto-modal-footer">
              <Button variant="ghost" onClick={() => setWithdrawModalOpen(false)}>
                Annuler
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  onUpdateStore(
                    withdrawFromStudy(store, withdrawDataChoice, withdrawReason, personaId),
                  );
                  setWithdrawModalOpen(false);
                }}
              >
                Confirmer mon retrait de l’étude
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  ) : null;

  const deleteAccountModal = deleteAccountModalOpen ? (
    <div className="proto-modal-backdrop" data-myrte-feedback-ui="true">
      <button
        type="button"
        className="proto-modal-scrim"
        tabIndex={-1}
        aria-label="Fermer la confirmation de suppression de compte"
        onClick={() => setDeleteAccountModalOpen(false)}
      />
      <Card
        padding="lg"
        variant="default"
        className="proto-modal-card"
        as="section"
        aria-label="Suppression définitive du compte"
      >
        <div
          ref={deleteDialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
        >
          <div className="proto-modal-header">
            <div className="proto-inline-label">
              <AlertCircleIcon size={18} />
              <h2 id="delete-account-title" className="proto-modal-title">
                Supprimer définitivement mon compte
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<XIcon size={16} />}
              onClick={() => setDeleteAccountModalOpen(false)}
            >
              Fermer
            </Button>
          </div>
          <div className="proto-modal-body">
            <div className="proto-callout proto-callout--warning">
              <strong>Action irréversible (distincte du retrait de l’étude)</strong>
              <p className="proto-card-text proto-mt-1">
                Efface immédiatement votre profil, votre historique de séances, vos objectifs, vos
                publications, vos photos et les brouillons locaux de cet appareil.
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              icon={<DownloadIcon size={14} />}
              onClick={() => downloadPersonalExportJson(personaId, store)}
            >
              Télécharger d’abord une copie JSON (RGPD Art. 20)
            </Button>

            <label className="proto-check-row">
              <input
                type="checkbox"
                checked={deleteUnderstood}
                onChange={(e) => setDeleteUnderstood(e.target.checked)}
              />
              <span>Je comprends que cette suppression est immédiate et irréversible.</span>
            </label>

            <div className="proto-field">
              <label htmlFor="delete-confirm-word" className="proto-field__label">
                Tapez <strong>SUPPRIMER</strong> pour confirmer
              </label>
              <input
                id="delete-confirm-word"
                type="text"
                className="proto-input"
                placeholder="SUPPRIMER"
                value={deleteConfirmWord}
                onChange={(e) => setDeleteConfirmWord(e.target.value)}
              />
            </div>

            <div className="proto-modal-footer">
              <Button variant="ghost" onClick={() => setDeleteAccountModalOpen(false)}>
                Annuler
              </Button>
              <Button
                variant="danger"
                icon={<TrashIcon size={15} />}
                disabled={
                  !deleteUnderstood || deleteConfirmWord.trim().toUpperCase() !== 'SUPPRIMER'
                }
                onClick={() => {
                  setDeleteAccountModalOpen(false);
                  onUpdateStore(deleteAccountDemo(store));
                }}
              >
                Supprimer mon compte
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  ) : null;

  const studyBadgeLabel = personaStudy.optIn
    ? personaId === 'axel'
      ? 'Créateur (hors stats · démo)'
      : personaId === 'prisca'
        ? 'Active (P01)'
        : personaId === 'stephane'
          ? 'Active (P02)'
          : 'Active (P11)'
    : personaStudy.status === 'withdrawn'
      ? 'Retirée'
      : 'Hors étude';

  return (
    <div className="proto-stack proto-profile-wrap" data-myrte-screen="Onglet 5 : Profil">
      <div className="proto-page-head">
        <div className="proto-inline-between">
          <h1 className="proto-page-title">Profil &amp; réglages</h1>
          <StatusBadge tone="neutral">{store.authDemo.email || 'Session démo locale'}</StatusBadge>
        </div>
      </div>

      <div className="proto-segment" role="tablist" aria-label="Sous-sections du Profil">
        {(
          [
            ['account', 'Compte & préférences'],
            ['privacy', 'Confidentialité & étude'],
            ['device', 'Appareil & aide'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            id={`profile-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            aria-controls={`profile-panel-${id}`}
            tabIndex={subTab === id ? 0 : -1}
            className={`proto-segment__btn ${subTab === id ? 'proto-segment__btn--active' : ''}`.trim()}
            data-myrte-screen="Onglet 5 : Profil"
            data-myrte-type="tab"
            data-myrte-label={label}
            onKeyDown={handleProfileTabKeyDown}
            onClick={() => setSubTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        key={subTab}
        id={`profile-panel-${subTab}`}
        role="tabpanel"
        aria-labelledby={`profile-tab-${subTab}`}
        className="proto-view-pane proto-stack"
      >
        {subTab === 'account' ? (
          <>
            {/* Identity Card + Inline Editor */}
            <Card padding="md" className="proto-settings-card">
              <div className="proto-inline-between">
                <div className="proto-inline-label">
                  <MemberAvatar
                    memberId={personaId}
                    name={fullName}
                    avatarUrl={profile.avatarDataUrl}
                    size="lg"
                  />
                  <div>
                    <strong style={{ fontSize: 'var(--text-title)' }}>{fullName}</strong>
                    <div className="proto-history-meta">
                      @{profile.handle.replace(/^@/, '')} · {profile.city} (+{profile.radiusKm} km)
                      · {personaInfo.rhythmSummary}
                    </div>
                  </div>
                </div>
                <div className="proto-actions-row">
                  {personaId === 'new_user' ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        onUpdateStore({
                          ...store,
                          onboardingDemo: {
                            ...store.onboardingDemo,
                            completed: false,
                          },
                        })
                      }
                    >
                      Revoir l’assistant J0
                    </Button>
                  ) : null}
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<EditIcon size={14} />}
                    onClick={() =>
                      editingProfile ? setEditingProfile(false) : openProfileEditor()
                    }
                  >
                    {editingProfile ? 'Annuler' : 'Modifier mon profil'}
                  </Button>
                </div>
              </div>

              {store.authDemo.lastPasswordChangedAt ? (
                <p className="proto-history-meta">
                  Mot de passe modifié le{' '}
                  {new Date(store.authDemo.lastPasswordChangedAt).toLocaleDateString('fr-FR')}.
                </p>
              ) : null}

              {profile.whyText ? (
                <p className="proto-card-text">
                  <strong>Mon cap personnel :</strong> « {profile.whyText} » · Bilan :{' '}
                  {profile.weeklyReviewMoment}
                </p>
              ) : null}

              {profileSavedNotice ? (
                <StatusBadge tone="success" icon={<CheckCircleIcon size={13} />}>
                  {profileSavedNotice}
                </StatusBadge>
              ) : null}

              {editingProfile ? (
                <div className="proto-edit-panel proto-stack-sm">
                  <div className="proto-two-cols">
                    <div className="proto-field">
                      <label htmlFor={firstInputId} className="proto-field__label">
                        Prénom
                      </label>
                      <input
                        id={firstInputId}
                        type="text"
                        className="proto-input"
                        value={draftFirst}
                        onChange={(e) => setDraftFirst(e.target.value)}
                      />
                    </div>
                    <div className="proto-field">
                      <label htmlFor={lastInputId} className="proto-field__label">
                        Nom
                      </label>
                      <input
                        id={lastInputId}
                        type="text"
                        className="proto-input"
                        value={draftLast}
                        onChange={(e) => setDraftLast(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="proto-two-cols">
                    <div className="proto-field">
                      <label htmlFor={handleInputId} className="proto-field__label">
                        Identifiant social (@handle)
                      </label>
                      <input
                        id={handleInputId}
                        type="text"
                        spellCheck={false}
                        autoComplete="username"
                        className="proto-input"
                        value={draftHandle}
                        onChange={(e) => setDraftHandle(e.target.value)}
                      />
                    </div>
                    <div className="proto-field">
                      <label htmlFor="profile-city-select" className="proto-field__label">
                        Ville repère (sans GPS)
                      </label>
                      <select
                        id="profile-city-select"
                        className="proto-select"
                        value={draftCity}
                        onChange={(e) => setDraftCity(e.target.value as LorraineCity)}
                      >
                        {LORRAINE_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="proto-field">
                    <label htmlFor="profile-radius-range" className="proto-field__label">
                      Rayon sorties locales : {draftRadius} km
                    </label>
                    <input
                      id="profile-radius-range"
                      type="range"
                      min={5}
                      max={50}
                      step={5}
                      value={draftRadius}
                      onChange={(e) => setDraftRadius(Number(e.target.value))}
                    />
                  </div>

                  <div className="proto-field">
                    <span className="proto-field__label">Sports favoris</span>
                    <div className="proto-chip-row">
                      {SPORTS_CATALOG.map((sport) => {
                        const active = draftSports.includes(sport.id);
                        return (
                          <button
                            key={sport.id}
                            type="button"
                            className={`proto-chip ${active ? 'proto-chip--active' : ''}`.trim()}
                            aria-pressed={active}
                            onClick={() => toggleSportPref(sport.id)}
                          >
                            {sport.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="proto-two-cols">
                    <div className="proto-field">
                      <label htmlFor="profile-why-input" className="proto-field__label">
                        Pourquoi personnel (privé)
                      </label>
                      <input
                        id="profile-why-input"
                        type="text"
                        className="proto-input"
                        value={draftWhy}
                        onChange={(e) => setDraftWhy(e.target.value)}
                      />
                    </div>
                    <div className="proto-field">
                      <label htmlFor="profile-moment-input" className="proto-field__label">
                        Moment bilan hebdomadaire
                      </label>
                      <input
                        id="profile-moment-input"
                        type="text"
                        className="proto-input"
                        value={draftMoment}
                        onChange={(e) => setDraftMoment(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="proto-inline-between">
                    <label htmlFor={avatarInputId} className="proto-file-label">
                      <CameraIcon size={15} />
                      <span>Changer la photo de profil</span>
                      <input
                        id={avatarInputId}
                        type="file"
                        accept="image/*"
                        className="proto-sr-file"
                        onChange={handleAvatarFile}
                      />
                    </label>
                    <div className="proto-actions-row">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onOpenAuth('change_password')}
                      >
                        Changer mot de passe
                      </Button>
                      <Button variant="primary" size="sm" onClick={handleSaveProfile}>
                        Enregistrer
                      </Button>
                    </div>
                  </div>
                </div>
              ) : null}
            </Card>

            {/* Personalization */}
            <Card
              padding="md"
              className="proto-settings-card"
              data-myrte-screen="Onglet 5 : Profil"
              data-myrte-type="card"
              data-myrte-label="Personnalisation apparence et ton"
            >
              <div className="proto-settings-head">
                <PaletteIcon size={17} />
                <h2 className="proto-card-title">Personnalisation</h2>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Thème d’affichage</strong>
                  <p className="proto-history-meta">
                    Clair pierre chaude ou sombre anthracite reposant.
                  </p>
                </div>
                <div className="proto-segment" role="group" aria-label="Thème d'affichage">
                  <button
                    type="button"
                    className={`proto-segment__btn ${theme === 'light' ? 'proto-segment__btn--active' : ''}`.trim()}
                    aria-pressed={theme === 'light'}
                    onClick={() => theme !== 'light' && onToggleTheme()}
                  >
                    <SunIcon size={14} />
                    <span>Clair</span>
                  </button>
                  <button
                    type="button"
                    className={`proto-segment__btn ${theme === 'dark' ? 'proto-segment__btn--active' : ''}`.trim()}
                    aria-pressed={theme === 'dark'}
                    onClick={() => theme !== 'dark' && onToggleTheme()}
                  >
                    <MoonIcon size={14} />
                    <span>Sombre</span>
                  </button>
                </div>
              </div>

              <div className="proto-settings-row proto-settings-row--col">
                <div className="proto-settings-row__info">
                  <strong>Teinte d’accentuation</strong>
                  <p className="proto-history-meta">
                    Quatre nuances botaniques et minérales sobres, lisibles en mode clair comme
                    sombre.
                  </p>
                </div>
                <div
                  className="proto-accent-grid"
                  role="group"
                  aria-label="Choisir une nuance visuelle"
                >
                  {ACCENT_THEME_OPTIONS.map((option) => {
                    const active = uiCustomization.accentTheme === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        className={`proto-accent-tile ${active ? 'proto-accent-tile--active' : ''}`.trim()}
                        onClick={() =>
                          onChangeUiCustomization({ ...uiCustomization, accentTheme: option.id })
                        }
                      >
                        <span
                          className="proto-accent-tile__swatch"
                          style={{ background: option.swatchHex }}
                          aria-hidden="true"
                        />
                        <span className="proto-accent-tile__label">{option.label}</span>
                        {active ? (
                          <CheckCircleIcon size={14} className="proto-accent-tile__check" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Densité d’affichage</strong>
                  <p className="proto-history-meta">
                    Aérée par défaut ou resserrée pour tout voir d’un coup.
                  </p>
                </div>
                <div className="proto-segment" role="group" aria-label="Densité de l’interface">
                  {(
                    [
                      ['comfortable', 'Confortable'],
                      ['compact', 'Compact'],
                    ] as [UiDensityId, string][]
                  ).map(([densityId, label]) => (
                    <button
                      key={densityId}
                      type="button"
                      className={`proto-segment__btn ${uiCustomization.uiDensity === densityId ? 'proto-segment__btn--active' : ''}`.trim()}
                      aria-pressed={uiCustomization.uiDensity === densityId}
                      onClick={() =>
                        onChangeUiCustomization({ ...uiCustomization, uiDensity: densityId })
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Ton des messages</strong>
                  <p className="proto-history-meta">
                    Adapte la formulation dans Aujourd’hui et les alertes.
                  </p>
                </div>
                <div className="proto-segment" role="group" aria-label="Ton des messages">
                  {COACH_TONE_OPTIONS.map((tone) => (
                    <button
                      key={tone.id}
                      type="button"
                      className={`proto-segment__btn ${uiCustomization.coachTone === tone.id ? 'proto-segment__btn--active' : ''}`.trim()}
                      aria-pressed={uiCustomization.coachTone === tone.id}
                      onClick={() =>
                        onChangeUiCustomization({ ...uiCustomization, coachTone: tone.id })
                      }
                    >
                      {tone.label}
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            {/* Notifications & Emails */}
            <Card
              padding="md"
              className="proto-settings-card"
              data-myrte-screen="Onglet 5 : Profil"
              data-myrte-type="card"
              data-myrte-label="Réglages notifications sobres"
            >
              <div className="proto-settings-head">
                <BellIcon size={17} />
                <h2 className="proto-card-title">Notifications sobres &amp; e-mails</h2>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Notifications Web Push sur cet appareil</strong>
                  <p className="proto-history-meta">
                    Activées uniquement sur demande explicite, sans donnée personnelle dans les
                    alertes.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifPrefs.webPushEnabled}
                  aria-label="Activer les notifications Web Push"
                  className="proto-switch-btn"
                  onClick={() =>
                    onUpdateStore({
                      ...store,
                      notificationPrefs: {
                        ...notifPrefs,
                        webPushEnabled: !notifPrefs.webPushEnabled,
                      },
                    })
                  }
                >
                  <span
                    className={`proto-switch ${notifPrefs.webPushEnabled ? 'proto-switch--on' : ''}`.trim()}
                  >
                    <span className="proto-switch__thumb" />
                  </span>
                </button>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Coup de mou d’un ami proche</strong>
                  <p className="proto-history-meta">
                    Seuls vos proches marqués en favoris réciproques déclenchent cette alerte.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifPrefs.sosCloseFriends}
                  aria-label="Notification coup de mou d'un ami proche"
                  className="proto-switch-btn"
                  onClick={() =>
                    onUpdateStore({
                      ...store,
                      notificationPrefs: {
                        ...notifPrefs,
                        sosCloseFriends: !notifPrefs.sosCloseFriends,
                      },
                    })
                  }
                >
                  <span
                    className={`proto-switch ${notifPrefs.sosCloseFriends ? 'proto-switch--on' : ''}`.trim()}
                  >
                    <span className="proto-switch__thumb" />
                  </span>
                </button>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Point calme du dimanche</strong>
                  <p className="proto-history-meta">
                    Une seule notification hebdomadaire pour ajuster votre semaine suivante.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifPrefs.sundayWrapUp}
                  aria-label="Notification point calme du dimanche"
                  className="proto-switch-btn"
                  onClick={() =>
                    onUpdateStore({
                      ...store,
                      notificationPrefs: { ...notifPrefs, sundayWrapUp: !notifPrefs.sundayWrapUp },
                    })
                  }
                >
                  <span
                    className={`proto-switch ${notifPrefs.sundayWrapUp ? 'proto-switch--on' : ''}`.trim()}
                  >
                    <span className="proto-switch__thumb" />
                  </span>
                </button>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Rappel discret avec Plan B</strong>
                  <p className="proto-history-meta">
                    Proposé uniquement avant vos créneaux choisis.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifPrefs.gentleSlotReminder}
                  aria-label="Rappel discret avant un créneau"
                  className="proto-switch-btn"
                  onClick={() =>
                    onUpdateStore({
                      ...store,
                      notificationPrefs: {
                        ...notifPrefs,
                        gentleSlotReminder: !notifPrefs.gentleSlotReminder,
                      },
                    })
                  }
                >
                  <span
                    className={`proto-switch ${notifPrefs.gentleSlotReminder ? 'proto-switch--on' : ''}`.trim()}
                  >
                    <span className="proto-switch__thumb" />
                  </span>
                </button>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Heures silencieuses</strong>
                  <p className="proto-history-meta">Aucune alerte poussée pendant cette plage.</p>
                </div>
                <select
                  aria-label="Plage d'heures silencieuses"
                  className="proto-input"
                  style={{ width: 'auto', minWidth: '170px' }}
                  value={notifPrefs.quietHours}
                  onChange={(e) =>
                    onUpdateStore({
                      ...store,
                      notificationPrefs: {
                        ...notifPrefs,
                        quietHours: e.target.value as QuietHoursWindow,
                      },
                    })
                  }
                >
                  <option value="21:30 - 07:30">21h30 – 07h30</option>
                  <option value="22:00 - 08:00">22h00 – 08h00</option>
                  <option value="off">Désactivées</option>
                </select>
              </div>

              <div className="proto-notif-preview" role="status" aria-live="polite">
                <div className="proto-notif-preview__head">
                  <BellIcon size={14} />
                  <span>Aperçu selon votre ton ({uiCustomization.coachTone})</span>
                </div>
                <p className="proto-notif-preview__body">{activeToneSample}</p>
              </div>

              <div className="proto-settings-row proto-settings-row--disclosure">
                <DisclosurePanel
                  title="Les 4 e-mails transactionnels Myrte (zéro publicité)"
                  icon={<LockIcon size={15} />}
                >
                  <div className="proto-stack-sm">
                    <div className="proto-inline-between">
                      <span>1. Authentification et récupération de compte</span>
                      <StatusBadge tone="neutral">Obligatoire</StatusBadge>
                    </div>
                    <label className="proto-check-row">
                      <input
                        type="checkbox"
                        checked={store.emailPrefs.circleInvites}
                        onChange={(e) =>
                          onUpdateStore({
                            ...store,
                            emailPrefs: { ...store.emailPrefs, circleInvites: e.target.checked },
                          })
                        }
                      />
                      <span>2. Invitations Cercle envoyées / reçues</span>
                    </label>
                    <label className="proto-check-row">
                      <input
                        type="checkbox"
                        checked={store.emailPrefs.studyMilestones}
                        onChange={(e) =>
                          onUpdateStore({
                            ...store,
                            emailPrefs: { ...store.emailPrefs, studyMilestones: e.target.checked },
                          })
                        }
                      />
                      <span>3. Ouverture des jalons J14 / J28 (si participation étude active)</span>
                    </label>
                    <label className="proto-check-row">
                      <input
                        type="checkbox"
                        checked={store.emailPrefs.feedbackReceipt}
                        onChange={(e) =>
                          onUpdateStore({
                            ...store,
                            emailPrefs: { ...store.emailPrefs, feedbackReceipt: e.target.checked },
                          })
                        }
                      />
                      <span>4. Accusé d’un signalement « Bug ou idée ? »</span>
                    </label>
                  </div>
                </DisclosurePanel>
              </div>
            </Card>
          </>
        ) : null}

        {subTab === 'privacy' ? (
          <>
            {/* Privacy defaults + Study Withdrawal + RGPD Export */}
            <Card padding="md" className="proto-settings-card">
              <div className="proto-settings-head">
                <ShieldCheckIcon size={17} />
                <h2 className="proto-card-title">Confidentialité, Étude &amp; RGPD</h2>
              </div>

              <div
                className="proto-settings-row"
                data-myrte-screen="Onglet 5 : Profil"
                data-myrte-type="card"
                data-myrte-label="Confidentialité commentaires"
              >
                <div className="proto-settings-row__info">
                  <strong>Commentaires entre non-amis</strong>
                  <p className="proto-history-meta">Salon convivial ou cloisonné entre non-amis.</p>
                </div>
                <div className="proto-segment" role="group" aria-label="Confidentialité du Cercle">
                  {(
                    [
                      ['salon_convivial', 'Salon convivial'],
                      ['cloisonne', 'Cloisonné'],
                    ] as [CommentPrivacyMode, string][]
                  ).map(([modeId, label]) => (
                    <button
                      key={modeId}
                      type="button"
                      className={`proto-segment__btn ${store.commentPrivacy === modeId ? 'proto-segment__btn--active' : ''}`.trim()}
                      aria-pressed={store.commentPrivacy === modeId}
                      onClick={() => onUpdateStore({ ...store, commentPrivacy: modeId })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="proto-settings-row proto-settings-row--disclosure">
                <DisclosurePanel
                  title="Visibilité par défaut : Amis vs Amis proches ★"
                  icon={<ShieldCheckIcon size={15} />}
                >
                  <div className="proto-stack-sm">
                    <div className="proto-field">
                      <label htmlFor="default-vis-select" className="proto-field__label">
                        Visibilité par défaut des nouvelles séances &amp; publications
                      </label>
                      <select
                        id="default-vis-select"
                        className="proto-select"
                        value={store.privacyDefaults.defaultVisibility}
                        onChange={(e) =>
                          onUpdateStore({
                            ...store,
                            privacyDefaults: {
                              ...store.privacyDefaults,
                              defaultVisibility: e.target.value as
                                'private' | 'close_friends' | 'friends',
                            },
                          })
                        }
                      >
                        <option value="private">Privé (moi seul par défaut)</option>
                        <option value="close_friends">Amis proches ★ uniquement</option>
                        <option value="friends">Tous mes Amis</option>
                      </select>
                    </div>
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
                        <span>Amis : voir les séances partagées</span>
                      </label>
                      <label className="proto-check-row">
                        <input
                          type="checkbox"
                          checked={store.privacyDefaults.friendsCanSeeGoals}
                          onChange={(e) =>
                            onUpdateStore({
                              ...store,
                              privacyDefaults: {
                                ...store.privacyDefaults,
                                friendsCanSeeGoals: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>Amis : voir les objectifs publics</span>
                      </label>
                      <label className="proto-check-row">
                        <input
                          type="checkbox"
                          checked={store.privacyDefaults.friendsCanSeePlanB}
                          onChange={(e) =>
                            onUpdateStore({
                              ...store,
                              privacyDefaults: {
                                ...store.privacyDefaults,
                                friendsCanSeePlanB: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>Amis : voir le Plan B en cas d’adaptation</span>
                      </label>
                      <label className="proto-check-row">
                        <input
                          type="checkbox"
                          checked={store.privacyDefaults.closeFriendsCanSeeSessions}
                          onChange={(e) =>
                            onUpdateStore({
                              ...store,
                              privacyDefaults: {
                                ...store.privacyDefaults,
                                closeFriendsCanSeeSessions: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>Amis proches ★ : voir les séances partagées</span>
                      </label>
                      <label className="proto-check-row">
                        <input
                          type="checkbox"
                          checked={store.privacyDefaults.closeFriendsCanSeeGoals}
                          onChange={(e) =>
                            onUpdateStore({
                              ...store,
                              privacyDefaults: {
                                ...store.privacyDefaults,
                                closeFriendsCanSeeGoals: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>Amis proches ★ : voir les objectifs</span>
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
                        <span>Amis proches ★ : voir le Plan B &amp; déclencher les boosts</span>
                      </label>
                      <label className="proto-check-row">
                        <input
                          type="checkbox"
                          checked={store.privacyDefaults.closeFriendsCanReceiveSos}
                          onChange={(e) =>
                            onUpdateStore({
                              ...store,
                              privacyDefaults: {
                                ...store.privacyDefaults,
                                closeFriendsCanReceiveSos: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>Amis proches ★ : recevoir mes demandes SOS Coup de mou</span>
                      </label>
                    </div>
                  </div>
                </DisclosurePanel>
              </div>

              <div
                className="proto-settings-row"
                data-myrte-screen="Onglet 5 : Profil"
                data-myrte-type="card"
                data-myrte-label="Droits RGPD et Retrait Étude"
              >
                <div className="proto-settings-row__info">
                  <div className="proto-inline-label">
                    <strong>Participation à l’étude pilote</strong>
                    <StatusBadge tone={personaStudy.optIn ? 'success' : 'neutral'}>
                      {studyBadgeLabel}
                    </StatusBadge>
                  </div>
                  <p className="proto-history-meta">
                    {personaStudy.optIn
                      ? personaId === 'axel'
                        ? 'Compte créateur exclu des stats pilote · questionnaires testables en local.'
                        : 'Active · questionnaires T0/J14/J28 inclus. Retrait libre sans impact sur votre compte.'
                      : personaStudy.withdrawalRecord
                        ? `Retrait enregistré (${personaStudy.withdrawalRecord.dataChoice === 'purge_before_publication' ? 'réponses purgées' : 'historique anonymisé conservé'}). Compte conservé.`
                        : 'Usage personnel seul · bilan personnel complet.'}
                  </p>
                </div>
                <div className="proto-actions-row">
                  <Button variant="ghost" size="sm" onClick={() => onOpenLegalDoc('notice')}>
                    Notice
                  </Button>
                  {personaStudy.optIn ? (
                    <Button variant="danger" size="sm" onClick={() => setWithdrawModalOpen(true)}>
                      Me retirer de l’étude
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onUpdateStore(reEnrollInStudy(store, personaId))}
                    >
                      Ré-adhérer à l’étude
                    </Button>
                  )}
                </div>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Export personnel RGPD (Art. 20)</strong>
                  <p className="proto-history-meta">
                    Copie complète JSON (profil, séances, mesures, questionnaires, social) ou
                    tableau CSV.
                  </p>
                </div>
                <div className="proto-actions-row">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<DownloadIcon size={15} />}
                    onClick={() => downloadPersonalExportJson(personaId, store)}
                  >
                    JSON complet
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<DownloadIcon size={15} />}
                    onClick={() => downloadPersonalExportCsv(personaId, store)}
                  >
                    CSV séances
                  </Button>
                </div>
              </div>
            </Card>
          </>
        ) : null}

        {subTab === 'device' ? (
          <>
            {/* Offline 7j & PWA Install */}
            <Card padding="md" className="proto-settings-card">
              <div className="proto-settings-head">
                <SmartphoneIcon size={17} />
                <h2 className="proto-card-title">Hors-ligne (7 jours) &amp; Installation PWA</h2>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Simuler le mode hors-ligne (forêt / piscine)</strong>
                  <p className="proto-history-meta">
                    Les saisies locales sont conservées jusqu’à 7 jours puis synchronisées au retour
                    du réseau.
                  </p>
                </div>
                <div className="proto-actions-row">
                  <Button
                    variant={store.offlineDemo.simulatedOffline ? 'primary' : 'secondary'}
                    size="sm"
                    icon={<WifiOffIcon size={14} />}
                    onClick={() =>
                      onUpdateStore({
                        ...store,
                        offlineDemo: {
                          ...store.offlineDemo,
                          simulatedOffline: !store.offlineDemo.simulatedOffline,
                          pendingSyncCount: !store.offlineDemo.simulatedOffline ? 2 : 0,
                        },
                        authDemo: {
                          ...store.authDemo,
                          hasUnsyncedDrafts: !store.offlineDemo.simulatedOffline,
                        },
                      })
                    }
                  >
                    {store.offlineDemo.simulatedOffline
                      ? 'Hors-ligne actif (2)'
                      : 'Passer hors-ligne'}
                  </Button>
                  {store.offlineDemo.pendingSyncCount > 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<RefreshCwIcon size={14} />}
                      onClick={() =>
                        onUpdateStore({
                          ...store,
                          offlineDemo: {
                            simulatedOffline: false,
                            pendingSyncCount: 0,
                            lastSyncedAt: new Date().toISOString(),
                          },
                          authDemo: {
                            ...store.authDemo,
                            hasUnsyncedDrafts: false,
                          },
                        })
                      }
                    >
                      Synchroniser
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="proto-settings-row proto-settings-row--disclosure">
                <DisclosurePanel
                  title="Installer Myrte sur l’écran d’accueil (PWA)"
                  icon={<SmartphoneIcon size={15} />}
                >
                  <ul className="proto-clean-list">
                    <li>
                      <strong>iPhone / iPad (Safari) :</strong> touchez <em>Partager</em> puis{' '}
                      <em>Sur l’écran d’accueil</em>.
                    </li>
                    <li>
                      <strong>Android (Chrome) :</strong> touchez le menu <code>⋮</code> puis{' '}
                      <em>Installer l’application</em>.
                    </li>
                    <li>
                      <strong>Ordinateur (Chrome / Edge) :</strong> icône <em>Installer Myrte</em> à
                      droite de la barre d’adresse.
                    </li>
                  </ul>
                </DisclosurePanel>
              </div>
            </Card>

            {/* Account Session & Danger Zone */}
            <Card padding="md" className="proto-settings-card proto-danger-zone">
              <div className="proto-settings-head">
                <LockIcon size={17} />
                <h2 className="proto-card-title">Session &amp; Clôture de compte</h2>
              </div>

              {signOutWarningOpen ? (
                <div className="proto-callout proto-callout--warning" role="alert">
                  <strong>
                    {store.offlineDemo.pendingSyncCount} saisie(s) locale(s) non synchronisée(s)
                  </strong>
                  <p className="proto-card-text proto-mt-1">
                    La déconnexion purge les brouillons locaux de cet appareil pour protéger vos
                    données.
                  </p>
                  <div className="proto-actions-row proto-mt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => downloadPersonalExportJson(personaId, store)}
                    >
                      Exporter d’abord
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setSignOutWarningOpen(false);
                        onUpdateStore(signOutDemo(store));
                      }}
                    >
                      Purger et me déconnecter
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setSignOutWarningOpen(false)}>
                      Annuler
                    </Button>
                  </div>
                </div>
              ) : null}

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Se déconnecter de cet appareil</strong>
                  <p className="proto-history-meta">
                    Détache les notifications locales et nettoie le cache hors-ligne.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<LogOutIcon size={15} />}
                  onClick={handleRequestSignOut}
                >
                  Se déconnecter
                </Button>
              </div>

              <div className="proto-settings-row">
                <div className="proto-settings-row__info">
                  <strong>Supprimer définitivement mon compte</strong>
                  <p className="proto-history-meta">
                    Indépendant du retrait d’étude : efface compte, séances, objectifs et photos.
                  </p>
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<TrashIcon size={15} />}
                  onClick={() => {
                    setDeleteUnderstood(false);
                    setDeleteConfirmWord('');
                    setDeleteAccountModalOpen(true);
                  }}
                >
                  Supprimer mon compte
                </Button>
              </div>
            </Card>

            {/* Legal Links, Feedback & Reset */}
            <div
              className="proto-quiet-row"
              data-myrte-screen="Onglet 5 : Profil"
              data-myrte-type="card"
              data-myrte-label="Liens légaux et retours"
            >
              <Button
                variant="ghost"
                size="sm"
                icon={<FileTextIcon size={14} />}
                onClick={() => onOpenLegalDoc('mentions')}
              >
                Mentions légales
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onOpenLegalDoc('privacy')}>
                Confidentialité
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onOpenLegalDoc('terms')}>
                CGU
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onOpenLegalDoc('help')}>
                Aide / FAQ
              </Button>
              <Button
                variant="ghost"
                size="sm"
                data-myrte-feedback-ui="true"
                onClick={() => onOpenFeedback('history')}
              >
                Mes retours ({feedbackCount})
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<RotateCcwIcon size={15} />}
                onClick={onResetDemo}
              >
                Réinitialiser la démo
              </Button>
            </div>
          </>
        ) : null}
      </div>

      {typeof document !== 'undefined' && withdrawModal
        ? createPortal(withdrawModal, document.body)
        : withdrawModal}
      {typeof document !== 'undefined' && deleteAccountModal
        ? createPortal(deleteAccountModal, document.body)
        : deleteAccountModal}
    </div>
  );
}

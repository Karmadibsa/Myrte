import { useState, type JSX } from 'react';
import {
  BookOpenIcon,
  Button,
  CalendarClockIcon,
  Card,
  CheckCircleIcon,
  ChevronDownIcon,
  HeartHandshakeIcon,
  PauseCircleIcon,
  PlusIcon,
  ShareIcon,
  SlidersIcon,
  StatusBadge,
  ZapIcon,
  type ToneVariant,
} from '@myrte/ui';
import {
  ADAPTATION_OPTIONS,
  OBSTACLE_OPTIONS,
  SPORTS_CATALOG,
  findKnowledgeGuide,
  type ActivePersonaId,
  type AdaptationType,
  type ObstacleKind,
  type SessionRecord,
  type SessionStatus,
  type SportId,
} from '../data/cercle-axel-seed';
import { SOS_QUICK_BOOSTS } from '../data/social-seed';
import type { ViewportMode } from '../state/prototype-state';
import {
  activatePlanB,
  adaptSession,
  addSundaySession,
  computeWeeklyKpis,
  markSessionRestOrCancel,
  publishStoryCardToFeed,
  rescheduleSession,
  sendSosBoostToMember,
  setWeekMode,
  triggerUserSos,
  updateSessionFeeling,
  validateSessionAsPlanned,
  validateSessionPlus,
  type PrototypeStoreState,
  type WeekMode,
} from '../state/prototype-store';
import { StoryCardGenerator, buildSessionStorySummary } from './StoryCardGenerator';

export interface TodayTabProps {
  personaId: ActivePersonaId;
  viewportMode: ViewportMode;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
}

type MobileSubView = 'focus' | 'week';
type AdjustKind = 'plus' | 'adapt' | 'reschedule' | 'rest' | 'sos';

const PERSONA_FIRST_NAME: Record<ActivePersonaId, string> = {
  axel: 'Axel',
  prisca: 'Prisca',
  stephane: 'Stéphane',
};

const WEEK_MODES: readonly { id: WeekMode; label: string }[] = [
  { id: 'normal', label: 'Normale' },
  { id: 'light', label: 'Allégée' },
  { id: 'pause', label: 'Pause' },
];

const RESCHEDULE_DAY_OPTIONS: readonly string[] = [
  'Demain · Matin',
  'Demain · Soir',
  'Samedi · Matin',
  'Dimanche · Souple',
];

function getCompletedStatusBadge(
  status: SessionStatus,
  usedPlanB?: boolean,
): { label: string; tone: ToneVariant } | null {
  switch (status) {
    case 'completed_as_planned':
      return { label: 'Fait', tone: 'success' };
    case 'completed_plus':
      return { label: 'Fait +', tone: 'success' };
    case 'completed_adapted':
      return { label: usedPlanB ? 'Plan B' : 'Adaptée', tone: 'warning' };
    case 'rest_decision':
      return { label: 'Repos choisi', tone: 'info' };
    case 'cancelled':
      return { label: 'Annulée', tone: 'danger' };
    case 'planned':
      return null;
  }
}

function getRowStatusDotClass(status: SessionStatus): string {
  switch (status) {
    case 'completed_as_planned':
    case 'completed_plus':
      return 'proto-status-dot proto-status-dot--success';
    case 'completed_adapted':
      return 'proto-status-dot proto-status-dot--warning';
    case 'rest_decision':
      return 'proto-status-dot proto-status-dot--info';
    case 'cancelled':
      return 'proto-status-dot proto-status-dot--danger';
    case 'planned':
      return 'proto-status-dot proto-status-dot--planned';
  }
}

function formatSessionMetadata(session: SessionRecord): string {
  const isPlanned = session.status === 'planned';
  const minutes = isPlanned
    ? session.plannedMinutes
    : session.actualMinutes > 0
      ? session.actualMinutes
      : session.plannedMinutes;
  const km = isPlanned ? session.plannedKm : session.actualKm;
  const parts = [session.sportLabel, session.dayLabel, session.timeCueLabel, `${minutes} min`];
  if (km > 0) {
    parts.push(`${km} km`);
  }
  return parts.join(' · ');
}

export function TodayTab({
  personaId,
  viewportMode,
  store,
  onUpdateStore,
}: TodayTabProps): JSX.Element {
  const weekMode = store.weekModes[personaId];
  const s4Sessions = store.sessions.filter((s) => s.personaId === personaId && s.weekIndex === 4);
  const kpis = computeWeeklyKpis(s4Sessions, weekMode);

  const [focusedSessionId, setFocusedSessionId] = useState<string | null>(null);
  const [mobileSubView, setMobileSubView] = useState<MobileSubView>('focus');
  const [sosOpen, setSosOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [sundayOpen, setSundayOpen] = useState(false);
  const [weekModeOpen, setWeekModeOpen] = useState(false);
  const [adjustKind, setAdjustKind] = useState<AdjustKind>('adapt');
  const [bannerNote, setBannerNote] = useState<string | null>(null);

  // Adjustment drawer state
  const [plusMinutes, setPlusMinutes] = useState('55');
  const [plusKm, setPlusKm] = useState('8.5');
  const [updateRoutineDefault, setUpdateRoutineDefault] = useState(false);
  const [obstacle, setObstacle] = useState<Exclude<ObstacleKind, 'none'>>('fatigue');
  const [adaptationType, setAdaptationType] = useState<AdaptationType>('switched_to_ef');
  const [adaptMinutes, setAdaptMinutes] = useState('25');
  const [adaptKm, setAdaptKm] = useState('3.5');
  const [counterfactualChecked, setCounterfactualChecked] = useState(true);
  const [rescheduleTarget, setRescheduleTarget] = useState(
    RESCHEDULE_DAY_OPTIONS[0] ?? 'Demain · Matin',
  );
  const [sosNote, setSosNote] = useState('');

  // Sunday bonus/replacement form state
  const [sundayMode, setSundayMode] = useState<'replace' | 'spontaneous'>('spontaneous');
  const [sundaySportId, setSundaySportId] = useState<SportId>('walking');
  const [sundayTitle, setSundayTitle] = useState('Balade souple du dimanche');
  const [sundayMinutes, setSundayMinutes] = useState('35');
  const [sundayKm, setSundayKm] = useState('4');

  const defaultPlannedSession =
    s4Sessions.find((s) => s.isToday && s.status === 'planned') ??
    s4Sessions.find((s) => s.status === 'planned') ??
    s4Sessions.find((s) => s.isToday) ??
    s4Sessions[0] ??
    null;

  const featuredSession =
    (focusedSessionId ? s4Sessions.find((s) => s.id === focusedSessionId) : null) ??
    defaultPlannedSession;

  const pendingSosAlerts = store.sosAlerts.filter((item) => !item.boostedByMe);
  const nextRemainingPlanned = s4Sessions.find(
    (s) => s.status === 'planned' && s.id !== featuredSession?.id,
  );
  const cancelledForReplacement = s4Sessions.find(
    (s) => s.status === 'cancelled' || s.status === 'rest_decision',
  );
  const guide = featuredSession ? findKnowledgeGuide(featuredSession.guideId) : null;
  const completedBadge = featuredSession
    ? getCompletedStatusBadge(featuredSession.status, featuredSession.usedPlanB)
    : null;

  const progressBarPct =
    kpis.regularityActivePct !== null ? Math.min(100, Math.max(0, kpis.regularityActivePct)) : 0;

  const showNotice = (message: string): void => {
    setBannerNote(message);
  };

  const handleOpenAdjust = (preset?: AdjustKind): void => {
    if (featuredSession) {
      setPlusMinutes(String(Math.round(featuredSession.plannedMinutes * 1.2)));
      setPlusKm(String(Math.round((featuredSession.plannedKm * 1.2 + 0.5) * 10) / 10));
      setAdaptMinutes(String(Math.max(20, Math.round(featuredSession.plannedMinutes * 0.6))));
      setAdaptKm(String(Math.round(featuredSession.plannedKm * 0.6 * 10) / 10));
      if (!preset && featuredSession.status !== 'planned' && adjustKind === 'sos') {
        setAdjustKind('adapt');
      }
    }
    if (preset) {
      setAdjustKind(preset);
      setAdjustOpen(true);
    } else {
      setAdjustOpen((prev) => !prev);
    }
  };

  const handleValidatePlanned = (): void => {
    if (!featuredSession) return;
    setFocusedSessionId(featuredSession.id);
    onUpdateStore(validateSessionAsPlanned(store, featuredSession.id));
    setAdjustOpen(false);
    setBannerNote(null);
  };

  const handleActivatePlanB = (): void => {
    if (!featuredSession) return;
    setFocusedSessionId(featuredSession.id);
    onUpdateStore(activatePlanB(store, featuredSession.id, true, 'work_time'));
    setAdjustOpen(false);
    setBannerNote(null);
  };

  const handleSubmitAdjust = (): void => {
    if (!featuredSession) return;
    if (adjustKind === 'plus') {
      const minutes = Number(plusMinutes) || featuredSession.plannedMinutes;
      const km = Number(plusKm) || 0;
      setFocusedSessionId(featuredSession.id);
      onUpdateStore(
        validateSessionPlus(store, featuredSession.id, {
          actualMinutes: minutes,
          actualKm: km,
          updateRoutineDefault,
        }),
      );
      setAdjustOpen(false);
      if (updateRoutineDefault) {
        showNotice('Séance « Fait + » enregistrée et routine mise à jour.');
      } else {
        setBannerNote(null);
      }
      return;
    }

    if (adjustKind === 'adapt') {
      const minutes = Number(adaptMinutes) || 25;
      const km = Number(adaptKm) || 0;
      setFocusedSessionId(featuredSession.id);
      onUpdateStore(
        adaptSession(store, featuredSession.id, {
          obstacle,
          adaptationType,
          counterfactualChecked,
          actualMinutes: minutes,
          actualKm: km,
        }),
      );
      setAdjustOpen(false);
      setBannerNote(null);
      return;
    }

    if (adjustKind === 'reschedule') {
      onUpdateStore(rescheduleSession(store, featuredSession.id, rescheduleTarget));
      setAdjustOpen(false);
      showNotice(`Séance déplacée vers « ${rescheduleTarget} ».`);
      return;
    }

    if (adjustKind === 'sos') {
      onUpdateStore(
        triggerUserSos(store, PERSONA_FIRST_NAME[personaId], featuredSession.title, sosNote),
      );
      setSosNote('');
      setAdjustOpen(false);
      showNotice('Coup de mou envoyé à vos Amis proches (visible dans Cercle).');
    }
  };

  const handleSubmitRestOrCancel = (kind: 'rest_decision' | 'cancelled'): void => {
    if (!featuredSession) return;
    setFocusedSessionId(featuredSession.id);
    onUpdateStore(markSessionRestOrCancel(store, featuredSession.id, kind, obstacle));
    setAdjustOpen(false);
    setBannerNote(null);
  };

  const handleSendSosBoost = (sosId: string, text: string): void => {
    onUpdateStore(sendSosBoostToMember(store, sosId, text));
    showNotice('Soutien envoyé à votre proche.');
  };

  const handleSelectSundaySport = (sportId: SportId): void => {
    setSundaySportId(sportId);
    const def = SPORTS_CATALOG.find((item) => item.id === sportId);
    if (def) {
      setSundayMinutes(String(def.defaultMinutes));
      setSundayKm(String(def.defaultKm));
    }
  };

  const handleSaveSundaySession = (): void => {
    const sportDef = SPORTS_CATALOG.find((item) => item.id === sundaySportId);
    onUpdateStore(
      addSundaySession(store, personaId, sundayMode, {
        sportId: sundaySportId,
        sportLabel: sportDef?.label ?? 'Activité libre',
        title: sundayTitle.trim() || 'Sortie libre dimanche',
        minutes: Number(sundayMinutes) || 35,
        km: Number(sundayKm) || 0,
        ...(sundayMode === 'replace' && cancelledForReplacement
          ? { targetSessionIdToReplace: cancelledForReplacement.id, counterfactualChecked: true }
          : {}),
      }),
    );
    setSundayOpen(false);
    showNotice('Sortie du dimanche enregistrée dans votre semaine S4.');
  };

  const showFocusColumn = viewportMode === 'desktop' || mobileSubView === 'focus';
  const showWeekColumn = viewportMode === 'desktop' || mobileSubView === 'week';

  const heroSection = (
    <div className="proto-today-focus">
      {bannerNote ? (
        <div className="proto-inline-notice" role="status" aria-live="polite">
          <span>{bannerNote}</span>
          <button
            type="button"
            className="proto-inline-notice__close"
            onClick={() => setBannerNote(null)}
            aria-label="Fermer la notification"
          >
            OK
          </button>
        </div>
      ) : null}

      {featuredSession ? (
        <Card
          variant="highlight"
          padding="lg"
          as="section"
          className="proto-hero-session"
          aria-labelledby="hero-session-title"
          data-myrte-type="carte"
          data-myrte-label="Aujourd'hui : Séance prioritaire"
        >
          <div className="proto-hero-session__head">
            <h2 id="hero-session-title" className="proto-hero-session__title">
              {featuredSession.title}
            </h2>
            {completedBadge ? (
              <StatusBadge tone={completedBadge.tone}>{completedBadge.label}</StatusBadge>
            ) : null}
          </div>

          <p className="proto-hero-session__meta">{formatSessionMetadata(featuredSession)}</p>

          {featuredSession.status === 'planned' ? (
            <div className="proto-hero-session__actions">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                icon={<CheckCircleIcon size={18} />}
                onClick={handleValidatePlanned}
                data-myrte-type="bouton"
                data-myrte-label="Valider la séance comme prévu"
              >
                Valider la séance
              </Button>

              <button
                type="button"
                className="proto-planb-btn"
                onClick={handleActivatePlanB}
                data-myrte-type="bouton"
                data-myrte-label="Activer mon plan de secours"
              >
                <span className="proto-planb-btn__lead">
                  <ZapIcon size={16} />
                  <strong>Activer le Plan B</strong>
                </span>
                <span className="proto-planb-btn__desc">{featuredSession.planBDescription}</span>
              </button>
            </div>
          ) : (
            <div className="proto-hero-session__completed">
              <div
                className={`proto-completion-banner proto-completion-banner--${
                  featuredSession.status === 'completed_adapted'
                    ? 'warning'
                    : featuredSession.status === 'rest_decision'
                      ? 'info'
                      : featuredSession.status === 'cancelled'
                        ? 'danger'
                        : 'success'
                }`.trim()}
                role="status"
              >
                {featuredSession.status === 'completed_adapted' ? (
                  <ZapIcon size={17} />
                ) : featuredSession.status === 'rest_decision' ? (
                  <PauseCircleIcon size={17} />
                ) : featuredSession.status === 'cancelled' ? (
                  <CalendarClockIcon size={17} />
                ) : (
                  <CheckCircleIcon size={17} />
                )}
                <span>
                  {featuredSession.status === 'completed_adapted'
                    ? featuredSession.usedPlanB
                      ? `Plan B validé · ${featuredSession.actualMinutes || featuredSession.plannedMinutes} min préservées au lieu d’annuler.`
                      : `Séance adaptée · ${featuredSession.actualMinutes || featuredSession.plannedMinutes} min maintenues sans pression.`
                    : featuredSession.status === 'rest_decision'
                      ? 'Repos choisi assumé · neutralisé sans pénalité sur votre bilan.'
                      : featuredSession.status === 'cancelled'
                        ? 'Séance notée annulée · vous pourrez rééquilibrer d’ici dimanche si besoin.'
                        : `Séance tenue · ${featuredSession.actualMinutes || featuredSession.plannedMinutes} min enregistrées pour votre régularité S4.`}
                </span>
              </div>

              {featuredSession.status !== 'rest_decision' &&
              featuredSession.status !== 'cancelled' ? (
                <div className="proto-scale-row">
                  <span className="proto-field__label">Ressenti :</span>
                  <div className="proto-scale-pills" role="group" aria-label="Échelle de ressenti">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        className={`proto-scale-btn ${featuredSession.feelingScale === score ? 'proto-scale-btn--active' : ''}`.trim()}
                        onClick={() =>
                          onUpdateStore(updateSessionFeeling(store, featuredSession.id, score))
                        }
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="proto-actions-row">
                {nextRemainingPlanned ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setFocusedSessionId(nextRemainingPlanned.id);
                      setStoryOpen(false);
                      setAdjustOpen(false);
                    }}
                  >
                    Séance suivante ({nextRemainingPlanned.dayLabel})
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<ShareIcon size={15} />}
                  onClick={() => setStoryOpen((prev) => !prev)}
                >
                  {storyOpen ? 'Masquer la carte' : 'Carte visuelle'}
                </Button>
              </div>
            </div>
          )}

          <div className="proto-hero-session__footer">
            <button
              type="button"
              className={`proto-link-action ${adjustOpen ? 'proto-link-action--active' : ''}`.trim()}
              aria-expanded={adjustOpen}
              onClick={() => handleOpenAdjust()}
              data-myrte-type="bouton"
              data-myrte-label="Ouvrir les options d'ajustement"
            >
              <SlidersIcon size={15} />
              <span>Ajuster…</span>
            </button>

            {guide ? (
              <button
                type="button"
                className={`proto-link-action ${guideOpen ? 'proto-link-action--active' : ''}`.trim()}
                aria-expanded={guideOpen}
                onClick={() => setGuideOpen((prev) => !prev)}
                data-myrte-type="bouton"
                data-myrte-label="Comprendre la séance"
              >
                <BookOpenIcon size={15} />
                <span>Comprendre</span>
              </button>
            ) : null}
          </div>

          <div
            className={`proto-collapse ${adjustOpen ? 'proto-collapse--open' : ''}`.trim()}
            aria-hidden={!adjustOpen}
          >
            <div className="proto-collapse__inner">
              <div className="proto-drawer proto-mt-3">
                <div className="proto-chip-row" role="tablist" aria-label="Mode d'ajustement">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={adjustKind === 'adapt'}
                    className={`proto-chip ${adjustKind === 'adapt' ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setAdjustKind('adapt')}
                  >
                    Adapter
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={adjustKind === 'plus'}
                    className={`proto-chip ${adjustKind === 'plus' ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setAdjustKind('plus')}
                  >
                    Fait +
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={adjustKind === 'reschedule'}
                    className={`proto-chip ${adjustKind === 'reschedule' ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setAdjustKind('reschedule')}
                  >
                    Décaler
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={adjustKind === 'rest'}
                    className={`proto-chip ${adjustKind === 'rest' ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setAdjustKind('rest')}
                  >
                    Repos / Annuler
                  </button>
                  {featuredSession.status === 'planned' ? (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={adjustKind === 'sos'}
                      className={`proto-chip ${adjustKind === 'sos' ? 'proto-chip--active' : ''}`.trim()}
                      onClick={() => setAdjustKind('sos')}
                    >
                      Coup de mou
                    </button>
                  ) : null}
                </div>

                {adjustKind === 'adapt' ? (
                  <div className="proto-stack proto-mt-2">
                    <div className="proto-grid proto-grid--2">
                      <label className="proto-field">
                        <span className="proto-field__label">Raison</span>
                        <select
                          className="proto-select"
                          value={obstacle}
                          onChange={(e) =>
                            setObstacle(e.target.value as Exclude<ObstacleKind, 'none'>)
                          }
                        >
                          {OBSTACLE_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="proto-field">
                        <span className="proto-field__label">Adaptation choisie</span>
                        <select
                          className="proto-select"
                          value={adaptationType}
                          onChange={(e) => setAdaptationType(e.target.value as AdaptationType)}
                        >
                          {ADAPTATION_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="proto-grid proto-grid--2">
                      <label className="proto-field">
                        <span className="proto-field__label">Durée réelle (min)</span>
                        <input
                          type="number"
                          min={5}
                          className="proto-input"
                          value={adaptMinutes}
                          onChange={(e) => setAdaptMinutes(e.target.value)}
                        />
                      </label>
                      <label className="proto-field">
                        <span className="proto-field__label">Distance (km)</span>
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          className="proto-input"
                          value={adaptKm}
                          onChange={(e) => setAdaptKm(e.target.value)}
                        />
                      </label>
                    </div>
                    <label className="proto-checkbox-row">
                      <input
                        type="checkbox"
                        checked={counterfactualChecked}
                        onChange={(e) => setCounterfactualChecked(e.target.checked)}
                      />
                      <span>Sans plan souple, j’aurais probablement annulé cette séance.</span>
                    </label>
                    <Button variant="primary" size="sm" onClick={handleSubmitAdjust}>
                      Enregistrer l’adaptation
                    </Button>
                  </div>
                ) : null}

                {adjustKind === 'plus' ? (
                  <div className="proto-stack proto-mt-2">
                    <div className="proto-grid proto-grid--2">
                      <label className="proto-field">
                        <span className="proto-field__label">Durée effectuée (min)</span>
                        <input
                          type="number"
                          min={5}
                          className="proto-input"
                          value={plusMinutes}
                          onChange={(e) => setPlusMinutes(e.target.value)}
                        />
                      </label>
                      <label className="proto-field">
                        <span className="proto-field__label">Distance (km)</span>
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          className="proto-input"
                          value={plusKm}
                          onChange={(e) => setPlusKm(e.target.value)}
                        />
                      </label>
                    </div>
                    <label className="proto-checkbox-row">
                      <input
                        type="checkbox"
                        checked={updateRoutineDefault}
                        onChange={(e) => setUpdateRoutineDefault(e.target.checked)}
                      />
                      <span>Mettre à jour ma durée habituelle pour ce sport</span>
                    </label>
                    <Button variant="primary" size="sm" onClick={handleSubmitAdjust}>
                      Valider en « Fait + »
                    </Button>
                  </div>
                ) : null}

                {adjustKind === 'reschedule' ? (
                  <div className="proto-stack proto-mt-2">
                    <div className="proto-chip-row">
                      {RESCHEDULE_DAY_OPTIONS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          className={`proto-chip ${rescheduleTarget === slot ? 'proto-chip--active' : ''}`.trim()}
                          onClick={() => setRescheduleTarget(slot)}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<CalendarClockIcon size={15} />}
                      onClick={handleSubmitAdjust}
                    >
                      Décaler vers {rescheduleTarget}
                    </Button>
                  </div>
                ) : null}

                {adjustKind === 'rest' ? (
                  <div className="proto-stack proto-mt-2">
                    <label className="proto-field">
                      <span className="proto-field__label">Contexte</span>
                      <select
                        className="proto-select"
                        value={obstacle}
                        onChange={(e) =>
                          setObstacle(e.target.value as Exclude<ObstacleKind, 'none'>)
                        }
                      >
                        {OBSTACLE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="proto-actions-row">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<PauseCircleIcon size={15} />}
                        onClick={() => handleSubmitRestOrCancel('rest_decision')}
                      >
                        Repos choisi (sans pénalité)
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleSubmitRestOrCancel('cancelled')}
                      >
                        Marquer annulée
                      </Button>
                    </div>
                  </div>
                ) : null}

                {adjustKind === 'sos' && featuredSession.status === 'planned' ? (
                  <div className="proto-stack proto-mt-2">
                    <label className="proto-field">
                      <span className="proto-field__label">
                        Message discret pour vos Amis proches
                      </span>
                      <input
                        type="text"
                        className="proto-input"
                        placeholder="Ex. Petit coup de mou ce soir, un mot pour démarrer ?"
                        value={sosNote}
                        onChange={(e) => setSosNote(e.target.value)}
                      />
                    </label>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<HeartHandshakeIcon size={15} />}
                      onClick={handleSubmitAdjust}
                    >
                      Envoyer un SOS coup de mou
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {guide ? (
            <div
              className={`proto-collapse ${guideOpen ? 'proto-collapse--open' : ''}`.trim()}
              aria-hidden={!guideOpen}
            >
              <div className="proto-collapse__inner">
                <div className="proto-guide-box proto-mt-3">
                  <div className="proto-inline-between">
                    <strong>{guide.title}</strong>
                    <StatusBadge tone="neutral">{guide.sportBadge}</StatusBadge>
                  </div>
                  <p className="proto-card-text">{guide.oneLineGoal}</p>
                  <p className="proto-card-text">
                    <strong>Repère concret :</strong> {guide.concreteCue}
                  </p>
                  <p className="proto-text-muted">{guide.fieldTip}</p>
                </div>
              </div>
            </div>
          ) : null}
        </Card>
      ) : (
        <Card padding="md">
          <p className="proto-card-text">Aucune séance planifiée pour le moment en S4.</p>
        </Card>
      )}

      {storyOpen && featuredSession ? (
        <StoryCardGenerator
          {...buildSessionStorySummary(featuredSession)}
          onClose={() => setStoryOpen(false)}
          onShareToCircle={() => {
            onUpdateStore(
              publishStoryCardToFeed(store, personaId, {
                title: featuredSession.title,
                summary: `${featuredSession.sportLabel} · ${featuredSession.actualMinutes || featuredSession.plannedMinutes} min`,
                badge: featuredSession.usedPlanB ? 'Sauvée via Plan B' : 'Séance validée',
              }),
            );
            setStoryOpen(false);
            showNotice('Carte publiée dans le fil de votre Cercle.');
          }}
        />
      ) : null}
    </div>
  );

  const weekRailSection = (
    <aside className="proto-today-week" aria-label="Programme de la semaine S4">
      <div className="proto-today-week__card">
        <div className="proto-inline-between">
          <h2 className="proto-section__title">Semaine S4</h2>
          <span className="proto-week-pct">
            {kpis.regularityActivePct !== null ? `${kpis.regularityActivePct} %` : 'Pause'}
          </span>
        </div>

        <div className="proto-progress-track">
          <div className="proto-progress-fill" style={{ width: `${progressBarPct}%` }} />
        </div>

        <div className="proto-inline-between">
          <p className="proto-today-week__summary">
            {kpis.completedCount} / {kpis.activeDenominator} réalisées · {kpis.adaptRatePct} %
            adaptées
          </p>
          <button
            type="button"
            className={`proto-visibility-trigger ${
              weekMode === 'light'
                ? 'proto-visibility-trigger--warning'
                : weekMode === 'pause'
                  ? 'proto-visibility-trigger--info'
                  : weekModeOpen
                    ? 'proto-visibility-trigger--open'
                    : ''
            }`.trim()}
            aria-expanded={weekModeOpen}
            aria-label="Changer le rythme de la semaine"
            onClick={() => setWeekModeOpen((prev) => !prev)}
          >
            <span>
              {weekMode === 'normal' ? 'Normale' : weekMode === 'light' ? 'Allégée' : 'Pause'}
            </span>
            <ChevronDownIcon size={12} />
          </button>
        </div>

        <div
          className={`proto-collapse ${weekModeOpen ? 'proto-collapse--open' : ''}`.trim()}
          aria-hidden={!weekModeOpen}
        >
          <div className="proto-collapse__inner">
            <div className="proto-segment" role="group" aria-label="Rythme de la semaine">
              {WEEK_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className={`proto-segment__btn ${weekMode === mode.id ? 'proto-segment__btn--active' : ''}`.trim()}
                  onClick={() => {
                    onUpdateStore(setWeekMode(store, personaId, mode.id));
                    setWeekModeOpen(false);
                  }}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <ul className="proto-week-list" aria-label="Séances de la semaine S4">
          {s4Sessions.map((session) => {
            const isSelected = featuredSession?.id === session.id;
            const badge = getCompletedStatusBadge(session.status, session.usedPlanB);
            return (
              <li key={session.id}>
                <button
                  type="button"
                  className={`proto-week-row ${isSelected ? 'proto-week-row--selected' : ''}`.trim()}
                  onClick={() => {
                    setFocusedSessionId(session.id);
                    setStoryOpen(false);
                    if (viewportMode === 'mobile') {
                      setMobileSubView('focus');
                    }
                  }}
                >
                  <span className="proto-week-row__left">
                    <span className={getRowStatusDotClass(session.status)} aria-hidden="true" />
                    <span className="proto-week-row__text">
                      <strong>{session.title}</strong>
                      <span>
                        {session.dayLabel} · {session.plannedMinutes} min
                      </span>
                    </span>
                  </span>
                  {badge ? <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge> : null}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="proto-today-week__actions">
          <Button
            variant="ghost"
            size="sm"
            fullWidth
            icon={<PlusIcon size={15} />}
            onClick={() => setSundayOpen((prev) => !prev)}
          >
            Sortie libre dimanche
          </Button>
        </div>

        <div
          className={`proto-collapse ${sundayOpen ? 'proto-collapse--open' : ''}`.trim()}
          aria-hidden={!sundayOpen}
        >
          <div className="proto-collapse__inner">
            <div className="proto-drawer proto-mt-2">
              <div className="proto-chip-row">
                <button
                  type="button"
                  className={`proto-chip ${sundayMode === 'spontaneous' ? 'proto-chip--active' : ''}`.trim()}
                  onClick={() => setSundayMode('spontaneous')}
                >
                  Sortie bonus
                </button>
                <button
                  type="button"
                  disabled={!cancelledForReplacement}
                  className={`proto-chip ${sundayMode === 'replace' ? 'proto-chip--active' : ''}`.trim()}
                  onClick={() => setSundayMode('replace')}
                >
                  Remplacer une manquée
                </button>
              </div>
              <label className="proto-field">
                <span className="proto-field__label">Activité</span>
                <select
                  className="proto-select"
                  value={sundaySportId}
                  onChange={(e) => handleSelectSundaySport(e.target.value as SportId)}
                >
                  {SPORTS_CATALOG.map((sport) => (
                    <option key={sport.id} value={sport.id}>
                      {sport.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="proto-field">
                <span className="proto-field__label">Titre court</span>
                <input
                  type="text"
                  className="proto-input"
                  value={sundayTitle}
                  onChange={(e) => setSundayTitle(e.target.value)}
                />
              </label>
              <div className="proto-grid proto-grid--2">
                <label className="proto-field">
                  <span className="proto-field__label">Min</span>
                  <input
                    type="number"
                    min={5}
                    className="proto-input"
                    value={sundayMinutes}
                    onChange={(e) => setSundayMinutes(e.target.value)}
                  />
                </label>
                <label className="proto-field">
                  <span className="proto-field__label">Km</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    className="proto-input"
                    value={sundayKm}
                    onChange={(e) => setSundayKm(e.target.value)}
                  />
                </label>
              </div>
              <Button variant="primary" size="sm" onClick={handleSaveSundaySession}>
                Ajouter à S4
              </Button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="proto-stack">
      <header className="proto-today-head">
        <div className="proto-today-head__title">
          <h1>Bonjour {PERSONA_FIRST_NAME[personaId]}</h1>
        </div>

        <div className="proto-today-head__pills">
          <span className="proto-meter-pill">
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              aria-hidden="true"
              className="proto-ring-svg"
            >
              <circle
                cx="9"
                cy="9"
                r="6.5"
                fill="none"
                stroke="var(--color-border-subtle)"
                strokeWidth="2.4"
              />
              <circle
                cx="9"
                cy="9"
                r="6.5"
                fill="none"
                stroke="var(--color-brand)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="40.84"
                strokeDashoffset={40.84 * (1 - Math.min(1, Math.max(0, progressBarPct / 100)))}
                className="proto-ring-svg__progress"
              />
            </svg>
            <span>
              {kpis.completedCount}/{kpis.activeDenominator} · S4
            </span>
          </span>

          {pendingSosAlerts.length > 0 || sosOpen ? (
            <button
              type="button"
              className={`proto-sos-pill ${sosOpen ? 'proto-sos-pill--open' : ''}`.trim()}
              aria-expanded={sosOpen}
              onClick={() => setSosOpen((prev) => !prev)}
              data-myrte-type="bouton"
              data-myrte-label="Voir alerte SOS Coup de mou"
            >
              <HeartHandshakeIcon size={14} />
              <span>SOS · {pendingSosAlerts.length > 0 ? pendingSosAlerts.length : 'Envoyé'}</span>
            </button>
          ) : null}
        </div>
      </header>

      <div
        className={`proto-collapse ${sosOpen && store.sosAlerts.length > 0 ? 'proto-collapse--open' : ''}`.trim()}
        aria-hidden={!sosOpen}
      >
        <div className="proto-collapse__inner">
          <div className="proto-sos-panel" role="region" aria-label="Messages SOS du cercle">
            {store.sosAlerts.slice(0, 2).map((alert) => (
              <div key={alert.id} className="proto-sos-panel__item">
                <div className="proto-inline-between">
                  <strong>
                    {alert.senderName} · {alert.senderRole}
                  </strong>
                  <span className="proto-text-muted">{alert.timeLabel}</span>
                </div>
                <p className="proto-card-text">« {alert.message} »</p>
                {alert.boostedByMe ? (
                  <StatusBadge tone="success">
                    Soutien envoyé : {alert.boostReply ?? 'Bien joué !'}
                  </StatusBadge>
                ) : (
                  <div className="proto-chip-row">
                    {SOS_QUICK_BOOSTS.map((text) => (
                      <button
                        key={text}
                        type="button"
                        className="proto-chip"
                        onClick={() => handleSendSosBoost(alert.id, text)}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {viewportMode === 'mobile' ? (
        <div className="proto-segment" role="tablist" aria-label="Vue Aujourd'hui ou Semaine">
          <button
            type="button"
            role="tab"
            aria-selected={mobileSubView === 'focus'}
            className={`proto-segment__btn ${mobileSubView === 'focus' ? 'proto-segment__btn--active' : ''}`.trim()}
            onClick={() => setMobileSubView('focus')}
          >
            Aujourd’hui
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileSubView === 'week'}
            className={`proto-segment__btn ${mobileSubView === 'week' ? 'proto-segment__btn--active' : ''}`.trim()}
            onClick={() => setMobileSubView('week')}
          >
            Semaine ({s4Sessions.length})
          </button>
        </div>
      ) : null}

      <div className={viewportMode === 'desktop' ? 'proto-today-desktop' : 'proto-stack'}>
        {showFocusColumn ? heroSection : null}
        {showWeekColumn ? weekRailSection : null}
      </div>
    </div>
  );
}

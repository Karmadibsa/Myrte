import { useState, type JSX } from 'react';
import {
  Button,
  CalendarCheckIcon,
  CalendarClockIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  DisclosurePanel,
  DumbbellIcon,
  FootprintsIcon,
  LightbulbIcon,
  MoonIcon,
  PlusIcon,
  RefreshCwIcon,
  SlidersIcon,
  StarIcon,
  StatusBadge,
  TrendingUpIcon,
  UsersIcon,
  ZapIcon,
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
  type SportId,
} from '../data/cercle-axel-seed';
import type { AppTabId, ViewportMode } from '../state/prototype-state';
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
  onChangeTab: (tab: AppTabId) => void;
}

type DrawerKind =
  null | 'adapt' | 'plus' | 'reschedule' | 'rest' | 'sos' | 'story' | 'sunday' | 'week_mode';

function getSessionStatusBadge(status: SessionRecord['status'], usedPlanB?: boolean): JSX.Element {
  switch (status) {
    case 'completed_as_planned':
      return (
        <StatusBadge tone="success" icon={<CheckCircleIcon size={13} />}>
          Fait comme prévu
        </StatusBadge>
      );
    case 'completed_plus':
      return (
        <StatusBadge tone="success" icon={<TrendingUpIcon size={13} />}>
          Fait +
        </StatusBadge>
      );
    case 'completed_adapted':
      return (
        <StatusBadge tone="warning" icon={<RefreshCwIcon size={13} />}>
          {usedPlanB ? 'Sauvée · Plan B' : 'Adapté'}
        </StatusBadge>
      );
    case 'rest_decision':
      return (
        <StatusBadge tone="info" icon={<MoonIcon size={13} />}>
          Repos choisi
        </StatusBadge>
      );
    case 'cancelled':
      return <StatusBadge tone="danger">Annulé</StatusBadge>;
    case 'planned':
      return (
        <StatusBadge tone="brand" icon={<CalendarCheckIcon size={13} />}>
          Prévue
        </StatusBadge>
      );
  }
}

function getStatusDotClass(status: SessionRecord['status']): string {
  switch (status) {
    case 'completed_as_planned':
    case 'completed_plus':
      return 'proto-dot proto-dot--success';
    case 'completed_adapted':
      return 'proto-dot proto-dot--warning';
    case 'rest_decision':
      return 'proto-dot proto-dot--info';
    case 'cancelled':
      return 'proto-dot proto-dot--danger';
    case 'planned':
      return 'proto-dot proto-dot--planned';
  }
}

export function TodayTab({
  personaId,
  viewportMode,
  store,
  onUpdateStore,
  onChangeTab,
}: TodayTabProps): JSX.Element {
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'today' | 'week'>('today');
  const [showMobileOptions, setShowMobileOptions] = useState(false);

  const [obstacle, setObstacle] = useState<Exclude<ObstacleKind, 'none'>>('fatigue');
  const [adaptationType, setAdaptationType] =
    useState<Extract<AdaptationType, 'switched_to_ef' | 'reduced_duration' | 'other_sport'>>(
      'reduced_duration',
    );
  const [counterfactual, setCounterfactual] = useState(true);
  const [adaptedMinutes, setAdaptedMinutes] = useState(25);
  const [adaptedKm, setAdaptedKm] = useState(4);
  const [feelingScale, setFeelingScale] = useState(3);

  const [plusMinutes, setPlusMinutes] = useState(50);
  const [plusKm, setPlusKm] = useState(8);
  const [updateRoutineDefault, setUpdateRoutineDefault] = useState(false);

  const [newDayChoice, setNewDayChoice] = useState('Jeudi matin');
  const [sosNote, setSosNote] = useState(
    'Un peu crevé ce soir, besoin d’un petit coup de pouce pour chausser les baskets !',
  );
  const [sosSentFeedback, setSosSentFeedback] = useState(false);

  const [sundayMode, setSundayMode] = useState<'replace' | 'spontaneous'>('replace');
  const [sundaySportId, setSundaySportId] = useState<SportId>('walking');
  const [sundayMinutes, setSundayMinutes] = useState(45);
  const [sundayKm, setSundayKm] = useState(4.5);

  const personaName =
    personaId === 'prisca' ? 'Prisca' : personaId === 'stephane' ? 'Stéphane' : 'Axel';

  const weekMode = store.weekModes[personaId];
  const weekSessions = store.sessions.filter((s) => s.personaId === personaId && s.weekIndex === 4);
  const contractSessions = weekSessions.filter((s) => s.inInitialContract);
  const kpi = computeWeeklyKpis(weekSessions, weekMode);

  const featuredSession =
    weekSessions.find((s) => s.id === editingSessionId) ??
    weekSessions.find((s) => s.isToday) ??
    weekSessions.find((s) => s.status === 'planned') ??
    weekSessions[weekSessions.length - 1];

  const remainingForSundayReplace = weekSessions.filter(
    (s) => s.inInitialContract && (s.status === 'planned' || s.status === 'cancelled'),
  );
  const activeSos = store.sosAlerts.find((a) => !a.boostedByMe);
  const guide = findKnowledgeGuide(featuredSession?.guideId ?? 'ef');
  const isMobile = viewportMode === 'mobile';

  const closeDrawer = (): void => {
    setDrawer(null);
    setEditingSessionId(null);
  };

  const handleOpenAdapt = (target: SessionRecord): void => {
    setEditingSessionId(target.id);
    setAdaptedMinutes(Math.max(20, Math.round(target.plannedMinutes * 0.6)));
    setAdaptedKm(target.plannedKm > 0 ? Math.round(target.plannedKm * 0.6 * 10) / 10 : 0);
    setDrawer((prev) => (prev === 'adapt' ? null : 'adapt'));
  };

  const handleOpenPlus = (target: SessionRecord): void => {
    setEditingSessionId(target.id);
    setPlusMinutes(target.plannedMinutes + 10);
    setPlusKm(target.plannedKm > 0 ? target.plannedKm + 1 : 0);
    setDrawer((prev) => (prev === 'plus' ? null : 'plus'));
  };

  const renderHeroDrawers = (): JSX.Element | null => {
    if (!featuredSession) return null;
    if (
      drawer !== 'adapt' &&
      drawer !== 'plus' &&
      drawer !== 'reschedule' &&
      drawer !== 'rest' &&
      drawer !== 'sos' &&
      drawer !== 'story'
    ) {
      return null;
    }

    return (
      <div className="proto-today-drawer-slot">
        {drawer === 'adapt' ? (
          <div
            className="proto-drawer"
            data-myrte-screen="Onglet 1 : Aujourd'hui"
            data-myrte-type="form"
            data-myrte-label="Tiroir Adapter"
          >
            <h3 className="proto-drawer__title">Adapter ma séance en 3 gestes</h3>
            <div className="proto-field">
              <span className="proto-field__label">1. Condition du jour rencontrée</span>
              <div className="proto-chip-row">
                {OBSTACLE_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`proto-chip ${obstacle === item.id ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setObstacle(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="proto-field">
              <span className="proto-field__label">2. Adaptation effectuée</span>
              <div className="proto-chip-row">
                {ADAPTATION_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`proto-chip ${adaptationType === item.id ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setAdaptationType(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="proto-grid proto-grid--2">
              <div className="proto-field">
                <label htmlFor="adapt-min" className="proto-field__label">
                  Durée réelle (min)
                </label>
                <input
                  id="adapt-min"
                  type="number"
                  min={5}
                  className="proto-input"
                  value={adaptedMinutes}
                  onChange={(e) => setAdaptedMinutes(Number(e.target.value))}
                />
              </div>
              <div className="proto-field">
                <label htmlFor="adapt-km" className="proto-field__label">
                  Distance réelle (km)
                </label>
                <input
                  id="adapt-km"
                  type="number"
                  min={0}
                  step={0.5}
                  className="proto-input"
                  value={adaptedKm}
                  onChange={(e) => setAdaptedKm(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="proto-field">
              <label htmlFor="adapt-feeling" className="proto-field__label">
                Ressenti (Feeling Scale -5 à +5) :{' '}
                {feelingScale > 0 ? `+${feelingScale}` : feelingScale}
              </label>
              <input
                id="adapt-feeling"
                type="range"
                min={-5}
                max={5}
                step={1}
                value={feelingScale}
                onChange={(e) => setFeelingScale(Number(e.target.value))}
              />
            </div>

            <label className="proto-checkbox-row">
              <input
                type="checkbox"
                checked={counterfactual}
                onChange={(e) => setCounterfactual(e.target.checked)}
              />
              <span>Sans cette adaptation, j’aurais probablement annulé ma séance.</span>
            </label>

            <div className="proto-actions-row">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onUpdateStore(
                    adaptSession(store, featuredSession.id, {
                      obstacle,
                      adaptationType,
                      counterfactualChecked: counterfactual,
                      actualMinutes: adaptedMinutes,
                      actualKm: adaptedKm,
                      feelingScale,
                    }),
                  );
                  closeDrawer();
                }}
              >
                Enregistrer en Adapté
              </Button>
              <Button variant="ghost" size="sm" onClick={closeDrawer}>
                Fermer
              </Button>
            </div>
          </div>
        ) : null}

        {drawer === 'plus' ? (
          <div className="proto-drawer">
            <h3 className="proto-drawer__title">Fait + : vous avez fait davantage</h3>
            <div className="proto-grid proto-grid--2">
              <div className="proto-field">
                <label htmlFor="plus-min" className="proto-field__label">
                  Durée réalisée (min)
                </label>
                <input
                  id="plus-min"
                  type="number"
                  className="proto-input"
                  value={plusMinutes}
                  onChange={(e) => setPlusMinutes(Number(e.target.value))}
                />
              </div>
              <div className="proto-field">
                <label htmlFor="plus-km" className="proto-field__label">
                  Distance réalisée (km)
                </label>
                <input
                  id="plus-km"
                  type="number"
                  step={0.5}
                  className="proto-input"
                  value={plusKm}
                  onChange={(e) => setPlusKm(Number(e.target.value))}
                />
              </div>
            </div>
            <label className="proto-checkbox-row">
              <input
                type="checkbox"
                checked={updateRoutineDefault}
                onChange={(e) => setUpdateRoutineDefault(e.target.checked)}
              />
              <span>
                Mettre à jour ma Semaine-Type habituelle avec ces nouvelles valeurs pour les
                prochaines semaines ?
              </span>
            </label>
            <div className="proto-actions-row">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onUpdateStore(
                    validateSessionPlus(store, featuredSession.id, {
                      actualMinutes: plusMinutes,
                      actualKm: plusKm,
                      feelingScale,
                      updateRoutineDefault,
                    }),
                  );
                  closeDrawer();
                }}
              >
                Valider Fait +
              </Button>
              <Button variant="ghost" size="sm" onClick={closeDrawer}>
                Annuler
              </Button>
            </div>
          </div>
        ) : null}

        {drawer === 'reschedule' ? (
          <div className="proto-drawer">
            <h3 className="proto-drawer__title">Décaler la séance sur la semaine</h3>
            <div className="proto-chip-row">
              {['Jeudi matin', 'Vendredi pause midi', 'Samedi matin', 'Dimanche matin'].map(
                (day) => (
                  <button
                    key={day}
                    type="button"
                    className={`proto-chip ${newDayChoice === day ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() => setNewDayChoice(day)}
                  >
                    {day}
                  </button>
                ),
              )}
            </div>
            <div className="proto-actions-row">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onUpdateStore(rescheduleSession(store, featuredSession.id, newDayChoice));
                  closeDrawer();
                }}
              >
                Décaler à {newDayChoice}
              </Button>
              <Button variant="ghost" size="sm" onClick={closeDrawer}>
                Annuler
              </Button>
            </div>
          </div>
        ) : null}

        {drawer === 'rest' ? (
          <div className="proto-drawer">
            <h3 className="proto-drawer__title">Choisir du repos ou annuler sans culpabilité</h3>
            <p className="proto-card-text">
              Prendre du repos en cas de fatigue importante ou de gêne passagère est une décision
              raisonnable (exclue du dénominateur actif, aucune donnée médicale collectée).
            </p>
            <div className="proto-actions-row">
              <Button
                variant="primary"
                size="sm"
                icon={<MoonIcon size={15} />}
                onClick={() => {
                  onUpdateStore(
                    markSessionRestOrCancel(store, featuredSession.id, 'rest_decision', 'fatigue'),
                  );
                  closeDrawer();
                }}
              >
                Enregistrer en Repos choisi
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onUpdateStore(
                    markSessionRestOrCancel(store, featuredSession.id, 'cancelled', 'work_time'),
                  );
                  closeDrawer();
                }}
              >
                Séance annulée (imprévu)
              </Button>
              <Button variant="ghost" size="sm" onClick={closeDrawer}>
                Retour
              </Button>
            </div>
          </div>
        ) : null}

        {drawer === 'sos' ? (
          <div className="proto-drawer">
            <h3 className="proto-drawer__title">Alerter mes Amis proches ★ (Coup de mou)</h3>
            <textarea
              rows={2}
              className="proto-textarea"
              aria-label="Message SOS à vos Amis proches"
              value={sosNote}
              onChange={(e) => setSosNote(e.target.value)}
            />
            {sosSentFeedback ? (
              <StatusBadge tone="success">
                Alerte envoyée à Prisca B. et Stéphane G. (visible dans Cercle)
              </StatusBadge>
            ) : null}
            <div className="proto-actions-row">
              <Button
                variant="primary"
                size="sm"
                icon={<ZapIcon size={15} />}
                onClick={() => {
                  onUpdateStore(triggerUserSos(store, personaName, featuredSession.title, sosNote));
                  setSosSentFeedback(true);
                }}
              >
                Envoyer le signal SOS
              </Button>
              <Button variant="ghost" size="sm" onClick={closeDrawer}>
                Fermer
              </Button>
            </div>
          </div>
        ) : null}

        {drawer === 'story'
          ? (() => {
              const storyData = buildSessionStorySummary(featuredSession);
              return (
                <StoryCardGenerator
                  {...storyData}
                  onClose={closeDrawer}
                  onShareToCircle={() =>
                    onUpdateStore(
                      publishStoryCardToFeed(store, personaId, {
                        title: storyData.title,
                        summary: `${storyData.subtitle} — ${storyData.metricsLine} (${storyData.highlightNote})`,
                        badge: storyData.badgeText,
                      }),
                    )
                  }
                />
              );
            })()
          : null}
      </div>
    );
  };

  const renderUtilityDrawers = (): JSX.Element | null => {
    if (drawer !== 'sunday' && drawer !== 'week_mode') return null;

    return (
      <div className="proto-today-utility-drawers">
        {drawer === 'sunday' ? (
          <div className="proto-drawer">
            <h3 className="proto-drawer__title">Rattrapage du dimanche / Séance bonus</h3>
            <div className="proto-chip-row">
              <button
                type="button"
                className={`proto-chip ${sundayMode === 'replace' ? 'proto-chip--active' : ''}`.trim()}
                onClick={() => setSundayMode('replace')}
              >
                Remplacer une séance manquante
              </button>
              <button
                type="button"
                className={`proto-chip ${sundayMode === 'spontaneous' ? 'proto-chip--active' : ''}`.trim()}
                onClick={() => setSundayMode('spontaneous')}
              >
                Bonus spontané
              </button>
            </div>

            <div className="proto-grid proto-grid--3">
              <div className="proto-field">
                <label htmlFor="sun-sport" className="proto-field__label">
                  Activité
                </label>
                <select
                  id="sun-sport"
                  className="proto-input"
                  value={sundaySportId}
                  onChange={(e) => setSundaySportId(e.target.value as SportId)}
                >
                  {SPORTS_CATALOG.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="proto-field">
                <label htmlFor="sun-min" className="proto-field__label">
                  Durée (min)
                </label>
                <input
                  id="sun-min"
                  type="number"
                  className="proto-input"
                  value={sundayMinutes}
                  onChange={(e) => setSundayMinutes(Number(e.target.value))}
                />
              </div>
              <div className="proto-field">
                <label htmlFor="sun-km" className="proto-field__label">
                  Distance (km)
                </label>
                <input
                  id="sun-km"
                  type="number"
                  step={0.5}
                  className="proto-input"
                  value={sundayKm}
                  onChange={(e) => setSundayKm(Number(e.target.value))}
                />
              </div>
            </div>

            <p className="proto-card-text">
              {sundayMode === 'replace'
                ? remainingForSundayReplace[0]
                  ? `Remplacera « ${remainingForSundayReplace[0].title} » en statut Adapté.`
                  : 'Toutes les séances prévues sont déjà bouclées : passez en Bonus spontané.'
                : 'Ajoutée hors contrat initial : augmente le volume sans dépasser 100 % sur la régularité.'}
            </p>

            <div className="proto-actions-row">
              <Button
                variant="primary"
                size="sm"
                disabled={sundayMode === 'replace' && !remainingForSundayReplace[0]}
                onClick={() => {
                  const sport =
                    SPORTS_CATALOG.find((sp) => sp.id === sundaySportId) ?? SPORTS_CATALOG[2]!;
                  const replaceId = remainingForSundayReplace[0]?.id;
                  onUpdateStore(
                    addSundaySession(store, personaId, sundayMode, {
                      sportId: sport.id,
                      sportLabel: sport.label,
                      title: `${sport.label} du dimanche`,
                      minutes: sundayMinutes,
                      km: sundayKm,
                      ...(replaceId ? { targetSessionIdToReplace: replaceId } : {}),
                    }),
                  );
                  closeDrawer();
                }}
              >
                Enregistrer cette activité
              </Button>
              <Button variant="ghost" size="sm" onClick={closeDrawer}>
                Fermer
              </Button>
            </div>
          </div>
        ) : null}

        {drawer === 'week_mode' ? (
          <div className="proto-drawer">
            <h3 className="proto-drawer__title">Mode de semaine (Pause ou Allégée)</h3>
            <p className="proto-card-text">
              Ajuste le contrat actif sans compter d’annulation en cas de semaine chargée ou de
              vacances.
            </p>
            <div className="proto-chip-row">
              {(
                [
                  ['normal', 'Semaine normale'],
                  ['light', 'Allégée (-1 séance)'],
                  ['pause', 'En Pause'],
                ] as [WeekMode, string][]
              ).map(([modeId, label]) => (
                <button
                  key={modeId}
                  type="button"
                  className={`proto-chip ${weekMode === modeId ? 'proto-chip--active' : ''}`.trim()}
                  onClick={() => {
                    onUpdateStore(setWeekMode(store, personaId, modeId));
                    closeDrawer();
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  };

  const renderFeaturedHero = (): JSX.Element | null => {
    if (!featuredSession) return null;
    const isPlanned = featuredSession.status === 'planned';
    const shownMinutes = isPlanned
      ? featuredSession.plannedMinutes
      : featuredSession.actualMinutes || featuredSession.plannedMinutes;
    const shownKm = isPlanned ? featuredSession.plannedKm : featuredSession.actualKm;

    return (
      <section
        className="proto-today-hero"
        aria-label="Séance du jour"
        data-myrte-screen="Onglet 1 : Aujourd'hui"
        data-myrte-type="card"
        data-myrte-label="Carte séance du jour"
      >
        <div className="proto-today-hero__head">
          <h2 className="proto-today-hero__title">{featuredSession.title}</h2>
          {getSessionStatusBadge(featuredSession.status, featuredSession.usedPlanB)}
        </div>

        <div className="proto-today-hero__sub">
          <span className="proto-inline-label">
            {featuredSession.sportId === 'strength' ? (
              <DumbbellIcon size={14} />
            ) : (
              <FootprintsIcon size={14} />
            )}
            <span>
              {featuredSession.sportLabel} · {featuredSession.dayLabel} ·{' '}
              {featuredSession.timeCueLabel}
            </span>
          </span>
        </div>

        <div className="proto-metric-strip myrte-tabular">
          <span className="proto-metric-item">
            <ClockIcon size={14} /> {shownMinutes} min
          </span>
          {shownKm > 0 ? (
            <span className="proto-metric-item">
              <FootprintsIcon size={14} /> {shownKm} km
            </span>
          ) : null}
          <span className="proto-metric-item">
            <UsersIcon size={14} />{' '}
            {featuredSession.socialContext === 'group'
              ? 'En groupe'
              : featuredSession.socialContext === 'duo'
                ? 'À deux'
                : 'En solo'}
          </span>
        </div>

        <div className="proto-planb-strip">
          <CalendarClockIcon size={15} />
          <span>
            <strong>Plan B prêt :</strong> {featuredSession.planBDescription}
          </span>
        </div>

        {isPlanned ? (
          <div className="proto-today-actions-block">
            <div className="proto-today-primary-actions">
              <Button
                variant="primary"
                size={isMobile ? 'md' : 'lg'}
                fullWidth={isMobile}
                icon={<CheckCircleIcon size={17} />}
                data-myrte-screen="Onglet 1 : Aujourd'hui"
                data-myrte-type="button"
                data-myrte-label="Fait comme prévu"
                onClick={() => {
                  onUpdateStore(validateSessionAsPlanned(store, featuredSession.id, feelingScale));
                  closeDrawer();
                }}
              >
                Fait comme prévu (1 clic)
              </Button>
              <Button
                variant="secondary"
                size={isMobile ? 'md' : 'lg'}
                fullWidth={isMobile}
                icon={<CalendarClockIcon size={16} />}
                data-myrte-screen="Onglet 1 : Aujourd'hui"
                data-myrte-type="button"
                data-myrte-label="Activer mon plan de secours"
                onClick={() => {
                  onUpdateStore(activatePlanB(store, featuredSession.id, true, 'work_time'));
                  closeDrawer();
                }}
              >
                Plan de secours
              </Button>
            </div>

            {isMobile ? (
              <div className="proto-mobile-secondary-bar">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<RefreshCwIcon size={14} />}
                  data-myrte-screen="Onglet 1 : Aujourd'hui"
                  data-myrte-type="button"
                  data-myrte-label="Adapter"
                  onClick={() => handleOpenAdapt(featuredSession)}
                >
                  Adapter
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<ZapIcon size={14} />}
                  data-myrte-screen="Onglet 1 : Aujourd'hui"
                  data-myrte-type="button"
                  data-myrte-label="SOS Coup de mou"
                  onClick={() => {
                    setSosSentFeedback(false);
                    setDrawer((prev) => (prev === 'sos' ? null : 'sos'));
                  }}
                >
                  Coup de mou
                </Button>
                <button
                  type="button"
                  className="proto-more-toggle"
                  aria-expanded={showMobileOptions}
                  onClick={() => setShowMobileOptions((prev) => !prev)}
                >
                  <span>Options</span>
                  <ChevronDownIcon
                    size={14}
                    className={`myrte-disclosure__chevron ${showMobileOptions ? 'myrte-disclosure__chevron--open' : ''}`.trim()}
                  />
                </button>
              </div>
            ) : null}

            {!isMobile || showMobileOptions ? (
              <div className="proto-today-tertiary-actions">
                {!isMobile ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<RefreshCwIcon size={14} />}
                    data-myrte-screen="Onglet 1 : Aujourd'hui"
                    data-myrte-type="button"
                    data-myrte-label="Adapter"
                    onClick={() => handleOpenAdapt(featuredSession)}
                  >
                    Adapter
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<CalendarCheckIcon size={14} />}
                  onClick={() => {
                    setEditingSessionId(featuredSession.id);
                    setDrawer((prev) => (prev === 'reschedule' ? null : 'reschedule'));
                  }}
                >
                  Décaler
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<TrendingUpIcon size={14} />}
                  onClick={() => handleOpenPlus(featuredSession)}
                >
                  Fait +
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<MoonIcon size={14} />}
                  onClick={() => {
                    setEditingSessionId(featuredSession.id);
                    setDrawer((prev) => (prev === 'rest' ? null : 'rest'));
                  }}
                >
                  Repos choisi
                </Button>
                {!isMobile ? (
                  <Button
                    variant="danger"
                    size="sm"
                    icon={<ZapIcon size={14} />}
                    data-myrte-screen="Onglet 1 : Aujourd'hui"
                    data-myrte-type="button"
                    data-myrte-label="SOS Coup de mou"
                    onClick={() => {
                      setSosSentFeedback(false);
                      setDrawer((prev) => (prev === 'sos' ? null : 'sos'));
                    }}
                  >
                    Coup de mou
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="proto-post-done" aria-live="polite">
            <div className="proto-inline-between">
              <span className="proto-card-text">
                Réalisé :{' '}
                <strong className="myrte-tabular">
                  {featuredSession.actualMinutes} min
                  {featuredSession.actualKm > 0 ? ` · ${featuredSession.actualKm} km` : ''}
                </strong>
              </span>
              <div className="proto-actions-row">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setDrawer((prev) => (prev === 'story' ? null : 'story'))}
                >
                  Carte Story SVG
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleOpenAdapt(featuredSession)}>
                  Modifier
                </Button>
              </div>
            </div>

            <div className="proto-field">
              <span className="proto-field__label">
                Ressenti (-5 à +5) :{' '}
                {featuredSession.feelingScale !== undefined
                  ? featuredSession.feelingScale > 0
                    ? `+${featuredSession.feelingScale}`
                    : featuredSession.feelingScale
                  : 'Non noté'}
              </span>
              <div className="proto-chip-row">
                {[-3, -1, 0, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    className={`proto-chip ${featuredSession.feelingScale === score ? 'proto-chip--active' : ''}`.trim()}
                    onClick={() =>
                      onUpdateStore(updateSessionFeeling(store, featuredSession.id, score))
                    }
                  >
                    {score > 0 ? `+${score}` : score}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {renderHeroDrawers()}

        {!isMobile || showMobileOptions || !isPlanned ? (
          <div className="proto-today-disclosure">
            <DisclosurePanel
              title={`Comprendre · ${guide.title}`}
              icon={<LightbulbIcon size={15} />}
              badge={<StatusBadge tone="info">{guide.sportBadge}</StatusBadge>}
              data-myrte-screen="Onglet 1 : Aujourd'hui"
              data-myrte-type="disclosure"
              data-myrte-label={`Capsule ${guide.title}`}
            >
              <p>
                <strong>Objectif :</strong> {guide.oneLineGoal}
              </p>
              <p>
                <strong>Repère concret :</strong> {guide.concreteCue}
              </p>
              <p>
                <strong>Pourquoi c’est utile :</strong> {guide.whyItHelps} <em>{guide.fieldTip}</em>
              </p>
            </DisclosurePanel>
          </div>
        ) : null}
      </section>
    );
  };

  const renderSosStrip = (): JSX.Element => (
    <div
      className={`proto-sos-strip ${activeSos ? 'proto-sos-strip--active' : ''}`.trim()}
      data-myrte-screen="Onglet 1 : Aujourd'hui"
      data-myrte-type="banner"
      data-myrte-label="Bandeau Amis proches et SOS"
    >
      <div className="proto-sos-strip__content">
        <span className="proto-inline-label">
          {activeSos ? <ZapIcon size={15} /> : <StarIcon size={14} />}
          <span className={isMobile ? 'proto-sos-strip__msg' : undefined}>
            {activeSos ? (
              isMobile ? (
                <>
                  <strong>SOS {activeSos.senderName}</strong> · Besoin d’un coup de pouce
                </>
              ) : (
                <>
                  <strong>SOS · {activeSos.senderName} :</strong> {activeSos.message}
                </>
              )
            ) : (
              'Prisca B. a sauvé sa séance hier grâce au Plan B'
            )}
          </span>
        </span>
      </div>
      <div className="proto-actions-row">
        {activeSos ? (
          <Button
            variant="primary"
            size="sm"
            icon={<ZapIcon size={13} />}
            onClick={() =>
              onUpdateStore(
                sendSosBoostToMember(
                  store,
                  activeSos.id,
                  'Même 20 min en EF, ça compte ! Je suis avec toi.',
                ),
              )
            }
          >
            {isMobile ? 'Boost' : 'Boost (1 clic)'}
          </Button>
        ) : null}
        {!isMobile ? (
          <Button variant="ghost" size="sm" onClick={() => onChangeTab('circle')}>
            Cercle
          </Button>
        ) : null}
      </div>
    </div>
  );

  const renderWeekAgenda = (): JSX.Element => (
    <section className="proto-week-panel" aria-label="Programme de la semaine S4">
      <div className="proto-week-panel__head">
        <h2 className="proto-section__title">Semaine S4 ({weekSessions.length})</h2>
        <button
          type="button"
          className="proto-link-btn"
          data-myrte-screen="Onglet 1 : Aujourd'hui"
          data-myrte-type="button"
          data-myrte-label="Adapter ma semaine Pause ou Allégée"
          onClick={() => setDrawer((prev) => (prev === 'week_mode' ? null : 'week_mode'))}
        >
          Mode semaine
        </button>
      </div>

      <ul className="proto-agenda-list">
        {weekSessions.map((session) => {
          const isSelected = session.id === featuredSession?.id;
          return (
            <li
              key={session.id}
              className={`proto-agenda-row ${isSelected ? 'proto-agenda-row--selected' : ''}`.trim()}
            >
              <div className="proto-agenda-row__info">
                <span className={getStatusDotClass(session.status)} aria-hidden="true" />
                <div className="proto-agenda-row__text">
                  <div className="proto-agenda-row__title">{session.title}</div>
                  <div className="proto-agenda-row__meta myrte-tabular">
                    {session.dayLabel} · {session.actualMinutes || session.plannedMinutes} min
                    {(session.actualKm || session.plannedKm) > 0
                      ? ` · ${session.actualKm || session.plannedKm} km`
                      : ''}
                  </div>
                </div>
              </div>
              <div className="proto-agenda-row__action">
                {session.status === 'planned' && !isSelected ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onUpdateStore(validateSessionAsPlanned(store, session.id))}
                  >
                    Valider
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingSessionId(session.id);
                      if (isMobile) setMobileView('today');
                    }}
                  >
                    {isSelected ? 'Affichée' : 'Ouvrir'}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="proto-week-panel__foot">
        <Button
          variant="secondary"
          size="sm"
          icon={<PlusIcon size={14} />}
          data-myrte-screen="Onglet 1 : Aujourd'hui"
          data-myrte-type="button"
          data-myrte-label="Rattrapage du dimanche et Séance bonus"
          onClick={() => setDrawer((prev) => (prev === 'sunday' ? null : 'sunday'))}
        >
          Rattrapage dimanche / Bonus
        </Button>
      </div>
    </section>
  );

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 1 : Aujourd'hui">
      {/* En-tête compact + Bande de rythme hebdo S4 */}
      <header className="proto-rhythm-head">
        <div className="proto-rhythm-head__left">
          <h1 className="proto-page-title">Bonjour {personaName}</h1>
          {weekMode !== 'normal' ? (
            <StatusBadge tone="info" icon={<SlidersIcon size={12} />}>
              {weekMode === 'pause' ? 'Semaine en Pause' : 'Semaine Allégée'}
            </StatusBadge>
          ) : null}
        </div>

        <div
          className="proto-rhythm-strip"
          data-myrte-screen="Onglet 1 : Aujourd'hui"
          data-myrte-type="card"
          data-myrte-label="KPI Semaine S4"
        >
          <div className="proto-rhythm-bars" aria-hidden="true">
            {contractSessions.map((s) => (
              <span key={s.id} className={`proto-rhythm-bar ${getStatusDotClass(s.status)}`} />
            ))}
          </div>
          <span className="proto-rhythm-numbers myrte-tabular">
            {weekMode === 'pause'
              ? 'Pause'
              : `${kpi.completedCount}/${kpi.activeDenominator} · ${kpi.regularityActivePct ?? 0} %`}
            {kpi.planBCount > 0 ? ` · ${kpi.planBCount} Plan B` : ''}
          </span>
        </div>
      </header>

      {isMobile ? (
        <>
          <div className="proto-segment proto-segment--full" role="tablist" aria-label="Vue mobile">
            <button
              type="button"
              role="tab"
              aria-selected={mobileView === 'today'}
              className={`proto-segment__btn ${mobileView === 'today' ? 'proto-segment__btn--active' : ''}`.trim()}
              onClick={() => setMobileView('today')}
            >
              Aujourd’hui
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileView === 'week'}
              className={`proto-segment__btn ${mobileView === 'week' ? 'proto-segment__btn--active' : ''}`.trim()}
              onClick={() => setMobileView('week')}
            >
              Semaine ({weekSessions.length})
            </button>
          </div>

          {mobileView === 'today' ? (
            <div className="proto-stack">
              {activeSos ? renderSosStrip() : null}
              {renderFeaturedHero()}
            </div>
          ) : (
            <div className="proto-stack">
              {renderWeekAgenda()}
              {renderUtilityDrawers()}
              {renderSosStrip()}
            </div>
          )}
        </>
      ) : (
        <div className="proto-today-cockpit">
          <div className="proto-today-cockpit__main">
            {renderFeaturedHero()}
            {renderUtilityDrawers()}
          </div>
          <aside className="proto-today-cockpit__rail" aria-label="Semaine et Cercle proche">
            {renderSosStrip()}
            {renderWeekAgenda()}
          </aside>
        </div>
      )}
    </div>
  );
}

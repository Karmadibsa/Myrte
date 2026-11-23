import { useState, type JSX } from 'react';
import {
  Button,
  CalendarCheckIcon,
  CalendarClockIcon,
  Card,
  CheckCircleIcon,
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
  StatTile,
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
import type { AppTabId } from '../state/prototype-state';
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

export function TodayTab({
  personaId,
  store,
  onUpdateStore,
  onChangeTab,
}: TodayTabProps): JSX.Element {
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [showAllWeek, setShowAllWeek] = useState(false);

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
  const kpi = computeWeeklyKpis(weekSessions, weekMode);

  const featuredSession =
    weekSessions.find((s) => s.id === editingSessionId) ??
    weekSessions.find((s) => s.isToday) ??
    weekSessions.find((s) => s.status === 'planned') ??
    weekSessions[weekSessions.length - 1];

  const remainingForSundayReplace = weekSessions.filter(
    (s) => s.inInitialContract && (s.status === 'planned' || s.status === 'cancelled'),
  );
  const otherWeekSessions = weekSessions.filter((s) => s.id !== featuredSession?.id);
  const visibleOtherSessions = showAllWeek ? otherWeekSessions : otherWeekSessions.slice(0, 3);

  const activeSos = store.sosAlerts.find((a) => !a.boostedByMe);
  const guide = findKnowledgeGuide(featuredSession?.guideId ?? 'ef');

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

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 1 : Aujourd'hui">
      <div className="proto-page-head">
        <div className="proto-inline-between">
          <h1 className="proto-page-title">Bonjour {personaName}</h1>
          {weekMode !== 'normal' ? (
            <StatusBadge tone="info" icon={<SlidersIcon size={13} />}>
              {weekMode === 'pause' ? 'Semaine en Pause' : 'Semaine Allégée'}
            </StatusBadge>
          ) : null}
        </div>
        <p className="proto-page-subtitle">
          Niveau 1 · Comprendre votre semaine et agir en un geste (Semaine S4).
        </p>
      </div>

      {/* NIVEAU 1 — 3 indicateurs synthétiques */}
      <div className="proto-stats-grid">
        <StatTile
          label="Semaine S4"
          value={
            weekMode === 'pause' ? 'En pause' : `${kpi.completedCount} / ${kpi.activeDenominator}`
          }
          meta={
            kpi.bonusCount > 0 ? `+ ${kpi.bonusCount} séance bonus` : 'Contrat Semaine-Type actif'
          }
          tone="brand"
          icon={<CalendarCheckIcon size={16} />}
          data-myrte-screen="Onglet 1 : Aujourd'hui"
          data-myrte-type="card"
          data-myrte-label="KPI Semaine S4"
        />
        <StatTile
          label="Régularité active"
          value={kpi.regularityActivePct === null ? 'Pause' : `${kpi.regularityActivePct} %`}
          meta={`${kpi.adaptedCount} adaptée(s) · ${kpi.planBCount} Plan B`}
          tone="success"
          icon={<CheckCircleIcon size={16} />}
          data-myrte-screen="Onglet 1 : Aujourd'hui"
          data-myrte-type="card"
          data-myrte-label="KPI Régularité active"
        />
        <StatTile
          label="Plan de secours"
          value={featuredSession ? 'Prêt' : 'OK'}
          meta={featuredSession ? featuredSession.planBDescription : 'Tout est validé'}
          tone="warning"
          icon={<CalendarClockIcon size={16} />}
          data-myrte-screen="Onglet 1 : Aujourd'hui"
          data-myrte-type="card"
          data-myrte-label="KPI Plan de secours"
        />
      </div>

      {/* Bandeau Amis proches & alerte SOS instantanée */}
      <Card
        padding="sm"
        variant={activeSos ? 'highlight' : 'subtle'}
        data-myrte-screen="Onglet 1 : Aujourd'hui"
        data-myrte-type="banner"
        data-myrte-label="Bandeau Amis proches et SOS"
      >
        <div className="proto-inline-between">
          <div className="proto-inline-label">
            {activeSos ? <ZapIcon size={16} /> : <StarIcon size={15} />}
            <span>
              {activeSos ? (
                <>
                  <strong>SOS Coup de mou · {activeSos.senderName} :</strong> {activeSos.message}
                </>
              ) : (
                'Prisca B. a sauvé sa séance hier grâce à son Plan B (25 min EF)'
              )}
            </span>
          </div>
          <div className="proto-actions-row">
            {activeSos ? (
              <Button
                variant="primary"
                size="sm"
                icon={<ZapIcon size={14} />}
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
                Envoyer un boost (1 clic)
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" onClick={() => onChangeTab('circle')}>
              Voir le Cercle
            </Button>
          </div>
        </div>
      </Card>

      {/* CARTE PRINCIPALE DE LA SÉANCE DU JOUR */}
      {featuredSession ? (
        <Card
          padding="lg"
          variant="highlight"
          as="article"
          data-myrte-screen="Onglet 1 : Aujourd'hui"
          data-myrte-type="card"
          data-myrte-label="Carte séance du jour"
        >
          <div className="proto-inline-between">
            <div className="proto-session-card__header">
              <StatusBadge
                tone="brand"
                icon={
                  featuredSession.sportId === 'strength' ? (
                    <DumbbellIcon size={14} />
                  ) : (
                    <FootprintsIcon size={14} />
                  )
                }
              >
                {featuredSession.sportLabel} · {featuredSession.dayLabel}
              </StatusBadge>
              <StatusBadge tone="info" icon={<ClockIcon size={14} />}>
                {featuredSession.plannedMinutes} min
                {featuredSession.plannedKm > 0 ? ` · ${featuredSession.plannedKm} km` : ''}
              </StatusBadge>
              <StatusBadge tone="neutral" icon={<UsersIcon size={13} />}>
                {featuredSession.socialContext === 'group'
                  ? 'En groupe'
                  : featuredSession.socialContext === 'duo'
                    ? 'À deux'
                    : 'En solo'}
              </StatusBadge>
            </div>
            {getSessionStatusBadge(featuredSession.status, featuredSession.usedPlanB)}
          </div>

          <h2 className="proto-card-title">{featuredSession.title}</h2>
          <p className="proto-card-text">
            Créneau : <strong>{featuredSession.timeCueLabel}</strong> · Plan B prêt :{' '}
            <em>{featuredSession.planBDescription}</em>
          </p>

          {featuredSession.status === 'planned' ? (
            <div className="proto-actions-stack">
              {/* Règle 7 : 1 seul bouton primaire plein mis en avant */}
              <Button
                variant="primary"
                size="md"
                fullWidth
                icon={<CheckCircleIcon size={18} />}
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

              <div className="proto-actions-row">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<CalendarClockIcon size={15} />}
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
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RefreshCwIcon size={15} />}
                  data-myrte-screen="Onglet 1 : Aujourd'hui"
                  data-myrte-type="button"
                  data-myrte-label="Adapter"
                  onClick={() => handleOpenAdapt(featuredSession)}
                >
                  Adapter
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<CalendarCheckIcon size={15} />}
                  onClick={() => {
                    setEditingSessionId(featuredSession.id);
                    setDrawer((prev) => (prev === 'reschedule' ? null : 'reschedule'));
                  }}
                >
                  Décaler
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<TrendingUpIcon size={15} />}
                  onClick={() => handleOpenPlus(featuredSession)}
                >
                  Fait +
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<MoonIcon size={15} />}
                  onClick={() => {
                    setEditingSessionId(featuredSession.id);
                    setDrawer((prev) => (prev === 'rest' ? null : 'rest'));
                  }}
                >
                  Repos choisi
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<ZapIcon size={15} />}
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
              </div>
            </div>
          ) : (
            <div className="proto-post-done proto-mt-3">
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
                    variant="secondary"
                    size="sm"
                    onClick={() => setDrawer((prev) => (prev === 'story' ? null : 'story'))}
                  >
                    Carte Story SVG
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenAdapt(featuredSession)}
                  >
                    Modifier ma saisie
                  </Button>
                </div>
              </div>

              <div className="proto-field proto-mt-2">
                <span className="proto-field__label">
                  Feeling Scale (-5 à +5) :{' '}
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

          {/* NIVEAU 2 — Tiroir fluide Adapter (<= 3 taps) */}
          {drawer === 'adapt' ? (
            <div
              className="proto-drawer proto-mt-3"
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
            <div className="proto-drawer proto-mt-3">
              <h3 className="proto-drawer__title">Fait + : vous avez fait davantage !</h3>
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
            <div className="proto-drawer proto-mt-3">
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
            <div className="proto-drawer proto-mt-3">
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
                      markSessionRestOrCancel(
                        store,
                        featuredSession.id,
                        'rest_decision',
                        'fatigue',
                      ),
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
            <div className="proto-drawer proto-mt-3">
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
                  Alerte envoyée à Prisca B. et Stéphane G. (visible dans Onglet 2)
                </StatusBadge>
              ) : null}
              <div className="proto-actions-row">
                <Button
                  variant="primary"
                  size="sm"
                  icon={<ZapIcon size={15} />}
                  onClick={() => {
                    onUpdateStore(
                      triggerUserSos(store, personaName, featuredSession.title, sosNote),
                    );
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

          {drawer === 'story' ? (
            <div className="proto-mt-3">
              {(() => {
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
              })()}
            </div>
          ) : null}

          {/* NIVEAU 3 — Vue Comprendre / Le saviez-vous ? */}
          <div className="proto-disclosure-slot">
            <DisclosurePanel
              title={`Comprendre · ${guide.title} (Le saviez-vous ?)`}
              icon={<LightbulbIcon size={16} />}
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
        </Card>
      ) : null}

      {/* Autres séances de la semaine S4 (max 3 affichées par défaut — Règle 5) */}
      <section className="proto-section" aria-label="Autres séances de la semaine S4">
        <div className="proto-inline-between">
          <h2 className="proto-section__title">Mes autres séances de la semaine S4</h2>
          {otherWeekSessions.length > 3 ? (
            <Button variant="ghost" size="sm" onClick={() => setShowAllWeek((p) => !p)}>
              {showAllWeek ? 'Voir moins' : `Tout voir (${otherWeekSessions.length})`}
            </Button>
          ) : null}
        </div>

        <div className="proto-grid proto-grid--3">
          {visibleOtherSessions.map((session) => (
            <Card key={session.id} padding="md" variant="default">
              <div className="proto-inline-between">
                <span className="proto-history-meta">{session.dayLabel}</span>
                {getSessionStatusBadge(session.status, session.usedPlanB)}
              </div>
              <h3 className="proto-card-title proto-mt-2">{session.title}</h3>
              <p className="proto-card-text">
                {session.sportLabel} · {session.actualMinutes || session.plannedMinutes} min
                {(session.actualKm || session.plannedKm) > 0
                  ? ` · ${session.actualKm || session.plannedKm} km`
                  : ''}
              </p>
              <div className="proto-actions-row proto-mt-2">
                {session.status === 'planned' ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onUpdateStore(validateSessionAsPlanned(store, session.id))}
                  >
                    Valider (1 clic)
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => setEditingSessionId(session.id)}>
                    Ouvrir / Corriger
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Actions de protection H1 (Rattrapage dimanche & Semaine Pause / Allégée) */}
      <div className="proto-actions-row">
        <Button
          variant="secondary"
          size="md"
          icon={<PlusIcon size={16} />}
          data-myrte-screen="Onglet 1 : Aujourd'hui"
          data-myrte-type="button"
          data-myrte-label="Rattrapage du dimanche et Séance bonus"
          onClick={() => setDrawer((prev) => (prev === 'sunday' ? null : 'sunday'))}
        >
          Rattrapage du dimanche / Séance bonus
        </Button>
        <Button
          variant="secondary"
          size="md"
          icon={<SlidersIcon size={16} />}
          data-myrte-screen="Onglet 1 : Aujourd'hui"
          data-myrte-type="button"
          data-myrte-label="Adapter ma semaine Pause ou Allégée"
          onClick={() => setDrawer((prev) => (prev === 'week_mode' ? null : 'week_mode'))}
        >
          Adapter ma semaine (Pause / Allégée)
        </Button>
      </div>

      {drawer === 'sunday' ? (
        <Card padding="md" variant="subtle">
          <h3 className="proto-drawer__title">Les scénarios du dimanche soir (§8.2)</h3>
          <div className="proto-chip-row proto-mt-2">
            <button
              type="button"
              className={`proto-chip ${sundayMode === 'replace' ? 'proto-chip--active' : ''}`.trim()}
              onClick={() => setSundayMode('replace')}
            >
              Remplacer une séance prévue manquante
            </button>
            <button
              type="button"
              className={`proto-chip ${sundayMode === 'spontaneous' ? 'proto-chip--active' : ''}`.trim()}
              onClick={() => setSundayMode('spontaneous')}
            >
              Ajouter une séance Bonus Spontanée
            </button>
          </div>

          <div className="proto-grid proto-grid--3 proto-mt-2">
            <div className="proto-field">
              <label htmlFor="sun-sport" className="proto-field__label">
                Activité réalisée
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

          <p className="proto-card-text proto-mt-2">
            {sundayMode === 'replace'
              ? remainingForSundayReplace[0]
                ? `Cette activité remplacera « ${remainingForSundayReplace[0].title} » en statut Adapté.`
                : 'Toutes les séances prévues sont déjà bouclées : passez en mode Bonus Spontanée !'
              : 'Ajoutée hors contrat initial : elle augmente votre volume sans dépasser 100 % sur la régularité.'}
          </p>

          <div className="proto-actions-row proto-mt-2">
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
        </Card>
      ) : null}

      {drawer === 'week_mode' ? (
        <Card padding="md" variant="subtle">
          <h3 className="proto-drawer__title">
            Adapter ma semaine (Vacances, déplacement, fatigue)
          </h3>
          <p className="proto-card-text">
            Le mode Pause ou Allégée ajuste le dénominateur actif sans compter d’annulation dans
            votre régularité.
          </p>
          <div className="proto-chip-row proto-mt-2">
            {(
              [
                ['normal', 'Semaine normale (contrat plein)'],
                ['light', 'Semaine Allégée (-1 séance)'],
                ['pause', 'Semaine en Pause (0 exigence)'],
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
        </Card>
      ) : null}
    </div>
  );
}

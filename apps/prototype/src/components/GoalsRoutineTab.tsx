import { useEffect, useRef, useState, type JSX } from 'react';
import {
  Button,
  Card,
  ChevronDownIcon,
  ClockIcon,
  DisclosurePanel,
  EditIcon,
  ImageIcon,
  LightbulbIcon,
  LockIcon,
  MapPinIcon,
  PlusIcon,
  RefreshCwIcon,
  StarIcon,
  StatusBadge,
  TrashIcon,
  UserIcon,
  UsersIcon,
  ZapIcon,
} from '@myrte/ui';
import {
  KNOWLEDGE_GUIDES,
  SPORTS_CATALOG,
  TIME_CUE_OPTIONS,
  type ActivePersonaId,
  type GoalCategory,
  type GoalDeadlineMode,
  type SocialContextMode,
  type SportId,
  type TimeCueId,
  type VisibilityScope,
} from '../data/cercle-axel-seed';
import {
  addBodyMetricEntry,
  addCustomTag,
  addGoal,
  addRoutineSlot,
  deleteBodyMetricEntry,
  deleteGoal,
  deleteRoutineSlot,
  editGoal,
  publishStoryCardToFeed,
  setBodyMetricsConsent,
  updateGoalProgress,
  updateGoalVisibility,
  updateRoutineSlot,
  type PrototypeStoreState,
} from '../state/prototype-store';
import { getShortDayCode, SportIcon } from './SportIcon';
import { StoryCardGenerator, buildGoalStorySummary } from './StoryCardGenerator';
import { EmptyState } from './ViewFeedback';
import { useTablistKeyDown } from '../utils/a11y-hooks';

export type GoalsSubTab = 'goals' | 'routine' | 'guides';

export interface GoalsRoutineTabProps {
  personaId: ActivePersonaId;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState, undoMessage?: string) => void;
  initialSubTab?: GoalsSubTab;
}

const CATEGORY_LABELS: Record<GoalCategory, string> = {
  regularity: 'Régularité',
  sport_cap: 'Cap sportif',
  wellbeing: 'Bien-être /10',
};

const VISIBILITY_OPTIONS: readonly { id: VisibilityScope; label: string }[] = [
  { id: 'private', label: 'Privé' },
  { id: 'close_friends', label: 'Amis proches' },
  { id: 'friends', label: 'Tous mes Amis' },
];

function renderVisibilityPillContent(visibility: VisibilityScope): {
  icon: JSX.Element;
  label: string;
} {
  switch (visibility) {
    case 'private':
      return { icon: <LockIcon size={12} />, label: 'Privé' };
    case 'close_friends':
      return { icon: <StarIcon size={12} />, label: 'Amis proches' };
    case 'friends':
      return { icon: <UsersIcon size={12} />, label: 'Amis' };
  }
}

export function GoalsRoutineTab({
  personaId,
  store,
  onUpdateStore,
  initialSubTab = 'goals',
}: GoalsRoutineTabProps): JSX.Element {
  const [subTab, setSubTab] = useState<GoalsSubTab>(initialSubTab);
  const [openVisibilityGoalId, setOpenVisibilityGoalId] = useState<string | null>(null);
  const [storyGoalId, setStoryGoalId] = useState<string | null>(null);
  const storySectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const handleGoalsTabKeyDown = useTablistKeyDown<GoalsSubTab>(
    ['goals', 'routine', 'guides'],
    subTab,
    setSubTab,
  );

  useEffect(() => {
    if (!storyGoalId) return;
    window.requestAnimationFrame(() => {
      storySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [storyGoalId]);

  const [goalFormOpen, setGoalFormOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState<GoalCategory>('sport_cap');
  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState(10);
  const [newUnit, setNewUnit] = useState('km');
  const [newDeadlineMode, setNewDeadlineMode] = useState<GoalDeadlineMode>('flexible_period');
  const [newDeadlineDate, setNewDeadlineDate] = useState('2027-03-29');
  const [newVisibility, setNewVisibility] = useState<VisibilityScope>(
    store.privacyDefaults.defaultVisibility,
  );

  // Private body metrics input
  const [metricsExpanded, setMetricsExpanded] = useState(true);
  const [confirmRevokeBody, setConfirmRevokeBody] = useState(false);
  const [metricLabelInput, setMetricLabelInput] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [waistInput, setWaistInput] = useState('');

  const [slotFormOpen, setSlotFormOpen] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotMode, setSlotMode] = useState<'fixed_day' | 'floating_bank'>('fixed_day');
  const [slotDay, setSlotDay] = useState('Jeudi');
  const [slotCue, setSlotCue] = useState<TimeCueId>('after_work');
  const [slotFixedTime, setSlotFixedTime] = useState('19:00');
  const [slotSportId, setSlotSportId] = useState<SportId>('running');
  const [customSportLabel, setCustomSportLabel] = useState('Padel');
  const [slotTag, setSlotTag] = useState('EF');
  const [newCustomTag, setNewCustomTag] = useState('');
  const [slotMinutes, setSlotMinutes] = useState(45);
  const [slotKm, setSlotKm] = useState(7);
  const [slotContext, setSlotContext] = useState<SocialContextMode>('solo');
  const [slotPlanB, setSlotPlanB] = useState('25 min EF ou gainage maison');
  const [alsoAddToWeek4, setAlsoAddToWeek4] = useState(true);

  const [guideFilter, setGuideFilter] = useState<string>('all');
  const [guideQuery, setGuideQuery] = useState('');

  const profile = store.profileOverrides[personaId];
  const orderedSports = [
    ...SPORTS_CATALOG.filter((sp) => profile.favoriteSports.includes(sp.id)),
    ...SPORTS_CATALOG.filter((sp) => !profile.favoriteSports.includes(sp.id)),
  ];
  const goals = store.goals.filter((g) => g.personaId === personaId);
  const slots = store.routineSlots.filter((s) => s.personaId === personaId);
  const bodyTrack = store.bodyMetrics[personaId];
  const bodyConsent = store.questionnaires.bodyMetricsConsentByPersona[personaId] ?? false;
  const selectedSport = SPORTS_CATALOG.find((sp) => sp.id === slotSportId) ?? SPORTS_CATALOG[0]!;
  const combinedTags = [...selectedSport.tags, ...store.customTags];

  const handleToggleNewGoalForm = (): void => {
    if (goalFormOpen && !editingGoalId) {
      setGoalFormOpen(false);
      return;
    }
    setEditingGoalId(null);
    setNewCategory('sport_cap');
    setNewTitle('');
    setNewTarget(10);
    setNewUnit('km');
    setNewDeadlineMode('flexible_period');
    setNewDeadlineDate('2027-03-29');
    setNewVisibility(store.privacyDefaults.defaultVisibility);
    setGoalFormOpen(true);
  };

  const handleToggleNewSlotForm = (): void => {
    if (slotFormOpen && !editingSlotId) {
      setSlotFormOpen(false);
      return;
    }
    const defaultSportId = profile.favoriteSports[0] ?? 'running';
    const def = SPORTS_CATALOG.find((s) => s.id === defaultSportId) ?? SPORTS_CATALOG[0]!;
    setEditingSlotId(null);
    setSlotMode('fixed_day');
    setSlotDay('Jeudi');
    setSlotCue('after_work');
    setSlotFixedTime('19:00');
    setSlotSportId(def.id);
    setSlotTag(def.tags[0] ?? 'EF');
    setSlotMinutes(def.defaultMinutes);
    setSlotKm(def.defaultKm);
    setSlotContext('solo');
    setSlotPlanB('25 min EF ou gainage maison');
    setAlsoAddToWeek4(true);
    setSlotFormOpen(true);
  };

  const handleSaveGoal = (): void => {
    if (!newTitle.trim()) return;
    const deadlineLabel =
      newDeadlineMode === 'free'
        ? 'À mon rythme'
        : newDeadlineMode === 'flexible_period'
          ? 'D’ici 3 mois'
          : newDeadlineDate
            ? `Échéance ${newDeadlineDate.split('-').reverse().join('/')}`
            : 'Date précise';

    if (editingGoalId) {
      onUpdateStore(
        editGoal(store, editingGoalId, {
          category: newCategory,
          title: newTitle.trim(),
          targetValue: Math.max(1, newTarget),
          unit: newUnit.trim() || 'rep.',
          deadlineMode: newDeadlineMode,
          deadlineLabel,
          visibility: newVisibility,
        }),
      );
      setEditingGoalId(null);
      setNewTitle('');
      setGoalFormOpen(false);
      return;
    }

    onUpdateStore(
      addGoal(store, {
        personaId,
        category: newCategory,
        title: newTitle.trim(),
        currentValue: 0,
        targetValue: Math.max(1, newTarget),
        unit: newUnit.trim() || 'rep.',
        deadlineMode: newDeadlineMode,
        deadlineLabel,
        visibility: newVisibility,
      }),
    );
    setNewTitle('');
    setGoalFormOpen(false);
  };

  const handleSaveSlot = (): void => {
    const sportLabel =
      slotSportId === 'other' && customSportLabel.trim()
        ? customSportLabel.trim()
        : selectedSport.label;
    const dayLabel = slotMode === 'floating_bank' ? 'Banque de la semaine' : slotDay;

    if (editingSlotId) {
      onUpdateStore(
        updateRoutineSlot(store, editingSlotId, {
          planningMode: slotMode,
          dayLabel,
          timeCue: slotCue,
          ...(slotCue === 'fixed_time' ? { fixedTime: slotFixedTime } : {}),
          sportId: slotSportId,
          sportLabel,
          title: `${sportLabel} · ${slotTag}`,
          tag: slotTag,
          plannedMinutes: Math.max(10, slotMinutes),
          plannedKm: selectedSport.usesDistanceKm ? Math.max(0, slotKm) : 0,
          socialContext: slotContext,
          planBDescription: slotPlanB.trim() || '20 min souple à la maison',
        }),
      );
      setEditingSlotId(null);
      setSlotFormOpen(false);
      return;
    }

    onUpdateStore(
      addRoutineSlot(
        store,
        {
          personaId,
          planningMode: slotMode,
          dayLabel,
          timeCue: slotCue,
          ...(slotCue === 'fixed_time' ? { fixedTime: slotFixedTime } : {}),
          sportId: slotSportId,
          sportLabel,
          title: `${sportLabel} · ${slotTag}`,
          tag: slotTag,
          plannedMinutes: Math.max(10, slotMinutes),
          plannedKm: selectedSport.usesDistanceKm ? Math.max(0, slotKm) : 0,
          plannedElevationM: 0,
          socialContext: slotContext,
          planBDescription: slotPlanB.trim() || '20 min souple à la maison',
        },
        alsoAddToWeek4,
      ),
    );
    setSlotFormOpen(false);
  };

  const handleAddBodyEntry = (): void => {
    const w = weightInput.trim() ? Number.parseFloat(weightInput) : undefined;
    const cm = waistInput.trim() ? Number.parseFloat(waistInput) : undefined;
    if ((w === undefined || !Number.isFinite(w)) && (cm === undefined || !Number.isFinite(cm))) {
      return;
    }
    onUpdateStore(
      addBodyMetricEntry(store, personaId, {
        label:
          metricLabelInput.trim() ||
          new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
        ...(w !== undefined && Number.isFinite(w) ? { weightKg: w } : {}),
        ...(cm !== undefined && Number.isFinite(cm) ? { waistCm: cm } : {}),
      }),
    );
    setWeightInput('');
    setWaistInput('');
    setMetricLabelInput('');
  };

  const filteredGuides = KNOWLEDGE_GUIDES.filter((g) => {
    const badgeLower = g.sportBadge.toLowerCase();
    const matchesCategory =
      guideFilter === 'all'
        ? true
        : guideFilter === 'course'
          ? badgeLower.includes('course') || badgeLower.includes('trail')
          : guideFilter === 'endurance_douce'
            ? badgeLower.includes('marche') ||
              badgeLower.includes('vélo') ||
              badgeLower.includes('natation') ||
              badgeLower.includes('collectif')
            : badgeLower.includes(guideFilter);
    const q = guideQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.oneLineGoal.toLowerCase().includes(q) ||
      g.sportBadge.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 2 : Objectifs & Routine">
      <div className="proto-page-head">
        <div className="proto-inline-between">
          <h1 className="proto-page-title">Objectifs</h1>
          {subTab === 'goals' ? (
            <Button
              variant="primary"
              size="sm"
              icon={<PlusIcon size={15} />}
              aria-expanded={goalFormOpen}
              data-myrte-screen="Onglet 2 : Objectifs & Routine"
              data-myrte-type="button"
              data-myrte-label="Ajouter un objectif"
              onClick={handleToggleNewGoalForm}
            >
              Objectif
            </Button>
          ) : null}
          {subTab === 'routine' ? (
            <Button
              variant="primary"
              size="sm"
              icon={<PlusIcon size={15} />}
              aria-expanded={slotFormOpen}
              data-myrte-screen="Onglet 2 : Objectifs & Routine"
              data-myrte-type="button"
              data-myrte-label="Ajouter un créneau Semaine-Type"
              onClick={handleToggleNewSlotForm}
            >
              Créneau
            </Button>
          ) : null}
        </div>
      </div>

      <div className="proto-segment" role="tablist" aria-label="Sous-sections Objectifs et Routine">
        {(
          [
            ['goals', 'Objectifs'],
            ['routine', 'Semaine-Type'],
            ['guides', 'Repères'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            id={`goals-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            aria-controls={`goals-panel-${id}`}
            tabIndex={subTab === id ? 0 : -1}
            className={`proto-segment__btn ${subTab === id ? 'proto-segment__btn--active' : ''}`.trim()}
            data-myrte-screen="Onglet 2 : Objectifs & Routine"
            data-myrte-type="tab"
            data-myrte-label={label}
            onKeyDown={handleGoalsTabKeyDown}
            onClick={() => setSubTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        key={subTab}
        id={`goals-panel-${subTab}`}
        role="tabpanel"
        aria-labelledby={`goals-tab-${subTab}`}
        className="proto-view-pane"
      >
        {subTab === 'goals' ? (
          <section className="proto-section">
            <div
              className={`proto-collapse ${goalFormOpen ? 'proto-collapse--open' : ''}`.trim()}
              aria-hidden={!goalFormOpen}
            >
              <div className="proto-collapse__inner">
                <Card padding="md" variant="subtle">
                  <h3 className="proto-drawer__title">
                    {editingGoalId ? 'Modifier cet objectif' : 'Créer un objectif personnel'}
                  </h3>
                  <div className="proto-grid proto-grid--2 proto-mt-2">
                    <div className="proto-field">
                      <label htmlFor="goal-cat" className="proto-field__label">
                        Type d’objectif
                      </label>
                      <select
                        id="goal-cat"
                        className="proto-input"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as GoalCategory)}
                      >
                        <option value="regularity">Régularité hebdomadaire</option>
                        <option value="sport_cap">Cap sportif</option>
                        <option value="wellbeing">Repère bien-être /10</option>
                      </select>
                    </div>
                    <div className="proto-field">
                      <label htmlFor="goal-title" className="proto-field__label">
                        Intitulé concret
                      </label>
                      <input
                        id="goal-title"
                        type="text"
                        className="proto-input"
                        placeholder="Ex. Faire 25 pompes ou Courir 10 km"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                      />
                    </div>
                    <div className="proto-field">
                      <label htmlFor="goal-target" className="proto-field__label">
                        Cible
                      </label>
                      <input
                        id="goal-target"
                        type="number"
                        className="proto-input"
                        value={newTarget}
                        onChange={(e) => setNewTarget(Number(e.target.value))}
                      />
                    </div>
                    <div className="proto-field">
                      <label htmlFor="goal-unit" className="proto-field__label">
                        Unité
                      </label>
                      <input
                        id="goal-unit"
                        type="text"
                        className="proto-input"
                        value={newUnit}
                        onChange={(e) => setNewUnit(e.target.value)}
                      />
                    </div>
                    <div className="proto-field">
                      <label htmlFor="goal-deadline" className="proto-field__label">
                        Horizon
                      </label>
                      <select
                        id="goal-deadline"
                        className="proto-input"
                        value={newDeadlineMode}
                        onChange={(e) => setNewDeadlineMode(e.target.value as GoalDeadlineMode)}
                      >
                        <option value="free">À mon rythme (sans date limite)</option>
                        <option value="flexible_period">Période souple (D’ici 3 mois)</option>
                        <option value="exact_date">Date précise modifiable</option>
                      </select>
                      {newDeadlineMode === 'exact_date' ? (
                        <input
                          type="date"
                          aria-label="Date précise de l'objectif"
                          className="proto-input proto-mt-1"
                          value={newDeadlineDate}
                          onChange={(e) => setNewDeadlineDate(e.target.value)}
                        />
                      ) : null}
                    </div>
                    <div className="proto-field">
                      <label htmlFor="goal-vis" className="proto-field__label">
                        Visibilité
                      </label>
                      <select
                        id="goal-vis"
                        className="proto-input"
                        value={newVisibility}
                        onChange={(e) => setNewVisibility(e.target.value as VisibilityScope)}
                      >
                        <option value="private">Privé (Moi seul)</option>
                        <option value="close_friends">Amis proches uniquement</option>
                        <option value="friends">Tous mes Amis</option>
                      </select>
                    </div>
                  </div>
                  <div className="proto-actions-row proto-mt-3">
                    <Button variant="primary" size="sm" onClick={handleSaveGoal}>
                      {editingGoalId ? 'Mettre à jour' : 'Enregistrer l’objectif'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setGoalFormOpen(false);
                        setEditingGoalId(null);
                      }}
                    >
                      Annuler
                    </Button>
                  </div>
                </Card>
              </div>
            </div>

            {goals.length === 0 ? (
              <EmptyState
                title="Aucun objectif défini"
                description="Créez un repère de régularité, de cap sportif ou de bien-être à votre rythme."
                actionLabel="Ajouter un objectif"
                onAction={() => {
                  setEditingGoalId(null);
                  setGoalFormOpen(true);
                }}
              />
            ) : (
              <div className="proto-grid proto-grid--2">
                {goals.map((goal) => {
                  const pct = Math.min(
                    100,
                    Math.round((goal.currentValue / goal.targetValue) * 100),
                  );
                  const isRegularity = goal.category === 'regularity';
                  const visOpen = openVisibilityGoalId === goal.id;
                  const visBadge = renderVisibilityPillContent(goal.visibility);
                  const circumference = 138.23;

                  return (
                    <Card
                      key={goal.id}
                      padding="md"
                      className="proto-goal-card"
                      data-myrte-screen="Onglet 2 : Objectifs & Routine"
                      data-myrte-type="card"
                      data-myrte-label={`Objectif ${goal.title}`}
                    >
                      <div className="proto-inline-nowrap">
                        <span className="proto-eyebrow">{CATEGORY_LABELS[goal.category]}</span>
                        <div className="proto-inline-label">
                          <button
                            type="button"
                            className="proto-icon-btn proto-icon-btn--quiet"
                            aria-label={`Modifier ${goal.title}`}
                            title="Modifier cet objectif"
                            onClick={() => {
                              setEditingGoalId(goal.id);
                              setNewCategory(goal.category);
                              setNewTitle(goal.title);
                              setNewTarget(goal.targetValue);
                              setNewUnit(goal.unit);
                              setNewDeadlineMode(goal.deadlineMode);
                              setNewVisibility(goal.visibility);
                              setGoalFormOpen(true);
                            }}
                          >
                            <EditIcon size={15} />
                          </button>
                          <button
                            type="button"
                            className={`proto-icon-btn proto-icon-btn--quiet ${storyGoalId === goal.id ? 'proto-link-action--active' : ''}`.trim()}
                            aria-label={`Générer une image Story pour ${goal.title}`}
                            aria-pressed={storyGoalId === goal.id}
                            title="Créer une image Story Insta 9:16"
                            onClick={() =>
                              setStoryGoalId((prev) => (prev === goal.id ? null : goal.id))
                            }
                          >
                            <ImageIcon size={15} />
                          </button>
                          <button
                            type="button"
                            className="proto-icon-btn proto-icon-btn--quiet proto-icon-btn--danger"
                            aria-label={`Supprimer ${goal.title}`}
                            title="Supprimer cet objectif"
                            onClick={() =>
                              onUpdateStore(
                                deleteGoal(store, goal.id),
                                `Objectif « ${goal.title} » supprimé.`,
                              )
                            }
                          >
                            <TrashIcon size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="proto-goal-main">
                        <div className="proto-goal-ring" aria-hidden="true">
                          <svg
                            width="54"
                            height="54"
                            viewBox="0 0 54 54"
                            className="proto-goal-ring__svg"
                          >
                            <circle
                              cx="27"
                              cy="27"
                              r="22"
                              fill="none"
                              stroke="var(--color-border-subtle)"
                              strokeWidth="4.5"
                            />
                            <circle
                              cx="27"
                              cy="27"
                              r="22"
                              fill="none"
                              stroke={pct >= 100 ? 'var(--color-success)' : 'var(--color-brand)'}
                              strokeWidth="4.5"
                              strokeLinecap="round"
                              strokeDasharray={circumference}
                              strokeDashoffset={circumference * (1 - pct / 100)}
                            />
                          </svg>
                          <span className="proto-goal-ring__val">{pct}%</span>
                        </div>

                        <div className="proto-goal-info">
                          <h3 className="proto-card-title">{goal.title}</h3>
                          <div className="proto-card-text myrte-tabular">
                            <strong>
                              {goal.currentValue} / {goal.targetValue}
                              {goal.unit.trim().startsWith('/') ? '' : ` ${goal.unit}`}
                            </strong>{' '}
                            <span className="proto-metric-line__horizon">
                              · {goal.deadlineLabel}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="proto-goal-card__bottom">
                        <div className="proto-inline-between">
                          {isRegularity ? (
                            <span
                              className="proto-auto-hint"
                              title="Calculé automatiquement selon vos séances"
                            >
                              <RefreshCwIcon size={13} />
                              <span>Auto</span>
                            </span>
                          ) : (
                            <div
                              className="proto-stepper-compact"
                              role="group"
                              aria-label={`Ajuster ${goal.title}`}
                            >
                              <button
                                type="button"
                                className="proto-stepper-compact__btn"
                                aria-label={`Diminuer ${goal.title}`}
                                onClick={() =>
                                  onUpdateStore(
                                    updateGoalProgress(store, goal.id, goal.currentValue - 1),
                                  )
                                }
                              >
                                −
                              </button>
                              <button
                                type="button"
                                className="proto-stepper-compact__btn"
                                aria-label={`Augmenter ${goal.title}`}
                                onClick={() =>
                                  onUpdateStore(
                                    updateGoalProgress(store, goal.id, goal.currentValue + 1),
                                  )
                                }
                              >
                                +
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            className={`proto-visibility-trigger proto-visibility-trigger--icon ${visOpen ? 'proto-visibility-trigger--open' : ''}`.trim()}
                            aria-expanded={visOpen}
                            aria-label={`Confidentialité de ${goal.title} : ${visBadge.label}`}
                            title={`Visible par : ${visBadge.label}`}
                            onClick={() =>
                              setOpenVisibilityGoalId((prev) => (prev === goal.id ? null : goal.id))
                            }
                          >
                            {visBadge.icon}
                            <ChevronDownIcon size={11} />
                          </button>
                        </div>

                        <div
                          className={`proto-collapse ${visOpen ? 'proto-collapse--open' : ''}`.trim()}
                          aria-hidden={!visOpen}
                        >
                          <div className="proto-collapse__inner">
                            <div className="proto-chip-row proto-mt-3">
                              {VISIBILITY_OPTIONS.map((opt) => {
                                const optBadge = renderVisibilityPillContent(opt.id);
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    className={`proto-chip proto-chip--compact ${goal.visibility === opt.id ? 'proto-chip--active' : ''}`.trim()}
                                    onClick={() => {
                                      onUpdateStore(updateGoalVisibility(store, goal.id, opt.id));
                                      setOpenVisibilityGoalId(null);
                                    }}
                                  >
                                    {optBadge.icon}
                                    <span>{opt.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}

            {(() => {
              const selectedStoryGoal = goals.find((g) => g.id === storyGoalId) ?? null;
              if (!selectedStoryGoal) return null;
              const summary = buildGoalStorySummary(selectedStoryGoal);
              return (
                <div ref={storySectionRef} className="proto-mt-2">
                  <StoryCardGenerator
                    {...summary}
                    onClose={() => setStoryGoalId(null)}
                    onShareToCircle={() =>
                      onUpdateStore(
                        publishStoryCardToFeed(store, personaId, {
                          title: summary.title,
                          summary: `${summary.metricsLine} · ${summary.subtitle}`,
                          badge: summary.badgeText,
                        }),
                      )
                    }
                  />
                </div>
              );
            })()}

            <div
              className="proto-stack"
              data-myrte-screen="Onglet 2 : Objectifs & Routine"
              data-myrte-type="card"
              data-myrte-label="Suivi privé poids et mensurations"
            >
              <div className="proto-quiet-row">
                <div className="proto-inline-label">
                  <LockIcon size={14} />
                  <span className="proto-history-meta">
                    Suivi corporel privé facultatif (poids kg / tour de taille cm, sans calcul IMC)
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-expanded={metricsExpanded}
                  onClick={() => setMetricsExpanded((prev) => !prev)}
                >
                  {metricsExpanded ? 'Masquer' : 'Afficher'}
                </Button>
              </div>

              <div
                className={`proto-collapse ${metricsExpanded ? 'proto-collapse--open' : ''}`.trim()}
                aria-hidden={!metricsExpanded}
              >
                <div className="proto-collapse__inner">
                  <Card padding="md" variant="subtle" className="proto-stack-sm proto-mt-2">
                    <label className="proto-check-row">
                      <input
                        type="checkbox"
                        checked={bodyConsent}
                        onChange={(e) => {
                          const nextEnabled = e.target.checked;
                          const hasMetrics =
                            bodyTrack.weightKg.length > 0 || bodyTrack.waistCm.length > 0;
                          if (!nextEnabled && hasMetrics) {
                            setConfirmRevokeBody(true);
                            return;
                          }
                          setConfirmRevokeBody(false);
                          onUpdateStore(setBodyMetricsConsent(store, personaId, nextEnabled));
                        }}
                      />
                      <span>
                        Consentement explicite révocable : j’active ce suivi privé (jamais partagé,
                        hors étude).
                      </span>
                    </label>

                    {confirmRevokeBody ? (
                      <div className="proto-callout proto-callout--warning" role="alert">
                        <p className="proto-card-text">
                          Révoquer ce consentement effacera définitivement vos mesures de poids et
                          tour de taille enregistrées.
                        </p>
                        <div className="proto-actions-row proto-mt-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmRevokeBody(false)}
                          >
                            Conserver
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                              setConfirmRevokeBody(false);
                              onUpdateStore(setBodyMetricsConsent(store, personaId, false));
                            }}
                          >
                            Révoquer et effacer
                          </Button>
                        </div>
                      </div>
                    ) : null}

                    {bodyConsent ? (
                      <>
                        <div className="proto-grid proto-grid--2">
                          <div>
                            <div className="proto-field__label">Poids (kg)</div>
                            {bodyTrack.weightKg.length === 0 ? (
                              <p className="proto-history-meta">Aucune mesure enregistrée.</p>
                            ) : (
                              <div className="proto-chip-row proto-mt-1">
                                {bodyTrack.weightKg.map((pt, idx) => (
                                  <span key={`${pt.label}-${idx}`} className="proto-metric-chip">
                                    <span>
                                      {pt.label}: {pt.value} kg
                                    </span>
                                    <button
                                      type="button"
                                      className="proto-metric-chip__del"
                                      aria-label={`Supprimer poids ${pt.label}`}
                                      onClick={() =>
                                        onUpdateStore(
                                          deleteBodyMetricEntry(store, personaId, 'weight', idx),
                                          'Mesure de poids supprimée.',
                                        )
                                      }
                                    >
                                      ×
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="proto-field__label">Tour de taille (cm)</div>
                            {bodyTrack.waistCm.length === 0 ? (
                              <p className="proto-history-meta">Aucune mesure enregistrée.</p>
                            ) : (
                              <div className="proto-chip-row proto-mt-1">
                                {bodyTrack.waistCm.map((pt, idx) => (
                                  <span key={`${pt.label}-${idx}`} className="proto-metric-chip">
                                    <span>
                                      {pt.label}: {pt.value} cm
                                    </span>
                                    <button
                                      type="button"
                                      className="proto-metric-chip__del"
                                      aria-label={`Supprimer tour de taille ${pt.label}`}
                                      onClick={() =>
                                        onUpdateStore(
                                          deleteBodyMetricEntry(store, personaId, 'waist', idx),
                                          'Mesure de tour de taille supprimée.',
                                        )
                                      }
                                    >
                                      ×
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="proto-grid proto-grid--3">
                          <input
                            type="text"
                            className="proto-input"
                            aria-label="Date ou repère de mesure"
                            placeholder="Repère (ex. 04/12)"
                            value={metricLabelInput}
                            onChange={(e) => setMetricLabelInput(e.target.value)}
                          />
                          <input
                            type="number"
                            step="0.1"
                            className="proto-input"
                            aria-label="Poids en kg"
                            placeholder="Poids (kg)"
                            value={weightInput}
                            onChange={(e) => setWeightInput(e.target.value)}
                          />
                          <input
                            type="number"
                            step="0.5"
                            className="proto-input"
                            aria-label="Tour de taille en cm"
                            placeholder="Taille (cm)"
                            value={waistInput}
                            onChange={(e) => setWaistInput(e.target.value)}
                          />
                        </div>

                        <div className="proto-actions-row">
                          <Button variant="secondary" size="sm" onClick={handleAddBodyEntry}>
                            Ajouter une mesure
                          </Button>
                          {bodyTrack.weightKg.length > 0 || bodyTrack.waistCm.length > 0 ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                onUpdateStore(
                                  deleteBodyMetricEntry(store, personaId, 'all'),
                                  'Mesures privées effacées.',
                                )
                              }
                            >
                              Effacer toutes les mesures
                            </Button>
                          ) : null}
                        </div>
                      </>
                    ) : (
                      <p className="proto-history-meta">
                        Décochez à tout moment pour révoquer ce suivi et effacer les mesures.
                      </p>
                    )}
                  </Card>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {subTab === 'routine' ? (
          <section className="proto-section">
            <div
              className={`proto-collapse ${slotFormOpen ? 'proto-collapse--open' : ''}`.trim()}
              aria-hidden={!slotFormOpen}
            >
              <div className="proto-collapse__inner">
                <Card padding="md" variant="subtle">
                  <h3 className="proto-drawer__title">
                    {editingSlotId ? 'Modifier le créneau' : 'Nouveau créneau & Plan de secours'}
                  </h3>
                  <div className="proto-grid proto-grid--3 proto-mt-2">
                    <div className="proto-field">
                      <label htmlFor="slot-sport" className="proto-field__label">
                        Sport
                      </label>
                      <select
                        id="slot-sport"
                        className="proto-input"
                        value={slotSportId}
                        onChange={(e) => {
                          const nextId = e.target.value as SportId;
                          setSlotSportId(nextId);
                          const found = SPORTS_CATALOG.find((s) => s.id === nextId);
                          if (found) {
                            setSlotMinutes(found.defaultMinutes);
                            setSlotKm(found.defaultKm);
                            setSlotTag(found.tags[0] ?? 'Séance');
                          }
                        }}
                      >
                        {orderedSports.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {sp.label}
                            {profile.favoriteSports.includes(sp.id) ? ' · Favori' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    {slotSportId === 'other' ? (
                      <div className="proto-field">
                        <label htmlFor="slot-custom-sp" className="proto-field__label">
                          Sport personnalisé
                        </label>
                        <input
                          id="slot-custom-sp"
                          type="text"
                          className="proto-input"
                          value={customSportLabel}
                          onChange={(e) => setCustomSportLabel(e.target.value)}
                        />
                      </div>
                    ) : null}

                    <div className="proto-field">
                      <label htmlFor="slot-mode" className="proto-field__label">
                        Planification
                      </label>
                      <select
                        id="slot-mode"
                        className="proto-input"
                        value={slotMode}
                        onChange={(e) =>
                          setSlotMode(e.target.value as 'fixed_day' | 'floating_bank')
                        }
                      >
                        <option value="fixed_day">Jour habituel fixe</option>
                        <option value="floating_bank">Jour flottant (Banque de la semaine)</option>
                      </select>
                    </div>

                    {slotMode === 'fixed_day' ? (
                      <div className="proto-field">
                        <label htmlFor="slot-day" className="proto-field__label">
                          Jour
                        </label>
                        <select
                          id="slot-day"
                          className="proto-input"
                          value={slotDay}
                          onChange={(e) => setSlotDay(e.target.value)}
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
                      </div>
                    ) : null}

                    <div className="proto-field">
                      <label htmlFor="slot-cue" className="proto-field__label">
                        Repère horaire
                      </label>
                      <select
                        id="slot-cue"
                        className="proto-input"
                        value={slotCue}
                        onChange={(e) => setSlotCue(e.target.value as TimeCueId)}
                      >
                        {TIME_CUE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {slotCue === 'fixed_time' ? (
                      <div className="proto-field">
                        <label htmlFor="slot-time" className="proto-field__label">
                          Heure précise
                        </label>
                        <input
                          id="slot-time"
                          type="text"
                          className="proto-input"
                          value={slotFixedTime}
                          onChange={(e) => setSlotFixedTime(e.target.value)}
                        />
                      </div>
                    ) : null}

                    <div className="proto-field">
                      <label htmlFor="slot-ctx" className="proto-field__label">
                        Contexte
                      </label>
                      <select
                        id="slot-ctx"
                        className="proto-input"
                        value={slotContext}
                        onChange={(e) => setSlotContext(e.target.value as SocialContextMode)}
                      >
                        <option value="solo">En solo</option>
                        <option value="duo">À deux (Binôme)</option>
                        <option value="group">En groupe / Blablarun</option>
                      </select>
                    </div>

                    <div className="proto-field">
                      <label htmlFor="slot-min" className="proto-field__label">
                        Durée (min)
                      </label>
                      <input
                        id="slot-min"
                        type="number"
                        className="proto-input"
                        value={slotMinutes}
                        onChange={(e) => setSlotMinutes(Number(e.target.value))}
                      />
                    </div>

                    {selectedSport.usesDistanceKm ? (
                      <div className="proto-field">
                        <label htmlFor="slot-km" className="proto-field__label">
                          Distance (km)
                        </label>
                        <input
                          id="slot-km"
                          type="number"
                          step={0.5}
                          className="proto-input"
                          value={slotKm}
                          onChange={(e) => setSlotKm(Number(e.target.value))}
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="proto-field proto-mt-2">
                    <span className="proto-field__label">Étiquettes de séance</span>
                    <div className="proto-chip-row">
                      {combinedTags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className={`proto-chip ${slotTag === tag ? 'proto-chip--active' : ''}`.trim()}
                          onClick={() => setSlotTag(tag)}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                    <div className="proto-actions-row proto-mt-2">
                      <input
                        type="text"
                        className="proto-input"
                        aria-label="Créer une étiquette personnalisée"
                        placeholder="Créer une étiquette personnalisée…"
                        value={newCustomTag}
                        onChange={(e) => setNewCustomTag(e.target.value)}
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          if (!newCustomTag.trim()) return;
                          onUpdateStore(addCustomTag(store, newCustomTag));
                          setSlotTag(newCustomTag.trim());
                          setNewCustomTag('');
                        }}
                      >
                        Ajouter tag
                      </Button>
                    </div>
                  </div>

                  <div className="proto-field proto-mt-2">
                    <label htmlFor="slot-planb" className="proto-field__label">
                      Plan de secours prévu (Plan B)
                    </label>
                    <input
                      id="slot-planb"
                      type="text"
                      className="proto-input"
                      value={slotPlanB}
                      onChange={(e) => setSlotPlanB(e.target.value)}
                    />
                  </div>

                  {!editingSlotId ? (
                    <label className="proto-checkbox-row proto-mt-2">
                      <input
                        type="checkbox"
                        checked={alsoAddToWeek4}
                        onChange={(e) => setAlsoAddToWeek4(e.target.checked)}
                      />
                      <span>Ajouter aussi ce créneau dès cette semaine S4</span>
                    </label>
                  ) : null}

                  <div className="proto-actions-row proto-mt-3">
                    <Button variant="primary" size="sm" onClick={handleSaveSlot}>
                      {editingSlotId ? 'Mettre à jour le créneau' : 'Ajouter à ma Semaine-Type'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSlotFormOpen(false);
                        setEditingSlotId(null);
                      }}
                    >
                      Annuler
                    </Button>
                  </div>
                </Card>
              </div>
            </div>

            {slots.length === 0 ? (
              <EmptyState
                title="Aucun créneau dans votre Semaine-Type"
                description="Ajoutez votre premier rendez-vous ou une séance flottante."
                actionLabel="Ajouter un créneau"
                onAction={() => {
                  setEditingSlotId(null);
                  setSlotFormOpen(true);
                }}
              />
            ) : (
              <div className="proto-grid proto-grid--2">
                {slots.map((slot) => (
                  <Card key={slot.id} padding="md">
                    <div className="proto-inline-nowrap">
                      <span className="proto-inline-label">
                        <span className="proto-day-badge">{getShortDayCode(slot.dayLabel)}</span>
                        <span className="proto-eyebrow">
                          {slot.timeCue === 'fixed_time'
                            ? slot.fixedTime
                            : (TIME_CUE_OPTIONS.find((t) => t.id === slot.timeCue)?.label ?? '')}
                        </span>
                      </span>
                      <div className="proto-inline-label">
                        <button
                          type="button"
                          className="proto-icon-btn proto-icon-btn--quiet"
                          aria-label={`Modifier le créneau ${slot.title}`}
                          title="Modifier ce créneau"
                          onClick={() => {
                            setEditingSlotId(slot.id);
                            setSlotMode(slot.planningMode);
                            setSlotDay(slot.planningMode === 'fixed_day' ? slot.dayLabel : 'Jeudi');
                            setSlotCue(slot.timeCue);
                            if (slot.fixedTime) setSlotFixedTime(slot.fixedTime);
                            setSlotSportId(slot.sportId);
                            setSlotTag(slot.tag);
                            setSlotMinutes(slot.plannedMinutes);
                            setSlotKm(slot.plannedKm);
                            setSlotContext(slot.socialContext);
                            setSlotPlanB(slot.planBDescription);
                            setSlotFormOpen(true);
                          }}
                        >
                          <EditIcon size={15} />
                        </button>
                        <button
                          type="button"
                          className="proto-icon-btn proto-icon-btn--quiet proto-icon-btn--danger"
                          aria-label={`Supprimer le créneau ${slot.title}`}
                          title="Supprimer ce créneau"
                          onClick={() =>
                            onUpdateStore(
                              deleteRoutineSlot(store, slot.id),
                              `Créneau « ${slot.title} » retiré.`,
                            )
                          }
                        >
                          <TrashIcon size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="proto-slot-head proto-mt-2">
                      <span
                        className="proto-sport-badge proto-sport-badge--sm"
                        title={slot.sportLabel}
                      >
                        <SportIcon sportId={slot.sportId} size={15} />
                      </span>
                      <h3 className="proto-card-title">{slot.title}</h3>
                    </div>

                    <div className="proto-meta-icons">
                      <span className="proto-meta-icon">
                        <ClockIcon size={13} />
                        <span>{slot.plannedMinutes} min</span>
                      </span>
                      {slot.plannedKm > 0 ? (
                        <span className="proto-meta-icon">
                          <MapPinIcon size={13} />
                          <span>{String(slot.plannedKm).replace('.', ',')} km</span>
                        </span>
                      ) : null}
                      <span className="proto-meta-icon">
                        {slot.socialContext === 'solo' ? (
                          <UserIcon size={13} />
                        ) : (
                          <UsersIcon size={13} />
                        )}
                        <span>
                          {slot.socialContext === 'group'
                            ? 'Groupe'
                            : slot.socialContext === 'duo'
                              ? 'Duo'
                              : 'Solo'}
                        </span>
                      </span>
                    </div>

                    <div className="proto-planb-line proto-mt-2">
                      <ZapIcon size={13} />
                      <span>{slot.planBDescription}</span>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        ) : null}

        {subTab === 'guides' ? (
          <section className="proto-section">
            <div className="proto-chip-row">
              {(
                [
                  ['all', `Toutes (${KNOWLEDGE_GUIDES.length})`],
                  ['course', 'Course / Trail'],
                  ['endurance_douce', 'Marche / Vélo / Natation'],
                  ['renforcement', 'Renforcement'],
                  ['tous sports', 'Tous sports'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`proto-chip ${guideFilter === id ? 'proto-chip--active' : ''}`.trim()}
                  onClick={() => setGuideFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <input
              type="search"
              className="proto-input"
              aria-label="Rechercher une fiche Le saviez-vous"
              placeholder="Rechercher (ex. natation, vélo, EF, gainage)…"
              value={guideQuery}
              onChange={(e) => setGuideQuery(e.target.value)}
            />

            <div className="proto-stack">
              {filteredGuides.length === 0 ? (
                <EmptyState
                  title="Aucune fiche correspondante"
                  description="Essayez un autre mot-clé ou réaffichez toutes les fiches pratiques."
                  actionLabel="Voir toutes les fiches"
                  onAction={() => {
                    setGuideFilter('all');
                    setGuideQuery('');
                  }}
                />
              ) : (
                filteredGuides.map((g) => (
                  <DisclosurePanel
                    key={g.id}
                    title={g.title}
                    icon={<LightbulbIcon size={16} />}
                    badge={<StatusBadge tone="info">{g.sportBadge}</StatusBadge>}
                    data-myrte-screen="Onglet 2 : Objectifs & Routine"
                    data-myrte-type="disclosure"
                    data-myrte-label={`Fiche ${g.title}`}
                  >
                    <p>
                      <strong>Objectif :</strong> {g.oneLineGoal}
                    </p>
                    <p>
                      <strong>Repère concret :</strong> {g.concreteCue}
                    </p>
                    <p>
                      <strong>Intérêt terrain :</strong> {g.whyItHelps} <em>{g.fieldTip}</em>
                    </p>
                  </DisclosurePanel>
                ))
              )}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

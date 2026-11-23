import { useState, type JSX } from 'react';
import {
  BookOpenIcon,
  Button,
  Card,
  DisclosurePanel,
  DumbbellIcon,
  EyeIcon,
  LightbulbIcon,
  LockIcon,
  PlusIcon,
  StatusBadge,
  TargetIcon,
  TrashIcon,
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
  addCustomTag,
  addGoal,
  addRoutineSlot,
  deleteGoal,
  deleteRoutineSlot,
  togglePrivateBodyMetrics,
  updateGoalProgress,
  updateGoalVisibility,
  type PrototypeStoreState,
} from '../state/prototype-store';

export interface GoalsRoutineTabProps {
  personaId: ActivePersonaId;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
}

const CATEGORY_LABELS: Record<GoalCategory, string> = {
  regularity: 'Catégorie A · Régularité',
  sport_cap: 'Catégorie B · Cap sportif',
  wellbeing: 'Catégorie C · Bien-être /10',
};

export function GoalsRoutineTab({
  personaId,
  store,
  onUpdateStore,
}: GoalsRoutineTabProps): JSX.Element {
  const [goalFormOpen, setGoalFormOpen] = useState(false);
  const [newCategory, setNewCategory] = useState<GoalCategory>('sport_cap');
  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState(10);
  const [newUnit, setNewUnit] = useState('km');
  const [newDeadlineMode, setNewDeadlineMode] = useState<GoalDeadlineMode>('flexible_period');
  const [newVisibility, setNewVisibility] = useState<VisibilityScope>('friends');

  const [slotFormOpen, setSlotFormOpen] = useState(false);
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

  const goals = store.goals.filter((g) => g.personaId === personaId);
  const slots = store.routineSlots.filter((s) => s.personaId === personaId);
  const bodyTrack = store.bodyMetrics[personaId];
  const selectedSport = SPORTS_CATALOG.find((sp) => sp.id === slotSportId) ?? SPORTS_CATALOG[0]!;
  const combinedTags = [...selectedSport.tags, ...store.customTags];

  const handleAddGoal = (): void => {
    if (!newTitle.trim()) return;
    onUpdateStore(
      addGoal(store, {
        personaId,
        category: newCategory,
        title: newTitle.trim(),
        currentValue: 0,
        targetValue: Math.max(1, newTarget),
        unit: newUnit.trim() || 'rep.',
        deadlineMode: newDeadlineMode,
        deadlineLabel:
          newDeadlineMode === 'free'
            ? 'À mon rythme'
            : newDeadlineMode === 'flexible_period'
              ? 'D’ici 3 mois'
              : 'Date fixée',
        visibility: newVisibility,
      }),
    );
    setNewTitle('');
    setGoalFormOpen(false);
  };

  const handleAddSlot = (): void => {
    const sportLabel =
      slotSportId === 'other' && customSportLabel.trim()
        ? customSportLabel.trim()
        : selectedSport.label;

    onUpdateStore(
      addRoutineSlot(
        store,
        {
          personaId,
          planningMode: slotMode,
          dayLabel: slotMode === 'floating_bank' ? 'Banque de la semaine' : slotDay,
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

  const filteredGuides =
    guideFilter === 'all'
      ? KNOWLEDGE_GUIDES
      : KNOWLEDGE_GUIDES.filter((g) => g.sportBadge.toLowerCase().includes(guideFilter));

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 3 : Objectifs & Routine">
      <div className="proto-page-head">
        <h1 className="proto-page-title">Objectifs &amp; Semaine-Type</h1>
        <p className="proto-page-subtitle">
          Catégories A/B/C modifiables à tout moment, 7 sports avec Plan de secours, et fiches
          repères pédagogiques (Niveau 3).
        </p>
      </div>

      {/* SECTION 1 — OBJECTIFS CRUD */}
      <section className="proto-section">
        <div className="proto-inline-between">
          <h2 className="proto-section__title">Mes Objectifs actifs ({goals.length})</h2>
          <Button
            variant="primary"
            size="sm"
            icon={<PlusIcon size={15} />}
            data-myrte-screen="Onglet 3 : Objectifs & Routine"
            data-myrte-type="button"
            data-myrte-label="Ajouter un objectif"
            onClick={() => setGoalFormOpen((p) => !p)}
          >
            Nouvel objectif
          </Button>
        </div>

        {goalFormOpen ? (
          <Card padding="md" variant="subtle">
            <h3 className="proto-drawer__title">Créer un objectif (A, B ou C)</h3>
            <div className="proto-grid proto-grid--2 proto-mt-2">
              <div className="proto-field">
                <label htmlFor="goal-cat" className="proto-field__label">
                  Catégorie
                </label>
                <select
                  id="goal-cat"
                  className="proto-input"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as GoalCategory)}
                >
                  <option value="regularity">Catégorie A · Régularité</option>
                  <option value="sport_cap">Catégorie B · Cap sportif</option>
                  <option value="wellbeing">Catégorie C · Repère bien-être /10</option>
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
                  placeholder="Ex. : Faire 25 pompes ou Courir 10 km"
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
                  Mode d’échéance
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
              <Button variant="primary" size="sm" onClick={handleAddGoal}>
                Enregistrer l’objectif
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setGoalFormOpen(false)}>
                Annuler
              </Button>
            </div>
          </Card>
        ) : null}

        <div className="proto-grid proto-grid--2">
          {goals.map((goal) => {
            const pct = Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100));
            return (
              <Card
                key={goal.id}
                padding="md"
                data-myrte-screen="Onglet 3 : Objectifs & Routine"
                data-myrte-type="card"
                data-myrte-label={`Objectif ${goal.title}`}
              >
                <div className="proto-inline-between">
                  <StatusBadge tone="brand" icon={<TargetIcon size={13} />}>
                    {CATEGORY_LABELS[goal.category]}
                  </StatusBadge>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<TrashIcon size={14} />}
                    aria-label={`Supprimer ${goal.title}`}
                    onClick={() => onUpdateStore(deleteGoal(store, goal.id))}
                  >
                    Retirer
                  </Button>
                </div>

                <h3 className="proto-card-title proto-mt-2">{goal.title}</h3>
                <div className="proto-inline-between proto-card-text myrte-tabular">
                  <span>
                    Progression :{' '}
                    <strong>
                      {goal.currentValue} / {goal.targetValue} {goal.unit}
                    </strong>
                  </span>
                  <span>{pct} %</span>
                </div>
                <div className="proto-progress-track proto-mt-2" aria-hidden="true">
                  <div className="proto-progress-fill" style={{ width: `${pct}%` }} />
                </div>

                <div className="proto-inline-between proto-mt-3">
                  <div className="proto-actions-row">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        onUpdateStore(updateGoalProgress(store, goal.id, goal.currentValue - 1))
                      }
                    >
                      -1
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        onUpdateStore(updateGoalProgress(store, goal.id, goal.currentValue + 1))
                      }
                    >
                      +1
                    </Button>
                  </div>
                  <select
                    aria-label={`Visibilité pour ${goal.title}`}
                    className="proto-select"
                    value={goal.visibility}
                    onChange={(e) =>
                      onUpdateStore(
                        updateGoalVisibility(store, goal.id, e.target.value as VisibilityScope),
                      )
                    }
                  >
                    <option value="private">Privé (Moi seul)</option>
                    <option value="close_friends">Amis proches ★</option>
                    <option value="friends">Tous mes Amis</option>
                  </select>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Suivi poids & mensurations strictement privé par défaut */}
        {bodyTrack.weightKg.length > 0 ? (
          <Card
            padding="md"
            variant="subtle"
            data-myrte-screen="Onglet 3 : Objectifs & Routine"
            data-myrte-type="card"
            data-myrte-label="Suivi privé poids et mensurations"
          >
            <div className="proto-inline-between">
              <div className="proto-inline-label">
                <LockIcon size={16} />
                <strong>Suivi personnel privé (Poids &amp; Mensurations — hors IMC médical)</strong>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<EyeIcon size={15} />}
                onClick={() => onUpdateStore(togglePrivateBodyMetrics(store, personaId))}
              >
                {bodyTrack.showPrivateMetrics ? 'Masquer mes chiffres' : 'Afficher mes chiffres'}
              </Button>
            </div>
            {bodyTrack.showPrivateMetrics ? (
              <div className="proto-grid proto-grid--2 proto-mt-3">
                <div>
                  <div className="proto-field__label">Poids (kg) · J0 → J14 → J28</div>
                  <div className="proto-card-text myrte-tabular">
                    {bodyTrack.weightKg.map((pt) => `${pt.label}: ${pt.value} kg`).join(' · ')}
                  </div>
                </div>
                <div>
                  <div className="proto-field__label">Tour de taille (cm) · J0 → J14 → J28</div>
                  <div className="proto-card-text myrte-tabular">
                    {bodyTrack.waistCm.map((pt) => `${pt.label}: ${pt.value} cm`).join(' · ')}
                  </div>
                </div>
              </div>
            ) : (
              <p className="proto-card-text proto-mt-2">
                Masqué par défaut (Confidentialité granulaire §8.4). Cliquez sur Afficher pour
                consulter vos courbes privées.
              </p>
            )}
          </Card>
        ) : null}
      </section>

      {/* SECTION 2 — SEMAINE-TYPE SUR LES 7 SPORTS CRUD */}
      <section className="proto-section">
        <div className="proto-inline-between">
          <h2 className="proto-section__title">Ma Semaine-Type ({slots.length} créneaux)</h2>
          <Button
            variant="primary"
            size="sm"
            icon={<PlusIcon size={15} />}
            data-myrte-screen="Onglet 3 : Objectifs & Routine"
            data-myrte-type="button"
            data-myrte-label="Ajouter un créneau Semaine-Type"
            onClick={() => setSlotFormOpen((p) => !p)}
          >
            Ajouter un créneau
          </Button>
        </div>

        {slotFormOpen ? (
          <Card padding="md" variant="subtle">
            <h3 className="proto-drawer__title">Nouveau créneau sur 7 sports &amp; Plan B</h3>
            <div className="proto-grid proto-grid--3 proto-mt-2">
              <div className="proto-field">
                <label htmlFor="slot-sport" className="proto-field__label">
                  Sport (7 choix)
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
                  {SPORTS_CATALOG.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.label}
                    </option>
                  ))}
                </select>
              </div>

              {slotSportId === 'other' ? (
                <div className="proto-field">
                  <label htmlFor="slot-custom-sp" className="proto-field__label">
                    Nom du sport personnalisé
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
                  onChange={(e) => setSlotMode(e.target.value as 'fixed_day' | 'floating_bank')}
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
                    {['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map(
                      (d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ),
                    )}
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
                  Avec qui ?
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
              <span className="proto-field__label">Étiquettes &amp; Custom Tags</span>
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
                  placeholder="Créer une étiquette personnalisée..."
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
                Plan de secours pré-configuré (Plan B)
              </label>
              <input
                id="slot-planb"
                type="text"
                className="proto-input"
                value={slotPlanB}
                onChange={(e) => setSlotPlanB(e.target.value)}
              />
            </div>

            <label className="proto-checkbox-row proto-mt-2">
              <input
                type="checkbox"
                checked={alsoAddToWeek4}
                onChange={(e) => setAlsoAddToWeek4(e.target.checked)}
              />
              <span>
                Planifier aussi cette nouvelle séance dès cette semaine S4 (visible dans
                Aujourd’hui)
              </span>
            </label>

            <div className="proto-actions-row proto-mt-3">
              <Button variant="primary" size="sm" onClick={handleAddSlot}>
                Ajouter à ma Semaine-Type
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSlotFormOpen(false)}>
                Annuler
              </Button>
            </div>
          </Card>
        ) : null}

        <div className="proto-grid proto-grid--2">
          {slots.map((slot) => (
            <Card key={slot.id} padding="md">
              <div className="proto-inline-between">
                <StatusBadge tone="info" icon={<DumbbellIcon size={13} />}>
                  {slot.dayLabel} ·{' '}
                  {slot.timeCue === 'fixed_time'
                    ? slot.fixedTime
                    : (TIME_CUE_OPTIONS.find((t) => t.id === slot.timeCue)?.label ?? '')}
                </StatusBadge>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<TrashIcon size={14} />}
                  aria-label={`Supprimer le créneau ${slot.title}`}
                  onClick={() => onUpdateStore(deleteRoutineSlot(store, slot.id))}
                >
                  Retirer
                </Button>
              </div>
              <h3 className="proto-card-title proto-mt-2">{slot.title}</h3>
              <p className="proto-card-text">
                {slot.plannedMinutes} min
                {slot.plannedKm > 0 ? ` · ${slot.plannedKm} km` : ''} ·{' '}
                {slot.socialContext === 'group'
                  ? 'En groupe'
                  : slot.socialContext === 'duo'
                    ? 'À deux'
                    : 'En solo'}
              </p>
              <p className="proto-history-meta">Plan B : {slot.planBDescription}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* SECTION 3 — FICHES REPÈRES PÉDAGOGIQUES (NIVEAU 3) */}
      <section className="proto-section">
        <div className="proto-inline-between">
          <div className="proto-inline-label">
            <BookOpenIcon size={18} />
            <h2 className="proto-section__title">
              Fiches repères « Comprendre / Le saviez-vous ? »
            </h2>
          </div>
          <div className="proto-chip-row">
            {(
              [
                ['all', 'Toutes'],
                ['course', 'Course / Trail'],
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
        </div>

        <div className="proto-stack">
          {filteredGuides.map((g) => (
            <DisclosurePanel
              key={g.id}
              title={g.title}
              icon={<LightbulbIcon size={16} />}
              badge={<StatusBadge tone="info">{g.sportBadge}</StatusBadge>}
              data-myrte-screen="Onglet 3 : Objectifs & Routine"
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
          ))}
        </div>
      </section>
    </div>
  );
}

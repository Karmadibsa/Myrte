import type { JSX, ReactNode } from 'react';
import {
  BarChartIcon,
  BookOpenIcon,
  Button,
  CalendarCheckIcon,
  CalendarClockIcon,
  Card,
  CheckCircleIcon,
  ClockIcon,
  CrosshairIcon,
  DisclosurePanel,
  DumbbellIcon,
  FlameIcon,
  FootprintsIcon,
  LightbulbIcon,
  MapPinIcon,
  MyrteLogoMark,
  RefreshCwIcon,
  ShieldCheckIcon,
  StarIcon,
  StatTile,
  StatusBadge,
  TargetIcon,
  UserIcon,
  UsersIcon,
  ZapIcon,
} from '@myrte/ui';
import type { FeedbackWidgetMode } from '../feedback/feedback-types';
import {
  APP_TABS,
  getAppTabInfo,
  getPersonaInfo,
  type AppTabId,
  type PersonaId,
  type ViewportMode,
} from '../state/prototype-state';

export interface AppShellProps {
  viewportMode: ViewportMode;
  persona: PersonaId;
  activeTab: AppTabId;
  feedbackCount: number;
  onChangeTab: (tab: AppTabId) => void;
  onSwitchPersona: (persona: PersonaId) => void;
  onOpenFeedback: (mode: FeedbackWidgetMode) => void;
}

function getTabIcon(tabId: AppTabId): ReactNode {
  switch (tabId) {
    case 'today':
      return <CalendarCheckIcon size={18} />;
    case 'circle':
      return <UsersIcon size={18} />;
    case 'goals':
      return <TargetIcon size={18} />;
    case 'summary':
      return <BarChartIcon size={18} />;
    case 'profile':
      return <UserIcon size={18} />;
  }
}

function renderPersonaBanner(persona: PersonaId): JSX.Element {
  const info = getPersonaInfo(persona);
  return (
    <Card padding="sm" variant="subtle" className="proto-persona-banner">
      <div className="proto-persona-banner__row">
        <div>
          <div className="proto-persona-banner__name">{info.shortLabel}</div>
          <div className="proto-persona-banner__meta">{info.rhythmSummary}</div>
        </div>
        <StatusBadge tone="brand" icon={<MapPinIcon size={12} />}>
          {info.locationLabel}
        </StatusBadge>
      </div>
    </Card>
  );
}

function renderTabPreviewContent(
  tabId: AppTabId,
  persona: PersonaId,
  feedbackCount: number,
  onChangeTab: (tab: AppTabId) => void,
  onSwitchPersona: (persona: PersonaId) => void,
  onOpenFeedback: (mode: FeedbackWidgetMode) => void,
): JSX.Element {
  if (persona === 'new_user') {
    return (
      <div className="proto-stack">
        <div className="proto-page-head">
          <StatusBadge tone="brand" icon={<ShieldCheckIcon size={14} />}>
            Étape 1 · Parcours J0 (Dissociation Compte / Étude)
          </StatusBadge>
          <h1 className="proto-page-title">Bienvenue sur Myrte</h1>
          <p className="proto-page-subtitle">
            Ce socle prépare le parcours J0 complet (Issue #28) : création de compte (art. 6.1.b)
            séparée des deux cases non pré-cochées du volet recherche (study_opt_in).
          </p>
        </div>

        <Card
          padding="md"
          variant="highlight"
          data-myrte-screen="Onboarding J0"
          data-myrte-type="card"
          data-myrte-label="Consentement dissocié"
        >
          <h2 className="proto-card-title">Consentement éclairé facultatif (Annexe B)</h2>
          <p className="proto-card-text">
            Si l’utilisateur ne coche pas le volet recherche (study_opt_in = false), l’application
            saute automatiquement T0 / J14 / J28 / Volet E et donne accès directement aux objectifs
            et à la Semaine-Type.
          </p>
          <div className="proto-actions-row">
            <Button
              variant="primary"
              onClick={() => onSwitchPersona('axel')}
              data-myrte-screen="Onboarding J0"
              data-myrte-type="button"
              data-myrte-label="Simuler accès espace Axel"
            >
              Voir l’espace configuré (Axel)
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (persona === 'admin') {
    return (
      <div className="proto-stack">
        <div className="proto-page-head">
          <StatusBadge tone="info" icon={<ShieldCheckIcon size={14} />}>
            apps/admin · Vue Chercheur pseudonymisée (MFA AAL2)
          </StatusBadge>
          <h1 className="proto-page-title">Suivi pilote EPITECH (P01..P10)</h1>
          <p className="proto-page-subtitle">
            Ce socle prépare la vue Admin Chercheur (Issue #30) : entonnoir J0 → J14 → J28 → J42+,
            classement exclusif H1 (4 catégories) et décomptes H2 par mécanisme.
          </p>
        </div>

        <div className="proto-stats-grid">
          <StatTile label="Volontaires J0" value="10" meta="Hors compte créateur" tone="brand" />
          <StatTile label="Évaluables H1" value="8" meta="Seuil pilote >= 5" tone="success" />
          <StatTile label="Plan B activés" value="14" meta="Sur S1–S4" tone="warning" />
        </div>

        <Card padding="md">
          <p className="proto-card-text">
            Les tableaux détaillés de classement H1, la table de correspondance P01..P10 et l’export
            JSON pseudonymisé seront branchés en Session 5 (Issue #30).
          </p>
        </Card>
      </div>
    );
  }

  const personaName =
    persona === 'prisca' ? 'Prisca' : persona === 'stephane' ? 'Stéphane' : 'Axel';

  switch (tabId) {
    case 'today':
      return (
        <div className="proto-stack" data-myrte-screen="Onglet 1 : Aujourd'hui">
          <div className="proto-page-head">
            <h1 className="proto-page-title">Bonjour {personaName}</h1>
            <p className="proto-page-subtitle">
              Niveau 1 · Comprendre votre semaine et agir en un geste.
            </p>
          </div>

          <div className="proto-stats-grid">
            <StatTile
              label="Semaine en cours"
              value={persona === 'axel' ? '2 / 4' : '2 / 3'}
              meta="Semaine-Type active"
              tone="brand"
              icon={<CalendarCheckIcon size={16} />}
            />
            <StatTile
              label="Régularité active"
              value="88 %"
              meta="1 séance adaptée"
              tone="success"
              icon={<CheckCircleIcon size={16} />}
            />
            <StatTile
              label="Plan de secours"
              value="Prêt"
              meta={persona === 'stephane' ? 'Jeudi midi (25 min)' : 'Jeudi matin (EF 30 min)'}
              tone="warning"
              icon={<CalendarClockIcon size={16} />}
            />
          </div>

          <Card
            padding="sm"
            variant="subtle"
            data-myrte-screen="Onglet 1 : Aujourd'hui"
            data-myrte-type="banner"
            data-myrte-label="Activité Amis proches"
          >
            <div className="proto-inline-between">
              <span className="proto-inline-label">
                <StarIcon size={15} />
                <span>
                  {persona === 'prisca'
                    ? 'Axel a validé sa séance de renforcement ce matin'
                    : 'Prisca a activé son plan de secours hier (25 min EF)'}
                </span>
              </span>
              <Button variant="ghost" size="sm" onClick={() => onChangeTab('circle')}>
                Voir le Cercle
              </Button>
            </div>
          </Card>

          <Card
            padding="lg"
            variant="highlight"
            as="article"
            data-myrte-screen="Onglet 1 : Aujourd'hui"
            data-myrte-type="card"
            data-myrte-label="Carte séance du jour"
          >
            <div className="proto-session-card__header">
              <StatusBadge tone="brand" icon={<FootprintsIcon size={14} />}>
                {persona === 'stephane' ? 'Course · Pause midi' : 'Course · Mercredi 18h30'}
              </StatusBadge>
              <StatusBadge tone="info" icon={<ClockIcon size={14} />}>
                {persona === 'stephane' ? '40 min · 6 km' : '45 min · Blablarun'}
              </StatusBadge>
            </div>

            <h2 className="proto-card-title">
              {persona === 'stephane'
                ? 'Endurance Fondamentale — Souple'
                : 'Sortie collective Blablarun Lunéville (EF)'}
            </h2>
            <p className="proto-card-text">
              Séance pré-remplie depuis votre Semaine-Type. Plan de secours configuré : bascule
              automatique sans perte de rythme en cas d’imprévu travail, fatigue ou météo.
            </p>

            <div className="proto-actions-stack">
              <Button
                variant="primary"
                size="md"
                fullWidth
                icon={<CheckCircleIcon size={18} />}
                data-myrte-screen="Onglet 1 : Aujourd'hui"
                data-myrte-type="button"
                data-myrte-label="Fait comme prévu"
              >
                Fait comme prévu
              </Button>
              <div className="proto-actions-row">
                <Button
                  variant="secondary"
                  size="md"
                  icon={<CalendarClockIcon size={16} />}
                  data-myrte-screen="Onglet 1 : Aujourd'hui"
                  data-myrte-type="button"
                  data-myrte-label="Activer mon plan de secours"
                >
                  Plan de secours
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  icon={<RefreshCwIcon size={16} />}
                  data-myrte-screen="Onglet 1 : Aujourd'hui"
                  data-myrte-type="button"
                  data-myrte-label="Adapter"
                >
                  Adapter
                </Button>
                <Button
                  variant="danger"
                  size="md"
                  icon={<ZapIcon size={16} />}
                  data-myrte-screen="Onglet 1 : Aujourd'hui"
                  data-myrte-type="button"
                  data-myrte-label="SOS Coup de mou"
                >
                  Coup de mou
                </Button>
              </div>
            </div>

            <div className="proto-disclosure-slot">
              <DisclosurePanel
                title="Comprendre cette séance (Le saviez-vous ?)"
                icon={<LightbulbIcon size={16} />}
                badge={<StatusBadge tone="info">Course à pied / Trail</StatusBadge>}
                data-myrte-screen="Onglet 1 : Aujourd'hui"
                data-myrte-type="disclosure"
                data-myrte-label="Capsule Le saviez-vous ?"
              >
                Les sorties en Endurance Fondamentale réalisées à deux ou en groupe (Blablarun)
                améliorent le maintien dans le temps sans augmenter la charge perçue (Stevens et
                al., 2019). Raccourcir à 25 min reste pleinement bénéfique les soirs de fatigue.
              </DisclosurePanel>
            </div>
          </Card>
        </div>
      );

    case 'circle':
      return (
        <div className="proto-stack" data-myrte-screen="Onglet 2 : Cercle & Défis">
          <div className="proto-page-head">
            <h1 className="proto-page-title">Mon Cercle &amp; Défis</h1>
            <p className="proto-page-subtitle">
              Soutien choisi entre proches (Prisca, Marie, William, Samuel, Stéphane, Thomas…) et
              défis équilibrés.
            </p>
          </div>
          <div className="proto-grid proto-grid--2">
            <Card padding="md">
              <StatusBadge tone="brand" icon={<FlameIcon size={14} />}>
                Défi Coopératif · Pierre à l’édifice (110 % max)
              </StatusBadge>
              <h2 className="proto-card-title">Jauge collective du mois</h2>
              <p className="proto-card-text">
                Le fil social complet, les boosts SOS « Coup de mou », les sorties locales
                (Lunéville / Nancy + rayon km) et les 6 défis équilibrés seront interactifs en
                Session 4 (Issue #29).
              </p>
            </Card>
            <Card padding="md">
              <StatusBadge tone="info" icon={<MapPinIcon size={14} />}>
                Sorties locales sans GPS
              </StatusBadge>
              <h2 className="proto-card-title">Blablarun Lunéville · Mercredi 18h30</h2>
              <p className="proto-card-text">
                Filtrage manuel par ville et rayon en km autour, avec inscription en 1 clic dans la
                Semaine-Type.
              </p>
            </Card>
          </div>
        </div>
      );

    case 'goals':
      return (
        <div className="proto-stack" data-myrte-screen="Onglet 3 : Objectifs & Routine">
          <div className="proto-page-head">
            <h1 className="proto-page-title">Objectifs &amp; Routine</h1>
            <p className="proto-page-subtitle">
              Vos objectifs choisis, votre Semaine-Type sur 7 sports et vos fiches repères.
            </p>
          </div>
          <div className="proto-grid proto-grid--2">
            <Card padding="md">
              <StatusBadge tone="success" icon={<TargetIcon size={14} />}>
                Objectifs actifs
              </StatusBadge>
              <h2 className="proto-card-title">Régularité · Cap sportif · Bien-être (1–10)</h2>
              <p className="proto-card-text">
                Édition complète de la Semaine-Type, du créneau de secours pré-configuré et des
                fiches repères « Comprendre » livrée en Session 3 (Issue #28).
              </p>
            </Card>
            <Card padding="md">
              <StatusBadge tone="info" icon={<DumbbellIcon size={14} />}>
                Capsules par sport
              </StatusBadge>
              <h2 className="proto-card-title">Progressivité &amp; Renforcement musculaire</h2>
              <p className="proto-card-text">
                Contenus pédagogiques séparés entre Vue Action et Vue Comprendre (Niveau 3).
              </p>
            </Card>
          </div>
        </div>
      );

    case 'summary':
      return (
        <div className="proto-stack" data-myrte-screen="Onglet 4 : Bilan">
          <div className="proto-page-head">
            <h1 className="proto-page-title">Bilan &amp; Statistiques</h1>
            <p className="proto-page-subtitle">
              Accès permanent (jamais verrouillé) : taux d’adaptation, Sankey des imprévus et
              courbes J0 → J14 → J28.
            </p>
          </div>
          <Card padding="md">
            <StatusBadge tone="brand" icon={<BarChartIcon size={14} />}>
              Diagramme Sankey &amp; Questionnaires (Issue #30)
            </StatusBadge>
            <h2 className="proto-card-title">Sankey interactif &amp; Courbes multi-objectifs</h2>
            <p className="proto-card-text">
              En Session 5 (Issue #30), cet onglet accueillera le diagramme de Sankey interactif
              (horizontal en Vue PC, vertical compact en Vue Mobile 390 px), les barres S1→S4, les
              courbes J0→J14→J28 et la démo des questionnaires J14 / J28 / Volet E.
            </p>
          </Card>
        </div>
      );

    case 'profile':
      return (
        <div className="proto-stack" data-myrte-screen="Onglet 5 : Profil">
          <div className="proto-page-head">
            <h1 className="proto-page-title">Profil &amp; Confidentialité</h1>
            <p className="proto-page-subtitle">
              Paramètres de visibilité, export JSON personnel, retrait de l’étude et retours « Bug
              ou idée ? ».
            </p>
          </div>
          <Card
            padding="md"
            data-myrte-screen="Onglet 5 : Profil"
            data-myrte-type="card"
            data-myrte-label="Droits RGPD"
          >
            <StatusBadge tone="info" icon={<BookOpenIcon size={14} />}>
              RGPD · Droits &amp; Export
            </StatusBadge>
            <h2 className="proto-card-title">Contrôle complet de vos données</h2>
            <p className="proto-card-text">
              Réglages complets des commentaires entre non-amis, retrait de l’étude et export
              personnel livrés en Session 5 (Issue #30).
            </p>
          </Card>

          <Card
            padding="md"
            variant="subtle"
            data-myrte-screen="Onglet 5 : Profil"
            data-myrte-type="card"
            data-myrte-label="Signalements Bug ou idée"
          >
            <StatusBadge tone="brand" icon={<CrosshairIcon size={14} />}>
              Retours pré-testeurs · Netlify Forms
            </StatusBadge>
            <h2 className="proto-card-title">Module « Bug ou idée ? »</h2>
            <p className="proto-card-text">
              Pointez directement n’importe quel élément de l’écran ou consultez vos retours déjà
              enregistrés ({feedbackCount}).
            </p>
            <div className="proto-actions-row proto-mt-3">
              <Button
                variant="primary"
                size="md"
                icon={<CrosshairIcon size={16} />}
                data-myrte-feedback-ui="true"
                onClick={() => onOpenFeedback('selecting')}
              >
                Signaler un bug ou une idée
              </Button>
              <Button
                variant="secondary"
                size="md"
                data-myrte-feedback-ui="true"
                onClick={() => onOpenFeedback('history')}
              >
                Mes retours envoyés ({feedbackCount})
              </Button>
            </div>
          </Card>
        </div>
      );
  }
}

export function AppShell({
  viewportMode,
  persona,
  activeTab,
  feedbackCount,
  onChangeTab,
  onSwitchPersona,
  onOpenFeedback,
}: AppShellProps): JSX.Element {
  const isSimulatedPhone = viewportMode === 'mobile';
  const activeTabInfo = getAppTabInfo(activeTab);

  const shellContent = (
    <div
      className={`proto-app ${isSimulatedPhone ? 'proto-app--mobile' : 'proto-app--desktop'}`.trim()}
    >
      {!isSimulatedPhone ? (
        <aside className="proto-sidebar" aria-label="Navigation principale">
          <div className="proto-sidebar__brand">
            <MyrteLogoMark size={28} />
            <div>
              <div className="proto-sidebar__brand-name">Myrte</div>
              <div className="proto-sidebar__brand-sub">Bouger à son rythme</div>
            </div>
          </div>

          {renderPersonaBanner(persona)}

          <nav className="proto-sidebar__nav" aria-label="Onglets de l'application">
            {APP_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`proto-nav-item ${isActive ? 'proto-nav-item--active' : ''}`.trim()}
                  aria-current={isActive ? 'page' : undefined}
                  data-myrte-screen="Navigation"
                  data-myrte-type="nav-button"
                  data-myrte-label={tab.label}
                  onClick={() => onChangeTab(tab.id)}
                >
                  {getTabIcon(tab.id)}
                  <span className="proto-nav-item__text">
                    <span className="proto-nav-item__label">{tab.label}</span>
                    <span className="proto-nav-item__intent">{tab.intent}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="proto-sidebar__foot">
            <span className="proto-sidebar__foot-text">
              Données fictives de démonstration · Prototype V2 interactif
            </span>
          </div>
        </aside>
      ) : (
        <div className="proto-phone-status" aria-hidden="true">
          <span className="myrte-tabular">09:41</span>
          <span className="proto-phone-status__title">Myrte · {activeTabInfo.label}</span>
          <span>PWA</span>
        </div>
      )}

      <main className="proto-app-main">
        {isSimulatedPhone ? renderPersonaBanner(persona) : null}
        {renderTabPreviewContent(
          activeTab,
          persona,
          feedbackCount,
          onChangeTab,
          onSwitchPersona,
          onOpenFeedback,
        )}
      </main>

      <nav
        className={`proto-bottom-nav ${isSimulatedPhone ? 'proto-bottom-nav--visible' : ''}`.trim()}
        aria-label="Navigation mobile"
      >
        {APP_TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              className={`proto-bottom-nav__btn ${isActive ? 'proto-bottom-nav__btn--active' : ''}`.trim()}
              aria-current={isActive ? 'page' : undefined}
              data-myrte-screen="Navigation mobile"
              data-myrte-type="nav-button"
              data-myrte-label={tab.label}
              onClick={() => onChangeTab(tab.id)}
            >
              {getTabIcon(tab.id)}
              <span className="proto-bottom-nav__label">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  if (isSimulatedPhone) {
    return (
      <div className="proto-phone-stage">
        <div className="proto-phone-frame">{shellContent}</div>
      </div>
    );
  }

  return shellContent;
}

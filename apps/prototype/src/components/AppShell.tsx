import type { JSX, ReactNode } from 'react';
import {
  BarChartIcon,
  BookOpenIcon,
  Button,
  CalendarCheckIcon,
  Card,
  CrosshairIcon,
  FlameIcon,
  MapPinIcon,
  MyrteLogoMark,
  ShieldCheckIcon,
  StatTile,
  StatusBadge,
  TargetIcon,
  UserIcon,
  UsersIcon,
} from '@myrte/ui';
import type { ActivePersonaId } from '../data/cercle-axel-seed';
import type { FeedbackWidgetMode } from '../feedback/feedback-types';
import {
  APP_TABS,
  getAppTabInfo,
  getPersonaInfo,
  type AppTabId,
  type PersonaId,
  type ViewportMode,
} from '../state/prototype-state';
import type { PrototypeStoreState } from '../state/prototype-store';
import { GoalsRoutineTab } from './GoalsRoutineTab';
import { OnboardingJ0 } from './OnboardingJ0';
import { TodayTab } from './TodayTab';

export interface AppShellProps {
  viewportMode: ViewportMode;
  persona: PersonaId;
  activeTab: AppTabId;
  feedbackCount: number;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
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
  store: PrototypeStoreState,
  onUpdateStore: (next: PrototypeStoreState) => void,
  onChangeTab: (tab: AppTabId) => void,
  onSwitchPersona: (persona: PersonaId) => void,
  onOpenFeedback: (mode: FeedbackWidgetMode) => void,
): JSX.Element {
  if (persona === 'new_user') {
    return <OnboardingJ0 onOpenConfiguredSpace={() => onSwitchPersona('axel')} />;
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

  const activePersona: ActivePersonaId = persona;

  switch (tabId) {
    case 'today':
      return (
        <TodayTab
          personaId={activePersona}
          store={store}
          onUpdateStore={onUpdateStore}
          onChangeTab={onChangeTab}
        />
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
        <GoalsRoutineTab personaId={activePersona} store={store} onUpdateStore={onUpdateStore} />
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
  store,
  onUpdateStore,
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
          store,
          onUpdateStore,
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

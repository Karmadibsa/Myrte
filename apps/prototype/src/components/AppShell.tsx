import type { JSX, ReactNode } from 'react';
import {
  BarChartIcon,
  CalendarCheckIcon,
  MyrteLogoMark,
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
import { AdminDashboard } from './AdminDashboard';
import { CircleTab } from './CircleTab';
import { GoalsRoutineTab } from './GoalsRoutineTab';
import { OnboardingJ0 } from './OnboardingJ0';
import { ProfileTab } from './ProfileTab';
import { SummaryTab } from './SummaryTab';
import { TodayTab } from './TodayTab';

export interface AppShellProps {
  viewportMode: ViewportMode;
  persona: PersonaId;
  activeTab: AppTabId;
  feedbackCount: number;
  surveyCount: number;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
  onChangeTab: (tab: AppTabId) => void;
  onSwitchPersona: (persona: PersonaId) => void;
  onOpenFeedback: (mode: FeedbackWidgetMode) => void;
  onOpenSurvey: () => void;
  onResetDemo: () => void;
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

function getMobileTabLabel(tabId: AppTabId): string {
  switch (tabId) {
    case 'today':
      return "Aujourd'hui";
    case 'circle':
      return 'Cercle';
    case 'goals':
      return 'Routine';
    case 'summary':
      return 'Bilan';
    case 'profile':
      return 'Profil';
  }
}

function renderTabPreviewContent(
  tabId: AppTabId,
  persona: PersonaId,
  viewportMode: ViewportMode,
  feedbackCount: number,
  surveyCount: number,
  store: PrototypeStoreState,
  onUpdateStore: (next: PrototypeStoreState) => void,
  onChangeTab: (tab: AppTabId) => void,
  onSwitchPersona: (persona: PersonaId) => void,
  onOpenFeedback: (mode: FeedbackWidgetMode) => void,
  onOpenSurvey: () => void,
  onResetDemo: () => void,
): JSX.Element {
  if (persona === 'new_user') {
    return <OnboardingJ0 onOpenConfiguredSpace={() => onSwitchPersona('axel')} />;
  }

  if (persona === 'admin') {
    return <AdminDashboard viewportMode={viewportMode} store={store} />;
  }

  const activePersona: ActivePersonaId = persona;

  switch (tabId) {
    case 'today':
      return (
        <TodayTab
          personaId={activePersona}
          viewportMode={viewportMode}
          store={store}
          onUpdateStore={onUpdateStore}
          onChangeTab={onChangeTab}
        />
      );

    case 'circle':
      return <CircleTab personaId={activePersona} store={store} onUpdateStore={onUpdateStore} />;

    case 'goals':
      return (
        <GoalsRoutineTab personaId={activePersona} store={store} onUpdateStore={onUpdateStore} />
      );

    case 'summary':
      return (
        <SummaryTab
          personaId={activePersona}
          viewportMode={viewportMode}
          store={store}
          onUpdateStore={onUpdateStore}
        />
      );

    case 'profile':
      return (
        <ProfileTab
          personaId={activePersona}
          feedbackCount={feedbackCount}
          surveyCount={surveyCount}
          store={store}
          onUpdateStore={onUpdateStore}
          onOpenFeedback={onOpenFeedback}
          onOpenSurvey={onOpenSurvey}
          onResetDemo={onResetDemo}
        />
      );
  }
}

export function AppShell({
  viewportMode,
  persona,
  activeTab,
  feedbackCount,
  surveyCount,
  store,
  onUpdateStore,
  onChangeTab,
  onSwitchPersona,
  onOpenFeedback,
  onOpenSurvey,
  onResetDemo,
}: AppShellProps): JSX.Element {
  const isSimulatedPhone = viewportMode === 'mobile';
  const activeTabInfo = getAppTabInfo(activeTab);
  const personaInfo = getPersonaInfo(persona);

  const shellContent = (
    <div
      className={`proto-app ${isSimulatedPhone ? 'proto-app--mobile' : 'proto-app--desktop'}`.trim()}
    >
      {!isSimulatedPhone ? (
        <aside className="proto-sidebar" aria-label="Navigation principale">
          <div className="proto-sidebar__head">
            <div className="proto-sidebar__brand">
              <MyrteLogoMark size={24} />
              <span className="proto-sidebar__brand-name">Mon espace</span>
            </div>
            <div className="proto-sidebar__persona">
              <div className="proto-sidebar__persona-name">{personaInfo.shortLabel}</div>
              <div className="proto-sidebar__persona-meta">{personaInfo.locationLabel}</div>
            </div>
          </div>

          <nav className="proto-sidebar__nav" aria-label="Onglets de l'application">
            {APP_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  title={tab.intent}
                  className={`proto-nav-item ${isActive ? 'proto-nav-item--active' : ''}`.trim()}
                  aria-current={isActive ? 'page' : undefined}
                  data-myrte-screen="Navigation"
                  data-myrte-type="nav-button"
                  data-myrte-label={tab.label}
                  onClick={() => onChangeTab(tab.id)}
                >
                  {getTabIcon(tab.id)}
                  <span className="proto-nav-item__label">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="proto-sidebar__foot">
            <span>Données fictives · Le Cercle d’Axel</span>
          </div>
        </aside>
      ) : (
        <div className="proto-mobile-topbar">
          <span className="proto-mobile-topbar__title">{activeTabInfo.label}</span>
          <span className="proto-mobile-topbar__meta">{personaInfo.shortLabel}</span>
        </div>
      )}

      <main id="main-content" className="proto-app-main">
        {renderTabPreviewContent(
          activeTab,
          persona,
          viewportMode,
          feedbackCount,
          surveyCount,
          store,
          onUpdateStore,
          onChangeTab,
          onSwitchPersona,
          onOpenFeedback,
          onOpenSurvey,
          onResetDemo,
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
              <span className="proto-bottom-nav__label">{getMobileTabLabel(tab.id)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  if (isSimulatedPhone) {
    return (
      <div className="proto-phone-stage">
        <div className="proto-phone-frame">
          <div className="proto-phone-notch" aria-hidden="true">
            <span className="proto-phone-pill" />
          </div>
          {shellContent}
        </div>
      </div>
    );
  }

  return shellContent;
}

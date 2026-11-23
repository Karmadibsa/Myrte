import type { JSX } from 'react';
import {
  BarChartIcon,
  Button,
  CalendarCheckIcon,
  TargetIcon,
  UserIcon,
  UsersIcon,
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
import type { ActivePersonaId } from '../data/cercle-axel-seed';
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

const MOBILE_SHORT_LABELS: Record<AppTabId, string> = {
  today: "Aujourd'hui",
  circle: 'Cercle',
  goals: 'Objectifs',
  summary: 'Bilan',
  profile: 'Profil',
};

function TabIcon({ id, size = 18 }: { id: AppTabId; size?: number }): JSX.Element {
  switch (id) {
    case 'today':
      return <CalendarCheckIcon size={size} />;
    case 'circle':
      return <UsersIcon size={size} />;
    case 'goals':
      return <TargetIcon size={size} />;
    case 'summary':
      return <BarChartIcon size={size} />;
    case 'profile':
      return <UserIcon size={size} />;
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
  const personaInfo = getPersonaInfo(persona);
  const currentTabInfo = getAppTabInfo(activeTab);
  const isSpecialView = persona === 'new_user' || persona === 'admin';
  const activePersonaId: ActivePersonaId =
    persona === 'axel' || persona === 'prisca' || persona === 'stephane' ? persona : 'axel';

  const screenAttr =
    persona === 'admin'
      ? 'Vue Admin Chercheur'
      : persona === 'new_user'
        ? 'Onboarding J0 & Questionnaire T0'
        : `Onglet : ${currentTabInfo.label}`;

  const contentKey = isSpecialView ? persona : `${activePersonaId}-${activeTab}`;

  const renderedContent = (
    <div key={contentKey} className="proto-view-pane">
      {persona === 'admin' ? (
        <div className="proto-stack">
          <div className="proto-special-bar">
            <span className="proto-text-muted">Espace chercheur pseudonymisé · P01–P10</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSwitchPersona('axel')}
              data-myrte-type="bouton"
              data-myrte-label="Revenir à l'espace pratiquant"
            >
              Retour à l’app
            </Button>
          </div>
          <AdminDashboard viewportMode={viewportMode} store={store} />
        </div>
      ) : null}

      {persona === 'new_user' ? (
        <OnboardingJ0 onOpenConfiguredSpace={() => onSwitchPersona('axel')} />
      ) : null}

      {!isSpecialView && activeTab === 'today' ? (
        <TodayTab
          personaId={activePersonaId}
          viewportMode={viewportMode}
          store={store}
          onUpdateStore={onUpdateStore}
        />
      ) : null}

      {!isSpecialView && activeTab === 'circle' ? (
        <CircleTab personaId={activePersonaId} store={store} onUpdateStore={onUpdateStore} />
      ) : null}

      {!isSpecialView && activeTab === 'goals' ? (
        <GoalsRoutineTab personaId={activePersonaId} store={store} onUpdateStore={onUpdateStore} />
      ) : null}

      {!isSpecialView && activeTab === 'summary' ? (
        <SummaryTab
          personaId={activePersonaId}
          viewportMode={viewportMode}
          store={store}
          onUpdateStore={onUpdateStore}
        />
      ) : null}

      {!isSpecialView && activeTab === 'profile' ? (
        <ProfileTab
          personaId={activePersonaId}
          feedbackCount={feedbackCount}
          surveyCount={surveyCount}
          store={store}
          onUpdateStore={onUpdateStore}
          onOpenFeedback={onOpenFeedback}
          onOpenSurvey={onOpenSurvey}
          onResetDemo={onResetDemo}
        />
      ) : null}
    </div>
  );

  if (viewportMode === 'mobile') {
    return (
      <div className="proto-phone-stage" data-myrte-screen={screenAttr}>
        <div className="proto-phone-frame">
          <main id="main-content" tabIndex={-1} className="proto-app-main proto-app-main--mobile">
            {renderedContent}
          </main>

          {!isSpecialView ? (
            <nav className="proto-bottom-tabs" aria-label="Navigation principale mobile">
              {APP_TABS.map((tab) => {
                const isActive = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    className={`proto-bottom-tab ${isActive ? 'proto-bottom-tab--active' : ''}`.trim()}
                    onClick={() => onChangeTab(tab.id)}
                    data-myrte-type="navigation"
                    data-myrte-label={`Mobile nav : ${tab.label}`}
                  >
                    <TabIcon id={tab.id} size={19} />
                    <span>{MOBILE_SHORT_LABELS[tab.id]}</span>
                  </button>
                );
              })}
            </nav>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="proto-shell-desktop" data-myrte-screen={screenAttr}>
      <aside className="proto-sidebar" aria-label="Navigation et profil actif">
        <div className="proto-sidebar__identity">
          <span className="proto-sidebar__name">{personaInfo.shortLabel}</span>
          <span className="proto-sidebar__meta">{personaInfo.rhythmSummary}</span>
        </div>

        {!isSpecialView ? (
          <nav className="proto-sidebar__nav" aria-label="Navigation principale">
            {APP_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  className={`proto-sidebar__item ${isActive ? 'proto-sidebar__item--active' : ''}`.trim()}
                  onClick={() => onChangeTab(tab.id)}
                  data-myrte-type="navigation"
                  data-myrte-label={`Sidebar : ${tab.label}`}
                >
                  <TabIcon id={tab.id} size={18} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        ) : null}
      </aside>

      <main id="main-content" tabIndex={-1} className="proto-app-main proto-app-main--desktop">
        {renderedContent}
      </main>
    </div>
  );
}

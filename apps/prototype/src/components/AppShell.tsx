import { lazy, Suspense, useEffect, useState, type JSX } from 'react';
import {
  BarChartIcon,
  Button,
  CalendarCheckIcon,
  Card,
  LockIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  TargetIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
  WifiOffIcon,
} from '@myrte/ui';
import type { FeedbackWidgetMode } from '../feedback/feedback-types';
import {
  getAppTabInfo,
  type AppTabId,
  type PersonaId,
  type ThemeMode,
  type UiCustomizationPrefs,
  type ViewportMode,
} from '../state/prototype-state';
import type { ActivePersonaId } from '../data/cercle-axel-seed';
import type { PrototypeStoreState } from '../state/prototype-store';
import type { AuthModalMode } from './AuthFlowModal';
import type { LegalDocTabId } from './LegalDocsModal';
import type { GoalsSubTab } from './GoalsRoutineTab';
import type { QuestionnaireMilestoneId } from './QuestionnairesDemo';
import type { SummarySubTab } from './SummaryTab';
import { TodayTab } from './TodayTab';
import { ViewSkeleton } from './ViewFeedback';

const AdminDashboard = lazy(() =>
  import('./AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);
const CircleTab = lazy(() => import('./CircleTab').then((m) => ({ default: m.CircleTab })));
const GoalsRoutineTab = lazy(() =>
  import('./GoalsRoutineTab').then((m) => ({ default: m.GoalsRoutineTab })),
);
const OnboardingJ0 = lazy(() =>
  import('./OnboardingJ0').then((m) => ({ default: m.OnboardingJ0 })),
);
const ProfileTab = lazy(() => import('./ProfileTab').then((m) => ({ default: m.ProfileTab })));
const SummaryTab = lazy(() => import('./SummaryTab').then((m) => ({ default: m.SummaryTab })));

export interface AppShellProps {
  viewportMode: ViewportMode;
  persona: PersonaId;
  activeTab: AppTabId;
  theme: ThemeMode;
  feedbackCount: number;
  store: PrototypeStoreState;
  uiCustomization: UiCustomizationPrefs;
  onChangeUiCustomization: (next: UiCustomizationPrefs) => void;
  onUpdateStore: (next: PrototypeStoreState, undoMessage?: string) => void;
  onChangeTab: (tab: AppTabId) => void;
  onSwitchPersona: (persona: PersonaId) => void;
  onToggleTheme: () => void;
  onOpenFeedback: (mode: FeedbackWidgetMode) => void;
  onOpenAuth: (mode: AuthModalMode) => void;
  onOpenLegalDoc: (doc: LegalDocTabId) => void;
  onResetDemo: () => void;
}

const DIRECT_TAB_IDS: readonly AppTabId[] = ['today', 'goals', 'circle', 'summary', 'profile'];

const MOBILE_SHORT_LABELS: Record<AppTabId, string> = {
  today: "Aujourd'hui",
  goals: 'Objectifs',
  circle: 'Cercle',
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

function useIsNarrowViewport(): boolean {
  const [isNarrow, setIsNarrow] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 767px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(max-width: 767px)');
    const onChange = (event: MediaQueryListEvent): void => setIsNarrow(event.matches);
    setIsNarrow(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isNarrow;
}

export function AppShell({
  viewportMode,
  persona,
  activeTab,
  theme,
  feedbackCount,
  store,
  uiCustomization,
  onChangeUiCustomization,
  onUpdateStore,
  onChangeTab,
  onSwitchPersona: _onSwitchPersona,
  onToggleTheme,
  onOpenFeedback,
  onOpenAuth,
  onOpenLegalDoc,
  onResetDemo,
}: AppShellProps): JSX.Element {
  const isNarrowViewport = useIsNarrowViewport();
  const effectiveViewportMode: ViewportMode = isNarrowViewport ? 'mobile' : viewportMode;
  const [goalsInitialSubTab, setGoalsInitialSubTab] = useState<GoalsSubTab>('goals');
  const [summaryInitialSubTab, setSummaryInitialSubTab] = useState<SummarySubTab>('overview');
  const [summaryInitialJalon, setSummaryInitialJalon] = useState<QuestionnaireMilestoneId>('j14');

  const currentTabInfo = getAppTabInfo(activeTab);
  const showOnboardingWizard = persona === 'new_user' && !store.onboardingDemo.completed;
  const isSpecialView = persona === 'admin' || showOnboardingWizard;
  const activePersonaId: ActivePersonaId = persona === 'admin' ? 'axel' : persona;

  const screenAttr =
    persona === 'admin'
      ? 'Vue Admin Chercheur'
      : showOnboardingWizard
        ? 'Onboarding J0 & Questionnaire T0'
        : `Onglet : ${currentTabInfo.label}`;

  const contentKey = isSpecialView ? persona : `${activePersonaId}-${activeTab}`;
  const isSignedOutOrDeleted = store.authDemo.status !== 'signed_in' && persona !== 'admin';

  const handleSelectDirectTab = (tabId: AppTabId): void => {
    if (tabId === 'goals') {
      setGoalsInitialSubTab('goals');
    } else if (tabId === 'summary') {
      setSummaryInitialSubTab('overview');
    }
    onChangeTab(tabId);
  };

  const offlineBanner =
    store.offlineDemo.simulatedOffline || store.offlineDemo.pendingSyncCount > 0 ? (
      <div className="proto-offline-banner" role="status" aria-live="polite">
        <div className="proto-inline-label">
          <WifiOffIcon size={16} />
          <span>
            {store.offlineDemo.simulatedOffline
              ? 'Mode hors-ligne actif · saisies conservées localement jusqu’à 7 jours'
              : `${store.offlineDemo.pendingSyncCount} saisie(s) locale(s) en attente de synchronisation`}
          </span>
        </div>
        <div className="proto-actions-row">
          <Button
            variant="secondary"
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
          <Button variant="ghost" size="sm" onClick={() => onChangeTab('profile')}>
            Mes données
          </Button>
        </div>
      </div>
    ) : null;

  const authGateContent = isSignedOutOrDeleted ? (
    <Card padding="lg" className="proto-auth-gate">
      {store.authDemo.status === 'account_deleted' ? (
        <div className="proto-stack-sm">
          <div className="proto-inline-label">
            <LockIcon size={20} />
            <h1 className="proto-page-title">Compte définitivement supprimé</h1>
          </div>
          <p className="proto-card-text">
            Conformément à vos droits RGPD, votre compte Myrte ainsi que vos données personnelles et
            brouillons locaux ont été purgés. Cette action est indépendante du registre d’étude.
          </p>
          <div className="proto-actions-row">
            <Button variant="primary" icon={<RotateCcwIcon size={15} />} onClick={onResetDemo}>
              Réinitialiser la maquette de démonstration
            </Button>
            <Button variant="ghost" onClick={() => onOpenAuth('signup')}>
              Recréer un compte
            </Button>
          </div>
          <div className="proto-legal-inline-links proto-mt-2">
            <button
              type="button"
              className="proto-link-action"
              onClick={() => onOpenLegalDoc('mentions')}
            >
              Mentions légales
            </button>
            <button
              type="button"
              className="proto-link-action"
              onClick={() => onOpenLegalDoc('privacy')}
            >
              Confidentialité
            </button>
            <button
              type="button"
              className="proto-link-action"
              onClick={() => onOpenLegalDoc('terms')}
            >
              CGU
            </button>
            <button
              type="button"
              className="proto-link-action"
              onClick={() => onOpenLegalDoc('help')}
            >
              Aide / FAQ
            </button>
          </div>
        </div>
      ) : (
        <div className="proto-stack-sm">
          <div className="proto-inline-label">
            <LockIcon size={20} />
            <h1 className="proto-page-title">Vous êtes déconnecté(e)</h1>
          </div>
          <p className="proto-card-text">
            Les brouillons locaux de cet appareil ont été purgés par sécurité à la déconnexion.
          </p>
          <div className="proto-actions-row">
            <Button
              variant="primary"
              icon={<LockIcon size={15} />}
              onClick={() => onOpenAuth('signin')}
            >
              Se reconnecter
            </Button>
            <Button
              variant="secondary"
              icon={<UserPlusIcon size={15} />}
              onClick={() => onOpenAuth('signup')}
            >
              Créer un compte
            </Button>
          </div>
          <div className="proto-legal-inline-links proto-mt-2">
            <button
              type="button"
              className="proto-link-action"
              onClick={() => onOpenLegalDoc('mentions')}
            >
              Mentions légales
            </button>
            <button
              type="button"
              className="proto-link-action"
              onClick={() => onOpenLegalDoc('privacy')}
            >
              Confidentialité
            </button>
            <button
              type="button"
              className="proto-link-action"
              onClick={() => onOpenLegalDoc('terms')}
            >
              CGU
            </button>
            <button
              type="button"
              className="proto-link-action"
              onClick={() => onOpenLegalDoc('help')}
            >
              Aide / FAQ
            </button>
          </div>
        </div>
      )}
    </Card>
  ) : null;

  const renderedContent = authGateContent ?? (
    <div key={contentKey} className="proto-view-pane">
      {offlineBanner}
      <Suspense fallback={<ViewSkeleton />}>
        {persona === 'admin' ? (
          <AdminDashboard viewportMode={effectiveViewportMode} store={store} />
        ) : null}

        {showOnboardingWizard ? (
          <OnboardingJ0
            store={store}
            onUpdateStore={onUpdateStore}
            onOpenConfiguredSpace={() => onChangeTab('today')}
            onOpenLegalDoc={onOpenLegalDoc}
          />
        ) : null}

        {!isSpecialView && activeTab === 'today' ? (
          <TodayTab
            personaId={activePersonaId}
            viewportMode={effectiveViewportMode}
            store={store}
            coachTone={uiCustomization.coachTone}
            onUpdateStore={onUpdateStore}
            onOpenStudyMilestone={(jalon) => {
              setSummaryInitialSubTab('study');
              setSummaryInitialJalon(jalon);
              onChangeTab('summary');
            }}
            onOpenGuides={() => {
              setGoalsInitialSubTab('guides');
              onChangeTab('goals');
            }}
          />
        ) : null}

        {!isSpecialView && activeTab === 'circle' ? (
          <CircleTab personaId={activePersonaId} store={store} onUpdateStore={onUpdateStore} />
        ) : null}

        {!isSpecialView && activeTab === 'goals' ? (
          <GoalsRoutineTab
            personaId={activePersonaId}
            store={store}
            onUpdateStore={onUpdateStore}
            initialSubTab={goalsInitialSubTab}
          />
        ) : null}

        {!isSpecialView && activeTab === 'summary' ? (
          <SummaryTab
            personaId={activePersonaId}
            viewportMode={effectiveViewportMode}
            store={store}
            onUpdateStore={onUpdateStore}
            initialSubTab={summaryInitialSubTab}
            initialJalon={summaryInitialJalon}
          />
        ) : null}

        {!isSpecialView && activeTab === 'profile' ? (
          <ProfileTab
            personaId={activePersonaId}
            theme={theme}
            feedbackCount={feedbackCount}
            store={store}
            uiCustomization={uiCustomization}
            onChangeUiCustomization={onChangeUiCustomization}
            onUpdateStore={onUpdateStore}
            onToggleTheme={onToggleTheme}
            onOpenFeedback={onOpenFeedback}
            onOpenAuth={onOpenAuth}
            onOpenLegalDoc={onOpenLegalDoc}
            onResetDemo={onResetDemo}
          />
        ) : null}
      </Suspense>
    </div>
  );

  if (effectiveViewportMode === 'mobile') {
    return (
      <div
        className={`proto-phone-stage ${isNarrowViewport ? 'proto-phone-stage--native' : ''}`.trim()}
        data-myrte-screen={screenAttr}
      >
        <div
          className={`proto-phone-frame ${isNarrowViewport ? 'proto-phone-frame--native' : ''}`.trim()}
        >
          <main id="main-content" tabIndex={-1} className="proto-app-main proto-app-main--mobile">
            {renderedContent}
          </main>

          {!isSpecialView && !isSignedOutOrDeleted ? (
            <nav className="proto-bottom-tabs" aria-label="Navigation principale mobile">
              {DIRECT_TAB_IDS.map((tabId) => {
                const tab = getAppTabInfo(tabId);
                const isActive = tabId === activeTab;
                return (
                  <button
                    key={tabId}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    className={`proto-bottom-tab ${isActive ? 'proto-bottom-tab--active' : ''}`.trim()}
                    onClick={() => handleSelectDirectTab(tabId)}
                    data-myrte-type="navigation"
                    data-myrte-label={`Mobile nav : ${tab.label}`}
                  >
                    <TabIcon id={tabId} size={19} />
                    <span>{MOBILE_SHORT_LABELS[tabId]}</span>
                  </button>
                );
              })}
            </nav>
          ) : null}
        </div>
      </div>
    );
  }

  const desktopShellClass =
    isSpecialView || isSignedOutOrDeleted
      ? persona === 'admin'
        ? 'proto-shell-desktop proto-shell-desktop--solo proto-shell-desktop--wide'
        : 'proto-shell-desktop proto-shell-desktop--solo'
      : 'proto-shell-desktop';

  return (
    <div className={desktopShellClass} data-myrte-screen={screenAttr}>
      {!isSpecialView && !isSignedOutOrDeleted ? (
        <aside className="proto-sidebar" aria-label="Navigation principale">
          <nav className="proto-sidebar__nav" aria-label="Navigation principale">
            {DIRECT_TAB_IDS.map((tabId) => {
              const tab = getAppTabInfo(tabId);
              const isActive = tabId === activeTab;
              return (
                <button
                  key={tabId}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  className={`proto-sidebar__item ${isActive ? 'proto-sidebar__item--active' : ''}`.trim()}
                  onClick={() => handleSelectDirectTab(tabId)}
                  data-myrte-type="navigation"
                  data-myrte-label={`Sidebar : ${tab.label}`}
                >
                  <TabIcon id={tabId} size={18} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>
      ) : null}

      <main id="main-content" tabIndex={-1} className="proto-app-main proto-app-main--desktop">
        {renderedContent}
      </main>
    </div>
  );
}

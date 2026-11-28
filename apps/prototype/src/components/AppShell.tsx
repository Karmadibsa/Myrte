import { lazy, Suspense, useEffect, useRef, useState, type JSX } from 'react';
import {
  BarChartIcon,
  CalendarCheckIcon,
  ChevronRightIcon,
  DownloadIcon,
  LockIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  SlidersIcon,
  TargetIcon,
  UsersIcon,
} from '@myrte/ui';
import type { FeedbackWidgetMode } from '../feedback/feedback-types';
import {
  getAppTabInfo,
  getPersonaInfo,
  type AppTabId,
  type PersonaId,
  type UiCustomizationPrefs,
  type ViewportMode,
} from '../state/prototype-state';
import type { ActivePersonaId } from '../data/cercle-axel-seed';
import type { PrototypeStoreState } from '../state/prototype-store';
import { downloadPersonalExportJson, PERSONA_FULL_NAME } from '../utils/personal-export';
import { MemberAvatar } from './MemberAvatar';
import { TodayTab } from './TodayTab';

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
  feedbackCount: number;
  store: PrototypeStoreState;
  uiCustomization: UiCustomizationPrefs;
  onChangeUiCustomization: (next: UiCustomizationPrefs) => void;
  onUpdateStore: (next: PrototypeStoreState) => void;
  onChangeTab: (tab: AppTabId) => void;
  onSwitchPersona: (persona: PersonaId) => void;
  onOpenFeedback: (mode: FeedbackWidgetMode) => void;
  onResetDemo: () => void;
}

type PrimaryTabId = Exclude<AppTabId, 'profile'>;

const PRIMARY_TAB_IDS: readonly PrimaryTabId[] = ['today', 'goals', 'circle', 'summary'];

const MOBILE_SHORT_LABELS: Record<PrimaryTabId, string> = {
  today: "Aujourd'hui",
  goals: 'Objectifs',
  circle: 'Cercle',
  summary: 'Bilan',
};

function TabIcon({ id, size = 18 }: { id: PrimaryTabId; size?: number }): JSX.Element {
  switch (id) {
    case 'today':
      return <CalendarCheckIcon size={size} />;
    case 'circle':
      return <UsersIcon size={size} />;
    case 'goals':
      return <TargetIcon size={size} />;
    case 'summary':
      return <BarChartIcon size={size} />;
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
  feedbackCount,
  store,
  uiCustomization,
  onChangeUiCustomization,
  onUpdateStore,
  onChangeTab,
  onSwitchPersona,
  onOpenFeedback,
  onResetDemo,
}: AppShellProps): JSX.Element {
  const isNarrowViewport = useIsNarrowViewport();
  const effectiveViewportMode: ViewportMode = isNarrowViewport ? 'mobile' : viewportMode;
  const [moreOpen, setMoreOpen] = useState(false);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);
  const morePanelRef = useRef<HTMLDivElement>(null);

  const currentTabInfo = getAppTabInfo(activeTab);
  const isSpecialView = persona === 'new_user' || persona === 'admin';
  const activePersonaId: ActivePersonaId =
    persona === 'axel' || persona === 'prisca' || persona === 'stephane' ? persona : 'axel';
  const personaInfo = getPersonaInfo(activePersonaId);

  useEffect(() => {
    setMoreOpen(false);
  }, [persona, viewportMode, activeTab]);

  useEffect(() => {
    if (!moreOpen) return;

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMoreOpen(false);
        moreTriggerRef.current?.focus();
      }
    };

    const handlePointerDown = (event: PointerEvent): void => {
      const target = event.target as Node | null;
      if (!target) return;
      if (morePanelRef.current?.contains(target) || moreTriggerRef.current?.contains(target)) {
        return;
      }
      setMoreOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [moreOpen]);

  const screenAttr =
    persona === 'admin'
      ? 'Vue Admin Chercheur'
      : persona === 'new_user'
        ? 'Onboarding J0 & Questionnaire T0'
        : `Onglet : ${currentTabInfo.label}`;

  const contentKey = isSpecialView ? persona : `${activePersonaId}-${activeTab}`;
  const isCloisonne = store.commentPrivacy === 'cloisonne';
  const isMoreHighlighted = moreOpen || activeTab === 'profile';

  const moreMenuContent = (
    <div id="proto-more-menu" ref={morePanelRef} role="menu" aria-label="Menu Plus">
      <button
        type="button"
        role="menuitem"
        className="proto-more-item proto-more-item--identity"
        onClick={() => {
          setMoreOpen(false);
          onChangeTab('profile');
        }}
      >
        <MemberAvatar
          memberId={activePersonaId}
          name={PERSONA_FULL_NAME[activePersonaId]}
          size="md"
        />
        <span className="proto-more-identity-text">
          <strong>{PERSONA_FULL_NAME[activePersonaId]}</strong>
          <span className="proto-more-sub">{personaInfo.rhythmSummary.split('·')[0]?.trim()}</span>
        </span>
        <ChevronRightIcon size={15} className="proto-more-trail" />
      </button>

      <hr className="proto-more-sep" />

      <button
        type="button"
        role="switch"
        aria-checked={isCloisonne}
        className="proto-more-item proto-more-item--switch"
        onClick={() =>
          onUpdateStore({
            ...store,
            commentPrivacy: isCloisonne ? 'salon_convivial' : 'cloisonne',
          })
        }
      >
        <span className="proto-more-icon">
          <LockIcon size={16} />
        </span>
        <span>Cloisonné</span>
        <span
          className={`proto-switch ${isCloisonne ? 'proto-switch--on' : ''}`.trim()}
          aria-hidden="true"
        >
          <span className="proto-switch__thumb" />
        </span>
      </button>

      <button
        type="button"
        role="switch"
        aria-checked={store.studyOptIn}
        className="proto-more-item proto-more-item--switch"
        onClick={() => onUpdateStore({ ...store, studyOptIn: !store.studyOptIn })}
      >
        <span className="proto-more-icon">
          <ShieldCheckIcon size={16} />
        </span>
        <span>Participation étude</span>
        <span
          className={`proto-switch ${store.studyOptIn ? 'proto-switch--on' : ''}`.trim()}
          aria-hidden="true"
        >
          <span className="proto-switch__thumb" />
        </span>
      </button>

      <hr className="proto-more-sep" />

      <button
        type="button"
        role="menuitem"
        className="proto-more-item"
        onClick={() => {
          downloadPersonalExportJson(activePersonaId, store);
          setMoreOpen(false);
        }}
      >
        <span className="proto-more-icon">
          <DownloadIcon size={16} />
        </span>
        <span>Exporter (.json)</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className="proto-more-item"
        data-myrte-feedback-ui="true"
        onClick={() => {
          setMoreOpen(false);
          onOpenFeedback('history');
        }}
      >
        <span className="proto-more-icon">
          <MessageSquareIcon size={16} />
        </span>
        <span>Mes retours</span>
        <span className="proto-more-badge myrte-tabular">{feedbackCount}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className="proto-more-item"
        onClick={() => {
          setMoreOpen(false);
          onChangeTab('profile');
        }}
      >
        <span className="proto-more-icon">
          <SlidersIcon size={16} />
        </span>
        <span>Profil &amp; réglages</span>
        <ChevronRightIcon size={15} className="proto-more-trail" />
      </button>

      <button
        type="button"
        role="menuitem"
        className="proto-more-item proto-more-item--danger"
        onClick={() => {
          setMoreOpen(false);
          onResetDemo();
        }}
      >
        <span className="proto-more-icon">
          <RotateCcwIcon size={16} />
        </span>
        <span>Réinitialiser démo</span>
      </button>
    </div>
  );

  const renderedContent = (
    <div key={contentKey} className="proto-view-pane">
      <Suspense
        fallback={
          <div className="proto-card-text" role="status" aria-live="polite">
            Chargement de la vue…
          </div>
        }
      >
        {persona === 'admin' ? (
          <AdminDashboard viewportMode={effectiveViewportMode} store={store} />
        ) : null}

        {persona === 'new_user' ? (
          <OnboardingJ0
            store={store}
            onUpdateStore={onUpdateStore}
            onOpenConfiguredSpace={() => onSwitchPersona('axel')}
          />
        ) : null}

        {!isSpecialView && activeTab === 'today' ? (
          <TodayTab
            personaId={activePersonaId}
            viewportMode={effectiveViewportMode}
            store={store}
            onUpdateStore={onUpdateStore}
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
          />
        ) : null}

        {!isSpecialView && activeTab === 'summary' ? (
          <SummaryTab
            personaId={activePersonaId}
            viewportMode={effectiveViewportMode}
            store={store}
            onUpdateStore={onUpdateStore}
          />
        ) : null}

        {!isSpecialView && activeTab === 'profile' ? (
          <ProfileTab
            personaId={activePersonaId}
            feedbackCount={feedbackCount}
            store={store}
            uiCustomization={uiCustomization}
            onChangeUiCustomization={onChangeUiCustomization}
            onUpdateStore={onUpdateStore}
            onOpenFeedback={onOpenFeedback}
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

          {!isSpecialView && moreOpen ? (
            <>
              <div
                className="proto-more-scrim"
                aria-hidden="true"
                onClick={() => setMoreOpen(false)}
              />
              <div className="proto-more-sheet">{moreMenuContent}</div>
            </>
          ) : null}

          {!isSpecialView ? (
            <nav className="proto-bottom-tabs" aria-label="Navigation principale mobile">
              {PRIMARY_TAB_IDS.map((tabId) => {
                const tab = getAppTabInfo(tabId);
                const isActive = tabId === activeTab && !moreOpen;
                return (
                  <button
                    key={tabId}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    className={`proto-bottom-tab ${isActive ? 'proto-bottom-tab--active' : ''}`.trim()}
                    onClick={() => {
                      setMoreOpen(false);
                      onChangeTab(tabId);
                    }}
                    data-myrte-type="navigation"
                    data-myrte-label={`Mobile nav : ${tab.label}`}
                  >
                    <TabIcon id={tabId} size={19} />
                    <span>{MOBILE_SHORT_LABELS[tabId]}</span>
                  </button>
                );
              })}
              <button
                ref={moreTriggerRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={moreOpen}
                aria-controls="proto-more-menu"
                className={`proto-bottom-tab ${isMoreHighlighted ? 'proto-bottom-tab--active' : ''}`.trim()}
                onClick={() => setMoreOpen((prev) => !prev)}
                data-myrte-type="navigation"
                data-myrte-label="Menu Plus"
              >
                <MoreHorizontalIcon size={19} />
                <span>Plus</span>
              </button>
            </nav>
          ) : null}
        </div>
      </div>
    );
  }

  const desktopShellClass = isSpecialView
    ? persona === 'admin'
      ? 'proto-shell-desktop proto-shell-desktop--solo proto-shell-desktop--wide'
      : 'proto-shell-desktop proto-shell-desktop--solo'
    : 'proto-shell-desktop';

  return (
    <div className={desktopShellClass} data-myrte-screen={screenAttr}>
      {!isSpecialView ? (
        <aside className="proto-sidebar" aria-label="Navigation principale">
          <nav className="proto-sidebar__nav" aria-label="Navigation principale">
            {PRIMARY_TAB_IDS.map((tabId) => {
              const tab = getAppTabInfo(tabId);
              const isActive = tabId === activeTab && !moreOpen;
              return (
                <button
                  key={tabId}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  className={`proto-sidebar__item ${isActive ? 'proto-sidebar__item--active' : ''}`.trim()}
                  onClick={() => {
                    setMoreOpen(false);
                    onChangeTab(tabId);
                  }}
                  data-myrte-type="navigation"
                  data-myrte-label={`Sidebar : ${tab.label}`}
                >
                  <TabIcon id={tabId} size={18} />
                  <span>{tab.label}</span>
                </button>
              );
            })}

            <div className="proto-more-wrap">
              <button
                ref={moreTriggerRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={moreOpen}
                aria-controls="proto-more-menu"
                className={`proto-sidebar__item ${isMoreHighlighted ? 'proto-sidebar__item--active' : ''}`.trim()}
                onClick={() => setMoreOpen((prev) => !prev)}
                data-myrte-type="navigation"
                data-myrte-label="Menu Plus"
              >
                <MoreHorizontalIcon size={18} />
                <span>Plus</span>
              </button>

              {moreOpen ? <div className="proto-more-popover">{moreMenuContent}</div> : null}
            </div>
          </nav>
        </aside>
      ) : null}

      <main id="main-content" tabIndex={-1} className="proto-app-main proto-app-main--desktop">
        {renderedContent}
      </main>
    </div>
  );
}

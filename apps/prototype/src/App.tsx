import { lazy, Suspense, useEffect, useState, type JSX } from 'react';
import { AppShell } from './components/AppShell';
import { PrototypeToolbar } from './components/PrototypeToolbar';
import { ShowcaseLanding } from './components/ShowcaseLanding';
import { runViewTransition } from './utils/view-transition';

const FeedbackWidget = lazy(() =>
  import('./feedback/FeedbackWidget').then((m) => ({ default: m.FeedbackWidget })),
);
const PrototypeSurveyModal = lazy(() =>
  import('./feedback/PrototypeSurveyModal').then((m) => ({ default: m.PrototypeSurveyModal })),
);
import {
  FEEDBACK_APP_VERSION,
  clearFeedbackHistory,
  loadFeedbackHistory,
  saveFeedbackRecord,
  type FeedbackWidgetMode,
  type SubmittedFeedbackRecord,
} from './feedback/feedback-types';
import {
  loadSurveyHistory,
  saveSurveyRecord,
  type SubmittedSurveyRecord,
} from './feedback/survey-types';
import {
  DEFAULT_UI_CUSTOMIZATION,
  getAppTabInfo,
  isStandaloneAdminLocation,
  loadPrototypePrefs,
  loadUiCustomization,
  savePrototypePrefs,
  saveUiCustomization,
  type AppTabId,
  type PersonaId,
  type PrototypePrefs,
  type UiCustomizationPrefs,
  type ViewMode,
  type ViewportMode,
} from './state/prototype-state';
import {
  createInitialPrototypeStore,
  loadPrototypeStore,
  savePrototypeStore,
  type PrototypeStoreState,
} from './state/prototype-store';

function resolveFallbackScreen(prefs: PrototypePrefs): string {
  if (prefs.viewMode === 'landing') return 'Site Vitrine';
  if (prefs.persona === 'new_user') return 'Onboarding J0';
  if (prefs.persona === 'admin') return 'Dashboard Chercheur (apps/admin)';
  const tab = getAppTabInfo(prefs.activeTab);
  const index =
    prefs.activeTab === 'today'
      ? 1
      : prefs.activeTab === 'circle'
        ? 2
        : prefs.activeTab === 'goals'
          ? 3
          : prefs.activeTab === 'summary'
            ? 4
            : 5;
  return `Onglet ${index} : ${tab.label}`;
}

function readStandaloneAdminFlag(): boolean {
  if (typeof window === 'undefined') return false;
  return isStandaloneAdminLocation(window.location.search, window.location.hash);
}

export function App(): JSX.Element {
  const [prefs, setPrefs] = useState<PrototypePrefs>(() => {
    const loaded = loadPrototypePrefs(
      undefined,
      typeof window !== 'undefined' ? window.innerWidth : undefined,
    );
    return loaded.persona === 'admin' ? { ...loaded, persona: 'axel' } : loaded;
  });
  const [standaloneAdmin, setStandaloneAdmin] = useState<boolean>(readStandaloneAdminFlag);
  const [uiCustomization, setUiCustomization] = useState<UiCustomizationPrefs>(() =>
    loadUiCustomization(),
  );
  const [feedbackMode, setFeedbackMode] = useState<FeedbackWidgetMode>('idle');
  const [feedbackHistory, setFeedbackHistory] = useState<SubmittedFeedbackRecord[]>(() =>
    loadFeedbackHistory(),
  );
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [surveyHistory, setSurveyHistory] = useState<SubmittedSurveyRecord[]>(() =>
    loadSurveyHistory(),
  );
  const [store, setStore] = useState<PrototypeStoreState>(() => loadPrototypeStore());

  useEffect(() => {
    const syncAdminLocation = (): void => {
      setStandaloneAdmin(readStandaloneAdminFlag());
    };
    window.addEventListener('popstate', syncAdminLocation);
    window.addEventListener('hashchange', syncAdminLocation);
    return () => {
      window.removeEventListener('popstate', syncAdminLocation);
      window.removeEventListener('hashchange', syncAdminLocation);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    savePrototypePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', uiCustomization.accentTheme);
    document.documentElement.setAttribute('data-density', uiCustomization.uiDensity);
    saveUiCustomization(uiCustomization);
  }, [uiCustomization]);

  const effectivePersona: PersonaId = standaloneAdmin
    ? 'admin'
    : prefs.persona === 'admin'
      ? 'axel'
      : prefs.persona;
  const effectiveViewMode: ViewMode = standaloneAdmin ? 'app' : prefs.viewMode;
  const effectivePrefs: PrototypePrefs = {
    ...prefs,
    persona: effectivePersona,
    viewMode: effectiveViewMode,
  };

  const handleUpdateStore = (next: PrototypeStoreState): void => {
    setStore(next);
    savePrototypeStore(next);
  };

  const handleResetDemo = (): void => {
    const fresh = createInitialPrototypeStore();
    setStore(fresh);
    savePrototypeStore(fresh);
    setUiCustomization({ ...DEFAULT_UI_CUSTOMIZATION });
  };

  const handleExitStandaloneAdmin = (): void => {
    if (typeof window !== 'undefined') {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('admin');
      if (nextUrl.hash.toLowerCase() === '#admin' || nextUrl.hash.toLowerCase() === '#/admin') {
        nextUrl.hash = '';
      }
      window.history.replaceState({}, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
    }
    setStandaloneAdmin(false);
    setPrefs((prev) => ({
      ...prev,
      persona: prev.persona === 'admin' ? 'axel' : prev.persona,
    }));
  };

  const updatePrefs = (patch: Partial<PrototypePrefs>): void => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  };

  const scrollToTop = (): void => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleOpenApp = (viewport?: ViewportMode): void => {
    runViewTransition(() => {
      updatePrefs({
        viewMode: 'app',
        ...(viewport ? { viewportMode: viewport } : {}),
      });
    }, 'main-content');
    scrollToTop();
  };

  const handleChangeViewMode = (viewMode: ViewMode): void => {
    runViewTransition(() => {
      updatePrefs({ viewMode });
    }, 'main-content');
    scrollToTop();
  };

  const handleChangeViewportMode = (viewportMode: ViewportMode): void => {
    runViewTransition(() => {
      updatePrefs({ viewportMode });
    });
  };

  const handleToggleTheme = (): void => {
    const nextTheme = prefs.theme === 'light' ? 'dark' : 'light';
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', nextTheme);
    }
    updatePrefs({ theme: nextTheme });
  };

  const handleChangePersona = (persona: PersonaId): void => {
    runViewTransition(() => {
      updatePrefs({ persona });
    }, 'main-content');
    scrollToTop();
  };

  const handleChangeTab = (activeTab: AppTabId): void => {
    runViewTransition(() => {
      updatePrefs({ activeTab });
    }, 'main-content');
    scrollToTop();
  };

  const handleStartFeedback = (): void => {
    setSurveyOpen(false);
    setFeedbackMode((prev) => (prev === 'selecting' ? 'idle' : 'selecting'));
  };

  const handleOpenFeedbackMode = (mode: FeedbackWidgetMode): void => {
    setSurveyOpen(false);
    setFeedbackMode(mode);
  };

  const handleOpenSurvey = (): void => {
    setFeedbackMode('idle');
    setSurveyOpen(true);
  };

  const handleSurveySubmitted = (record: SubmittedSurveyRecord): void => {
    setSurveyHistory(saveSurveyRecord(record));
  };

  const handleRecordSubmitted = (record: SubmittedFeedbackRecord): void => {
    setFeedbackHistory(saveFeedbackRecord(record));
  };

  const handleClearFeedbackHistory = (): void => {
    clearFeedbackHistory();
    setFeedbackHistory([]);
  };

  return (
    <div
      className={`proto-root ${feedbackMode === 'selecting' ? 'proto-root--selecting' : ''}`.trim()}
      data-accent={uiCustomization.accentTheme}
      data-density={uiCustomization.uiDensity}
    >
      <a href="#main-content" className="proto-skip-link">
        Aller au contenu principal
      </a>
      <PrototypeToolbar
        viewMode={effectiveViewMode}
        viewportMode={prefs.viewportMode}
        theme={prefs.theme}
        persona={effectivePersona}
        feedbackActive={feedbackMode !== 'idle'}
        surveyOpen={surveyOpen}
        standaloneAdmin={standaloneAdmin}
        onChangeViewMode={handleChangeViewMode}
        onChangeViewportMode={handleChangeViewportMode}
        onToggleTheme={handleToggleTheme}
        onChangePersona={handleChangePersona}
        onStartFeedback={handleStartFeedback}
        onOpenSurvey={handleOpenSurvey}
        onExitStandaloneAdmin={handleExitStandaloneAdmin}
      />

      {!standaloneAdmin ? (
        <Suspense fallback={null}>
          {feedbackMode !== 'idle' ? (
            <FeedbackWidget
              mode={feedbackMode}
              onChangeMode={setFeedbackMode}
              contextMeta={{
                fallbackScreen: resolveFallbackScreen(effectivePrefs),
                viewportMode: prefs.viewportMode,
                theme: prefs.theme,
                persona: effectivePersona,
                appVersion: FEEDBACK_APP_VERSION,
              }}
              history={feedbackHistory}
              onRecordSubmitted={handleRecordSubmitted}
              onClearHistory={handleClearFeedbackHistory}
            />
          ) : null}

          {surveyOpen ? (
            <PrototypeSurveyModal
              open={surveyOpen}
              defaultDevice={prefs.viewportMode === 'mobile' ? 'smartphone' : 'desktop'}
              history={surveyHistory}
              onClose={() => setSurveyOpen(false)}
              onRecordSubmitted={handleSurveySubmitted}
            />
          ) : null}
        </Suspense>
      ) : null}

      {effectiveViewMode === 'landing' ? (
        <ShowcaseLanding onOpenApp={handleOpenApp} />
      ) : (
        <AppShell
          viewportMode={standaloneAdmin ? 'desktop' : prefs.viewportMode}
          persona={effectivePersona}
          activeTab={prefs.activeTab}
          feedbackCount={feedbackHistory.length}
          store={store}
          uiCustomization={uiCustomization}
          onChangeUiCustomization={setUiCustomization}
          onUpdateStore={handleUpdateStore}
          onChangeTab={handleChangeTab}
          onSwitchPersona={handleChangePersona}
          onOpenFeedback={handleOpenFeedbackMode}
          onResetDemo={handleResetDemo}
        />
      )}
    </div>
  );
}

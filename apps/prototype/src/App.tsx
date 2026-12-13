import { lazy, Suspense, useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { AppShell } from './components/AppShell';
import type { AuthModalMode } from './components/AuthFlowModal';
import type { LegalDocTabId } from './components/LegalDocsModal';
import { PrototypeToolbar } from './components/PrototypeToolbar';
import { ShowcaseLanding } from './components/ShowcaseLanding';
import { UndoToast } from './components/UndoToast';
import { runViewTransition } from './utils/view-transition';

const AuthFlowModal = lazy(() =>
  import('./components/AuthFlowModal').then((m) => ({ default: m.AuthFlowModal })),
);
const LegalDocsModal = lazy(() =>
  import('./components/LegalDocsModal').then((m) => ({ default: m.LegalDocsModal })),
);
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
  signInDemo,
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
      : prefs.activeTab === 'goals'
        ? 2
        : prefs.activeTab === 'circle'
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
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode | null>(null);
  const [legalDocTab, setLegalDocTab] = useState<LegalDocTabId | null>(null);
  const [store, setStore] = useState<PrototypeStoreState>(() => loadPrototypeStore());
  const undoIdRef = useRef(0);
  const [undoState, setUndoState] = useState<{
    id: number;
    message: string;
    previousStore: PrototypeStoreState;
  } | null>(null);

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
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', prefs.theme === 'dark' ? '#0f0e14' : '#f7f6f3');
    }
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

  const handleUpdateStore = (next: PrototypeStoreState, undoMessage?: string): void => {
    if (undoMessage) {
      undoIdRef.current += 1;
      setUndoState({
        id: undoIdRef.current,
        message: undoMessage,
        previousStore: store,
      });
    } else {
      setUndoState(null);
    }
    setStore(next);
    savePrototypeStore(next);
  };

  const handleUndo = (): void => {
    if (!undoState) return;
    setStore(undoState.previousStore);
    savePrototypeStore(undoState.previousStore);
    setUndoState(null);
  };

  const handleDismissUndo = useCallback((): void => {
    setUndoState(null);
  }, []);

  const handleResetDemo = (): void => {
    const fresh = createInitialPrototypeStore();
    setStore(fresh);
    savePrototypeStore(fresh);
    setUndoState(null);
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
    if (store.authDemo.status !== 'signed_in' && persona !== 'admin') {
      handleUpdateStore(signInDemo(store, store.authDemo.email));
    }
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

  const handleSignedIn = (email: string): void => {
    handleUpdateStore(signInDemo(store, email));
    handleOpenApp();
  };

  const handleSignedUp = (payload: {
    firstName: string;
    lastName: string;
    email: string;
  }): void => {
    const signed = signInDemo(store, payload.email);
    const cleanHandle = `${
      payload.firstName
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .replace(/[^a-z0-9]/g, '') || 'membre'
    }.${
      payload.lastName
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 1) || 'm'
    }`;
    handleUpdateStore({
      ...signed,
      goals: signed.goals.filter((g) => g.personaId !== 'new_user'),
      routineSlots: signed.routineSlots.filter((r) => r.personaId !== 'new_user'),
      sessions: signed.sessions.filter((s) => s.personaId !== 'new_user'),
      bodyMetrics: {
        ...signed.bodyMetrics,
        new_user: { showPrivateMetrics: false, weightKg: [], waistCm: [] },
      },
      profileOverrides: {
        ...signed.profileOverrides,
        new_user: {
          ...signed.profileOverrides.new_user,
          firstName: payload.firstName,
          lastName: payload.lastName,
          handle: cleanHandle,
        },
      },
      onboardingDemo: {
        ...signed.onboardingDemo,
        firstName: payload.firstName,
        lastName: payload.lastName,
        completed: false,
      },
    });
    runViewTransition(() => {
      updatePrefs({ viewMode: 'app', persona: 'new_user', activeTab: 'today' });
    }, 'main-content');
    scrollToTop();
  };

  const handleContinueDemoAxel = (): void => {
    handleUpdateStore(signInDemo(store, store.authDemo.email));
    runViewTransition(() => {
      updatePrefs({ viewMode: 'app', persona: 'axel' });
    }, 'main-content');
    scrollToTop();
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
        feedbackCount={feedbackHistory.length}
        surveyOpen={surveyOpen}
        standaloneAdmin={standaloneAdmin}
        onChangeViewMode={handleChangeViewMode}
        onChangeViewportMode={handleChangeViewportMode}
        onToggleTheme={handleToggleTheme}
        onChangePersona={handleChangePersona}
        onStartFeedback={handleStartFeedback}
        onOpenFeedbackHistory={() => handleOpenFeedbackMode('history')}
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

          {authModalMode !== null ? (
            <AuthFlowModal
              open
              mode={authModalMode}
              defaultEmail={store.authDemo.email || 'camille.demo@exemple.fr'}
              onChangeMode={setAuthModalMode}
              onClose={() => setAuthModalMode(null)}
              onSignedIn={handleSignedIn}
              onSignedUp={handleSignedUp}
              onPasswordChanged={() =>
                handleUpdateStore({
                  ...store,
                  authDemo: {
                    ...store.authDemo,
                    lastPasswordChangedAt: new Date().toISOString(),
                  },
                })
              }
              onContinueDemoAxel={handleContinueDemoAxel}
              onOpenLegalDoc={(doc) => {
                setAuthModalMode(null);
                setLegalDocTab(doc);
              }}
            />
          ) : null}

          {legalDocTab !== null ? (
            <LegalDocsModal
              open
              activeDoc={legalDocTab}
              onChangeDoc={setLegalDocTab}
              onClose={() => setLegalDocTab(null)}
              onStartBugFeedback={() => setFeedbackMode('selecting')}
            />
          ) : null}
        </Suspense>
      ) : null}

      {effectiveViewMode === 'landing' ? (
        <ShowcaseLanding
          onOpenApp={handleOpenApp}
          onOpenAuth={(mode) => setAuthModalMode(mode)}
          onOpenLegalDoc={(doc) => setLegalDocTab(doc)}
        />
      ) : (
        <AppShell
          viewportMode={standaloneAdmin ? 'desktop' : prefs.viewportMode}
          persona={effectivePersona}
          activeTab={prefs.activeTab}
          theme={prefs.theme}
          feedbackCount={feedbackHistory.length}
          store={store}
          uiCustomization={uiCustomization}
          onChangeUiCustomization={setUiCustomization}
          onUpdateStore={handleUpdateStore}
          onChangeTab={handleChangeTab}
          onSwitchPersona={handleChangePersona}
          onToggleTheme={handleToggleTheme}
          onOpenFeedback={handleOpenFeedbackMode}
          onOpenAuth={(mode) => setAuthModalMode(mode)}
          onOpenLegalDoc={(doc) => setLegalDocTab(doc)}
          onResetDemo={handleResetDemo}
        />
      )}

      <UndoToast
        toast={undoState ? { id: undoState.id, message: undoState.message } : null}
        onUndo={handleUndo}
        onDismiss={handleDismissUndo}
      />
    </div>
  );
}

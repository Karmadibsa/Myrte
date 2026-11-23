import { useEffect, useState, type JSX } from 'react';
import { AppShell } from './components/AppShell';
import { PrototypeToolbar } from './components/PrototypeToolbar';
import { ShowcaseLanding } from './components/ShowcaseLanding';
import { FeedbackWidget } from './feedback/FeedbackWidget';
import { runViewTransition } from './utils/view-transition';
import { PrototypeSurveyModal } from './feedback/PrototypeSurveyModal';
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
  getAppTabInfo,
  loadPrototypePrefs,
  savePrototypePrefs,
  type AppTabId,
  type PersonaId,
  type PrototypePrefs,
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

export function App(): JSX.Element {
  const [prefs, setPrefs] = useState<PrototypePrefs>(() =>
    loadPrototypePrefs(undefined, typeof window !== 'undefined' ? window.innerWidth : undefined),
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
    document.documentElement.setAttribute('data-theme', prefs.theme);
    savePrototypePrefs(prefs);
  }, [prefs]);

  const handleUpdateStore = (next: PrototypeStoreState): void => {
    setStore(next);
    savePrototypeStore(next);
  };

  const handleResetDemo = (): void => {
    const fresh = createInitialPrototypeStore();
    setStore(fresh);
    savePrototypeStore(fresh);
  };

  const updatePrefs = (patch: Partial<PrototypePrefs>): void => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  };

  const handleOpenApp = (viewport?: ViewportMode): void => {
    runViewTransition(() => {
      updatePrefs({
        viewMode: 'app',
        ...(viewport ? { viewportMode: viewport } : {}),
      });
    }, 'main-content');
  };

  const handleChangeViewMode = (viewMode: ViewMode): void => {
    runViewTransition(() => {
      updatePrefs({ viewMode });
    }, 'main-content');
  };

  const handleChangeViewportMode = (viewportMode: ViewportMode): void => {
    runViewTransition(() => {
      updatePrefs({ viewportMode });
    });
  };

  const handleToggleTheme = (): void => {
    updatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' });
  };

  const handleChangePersona = (persona: PersonaId): void => {
    runViewTransition(() => {
      updatePrefs({ persona });
    }, 'main-content');
  };

  const handleChangeTab = (activeTab: AppTabId): void => {
    runViewTransition(() => {
      updatePrefs({ activeTab });
    }, 'main-content');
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
      data-theme={prefs.theme}
    >
      <a href="#main-content" className="proto-skip-link">
        Aller au contenu principal
      </a>
      <PrototypeToolbar
        viewMode={prefs.viewMode}
        viewportMode={prefs.viewportMode}
        theme={prefs.theme}
        persona={prefs.persona}
        feedbackActive={feedbackMode !== 'idle'}
        surveyOpen={surveyOpen}
        onChangeViewMode={handleChangeViewMode}
        onChangeViewportMode={handleChangeViewportMode}
        onToggleTheme={handleToggleTheme}
        onChangePersona={handleChangePersona}
        onStartFeedback={handleStartFeedback}
        onOpenSurvey={handleOpenSurvey}
      />

      <FeedbackWidget
        mode={feedbackMode}
        onChangeMode={setFeedbackMode}
        contextMeta={{
          fallbackScreen: resolveFallbackScreen(prefs),
          viewportMode: prefs.viewportMode,
          theme: prefs.theme,
          persona: prefs.persona,
          appVersion: FEEDBACK_APP_VERSION,
        }}
        history={feedbackHistory}
        onRecordSubmitted={handleRecordSubmitted}
        onClearHistory={handleClearFeedbackHistory}
      />

      <PrototypeSurveyModal
        open={surveyOpen}
        defaultDevice={prefs.viewportMode === 'mobile' ? 'smartphone' : 'desktop'}
        history={surveyHistory}
        onClose={() => setSurveyOpen(false)}
        onRecordSubmitted={handleSurveySubmitted}
      />

      {prefs.viewMode === 'landing' ? (
        <ShowcaseLanding onOpenApp={handleOpenApp} onOpenSurvey={handleOpenSurvey} />
      ) : (
        <AppShell
          viewportMode={prefs.viewportMode}
          persona={prefs.persona}
          activeTab={prefs.activeTab}
          feedbackCount={feedbackHistory.length}
          surveyCount={surveyHistory.length}
          store={store}
          onUpdateStore={handleUpdateStore}
          onChangeTab={handleChangeTab}
          onSwitchPersona={handleChangePersona}
          onOpenFeedback={handleOpenFeedbackMode}
          onOpenSurvey={handleOpenSurvey}
          onResetDemo={handleResetDemo}
        />
      )}
    </div>
  );
}

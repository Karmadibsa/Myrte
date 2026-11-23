import { useEffect, useState, type JSX } from 'react';
import { Button, Card, CrosshairIcon, StatusBadge, XIcon } from '@myrte/ui';
import { AppShell } from './components/AppShell';
import { PrototypeToolbar } from './components/PrototypeToolbar';
import { ShowcaseLanding } from './components/ShowcaseLanding';
import {
  loadPrototypePrefs,
  savePrototypePrefs,
  type AppTabId,
  type PersonaId,
  type PrototypePrefs,
  type ViewMode,
  type ViewportMode,
} from './state/prototype-state';

export function App(): JSX.Element {
  const [prefs, setPrefs] = useState<PrototypePrefs>(() =>
    loadPrototypePrefs(undefined, typeof window !== 'undefined' ? window.innerWidth : undefined),
  );
  const [feedbackNoticeOpen, setFeedbackNoticeOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    savePrototypePrefs(prefs);
  }, [prefs]);

  const updatePrefs = (patch: Partial<PrototypePrefs>): void => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  };

  const handleOpenApp = (viewport?: ViewportMode): void => {
    updatePrefs({
      viewMode: 'app',
      ...(viewport ? { viewportMode: viewport } : {}),
    });
  };

  const handleChangeViewMode = (viewMode: ViewMode): void => {
    updatePrefs({ viewMode });
  };

  const handleChangeViewportMode = (viewportMode: ViewportMode): void => {
    updatePrefs({ viewportMode });
  };

  const handleToggleTheme = (): void => {
    updatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' });
  };

  const handleChangePersona = (persona: PersonaId): void => {
    updatePrefs({ persona });
  };

  const handleChangeTab = (activeTab: AppTabId): void => {
    updatePrefs({ activeTab });
  };

  return (
    <div className="proto-root" data-theme={prefs.theme}>
      <PrototypeToolbar
        viewMode={prefs.viewMode}
        viewportMode={prefs.viewportMode}
        theme={prefs.theme}
        persona={prefs.persona}
        feedbackNoticeOpen={feedbackNoticeOpen}
        onChangeViewMode={handleChangeViewMode}
        onChangeViewportMode={handleChangeViewportMode}
        onToggleTheme={handleToggleTheme}
        onChangePersona={handleChangePersona}
        onToggleFeedbackNotice={() => setFeedbackNoticeOpen((open) => !open)}
      />

      {feedbackNoticeOpen ? (
        <div className="proto-feedback-banner-wrap" role="status" aria-live="polite">
          <Card padding="sm" variant="highlight" className="proto-feedback-banner">
            <div className="proto-inline-between">
              <div className="proto-inline-label">
                <StatusBadge tone="brand" icon={<CrosshairIcon size={13} />}>
                  Session 2 · Issue #31
                </StatusBadge>
                <span className="proto-card-text">
                  Le sélecteur visuel d’élément « Bug ou idée ? » est prêt dans le shell et son
                  formulaire Netlify Forms est déclaré dans index.html ; son interactivité complète
                  sera livrée dès la Session 2.
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                icon={<XIcon size={16} />}
                aria-label="Fermer l’information sur le module Bug ou idée"
                onClick={() => setFeedbackNoticeOpen(false)}
              >
                Fermer
              </Button>
            </div>
          </Card>
        </div>
      ) : null}

      {prefs.viewMode === 'landing' ? (
        <ShowcaseLanding onOpenApp={handleOpenApp} />
      ) : (
        <AppShell
          viewportMode={prefs.viewportMode}
          persona={prefs.persona}
          activeTab={prefs.activeTab}
          onChangeTab={handleChangeTab}
          onSwitchPersona={handleChangePersona}
        />
      )}
    </div>
  );
}

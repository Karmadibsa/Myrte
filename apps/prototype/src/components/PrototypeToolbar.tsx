import type { JSX } from 'react';
import {
  Button,
  CrosshairIcon,
  MessageSquareIcon,
  MonitorIcon,
  MoonIcon,
  MyrteLogoMark,
  SmartphoneIcon,
  SunIcon,
} from '@myrte/ui';
import {
  PUBLIC_PERSONAS,
  type PersonaId,
  type ThemeMode,
  type ViewMode,
  type ViewportMode,
} from '../state/prototype-state';

export interface PrototypeToolbarProps {
  viewMode: ViewMode;
  viewportMode: ViewportMode;
  theme: ThemeMode;
  persona: PersonaId;
  feedbackActive: boolean;
  surveyOpen: boolean;
  standaloneAdmin?: boolean;
  onChangeViewMode: (next: ViewMode) => void;
  onChangeViewportMode: (next: ViewportMode) => void;
  onToggleTheme: () => void;
  onChangePersona: (next: PersonaId) => void;
  onStartFeedback: () => void;
  onOpenSurvey: () => void;
  onExitStandaloneAdmin?: () => void;
}

export function PrototypeToolbar({
  viewMode,
  viewportMode,
  theme,
  persona,
  feedbackActive,
  surveyOpen,
  standaloneAdmin = false,
  onChangeViewMode,
  onChangeViewportMode,
  onToggleTheme,
  onChangePersona,
  onStartFeedback,
  onOpenSurvey,
  onExitStandaloneAdmin,
}: PrototypeToolbarProps): JSX.Element {
  if (standaloneAdmin) {
    return (
      <header className="proto-toolbar" aria-label="Maquette chercheur locale Myrte">
        <div className="proto-toolbar__inner">
          <div className="proto-toolbar__group">
            <div className="proto-toolbar__brand">
              <MyrteLogoMark size={22} />
              <span className="proto-toolbar__title">Myrte Chercheur (local)</span>
            </div>
            <span className="proto-admin-pill">Accès isolé ?admin=1</span>
          </div>

          <div className="proto-toolbar__group proto-toolbar__group--controls">
            <button
              type="button"
              className="proto-icon-btn proto-icon-btn--quiet"
              aria-label={theme === 'light' ? 'Activer le thème sombre' : 'Activer le thème clair'}
              title={theme === 'light' ? 'Thème sombre' : 'Thème clair'}
              onClick={onToggleTheme}
            >
              {theme === 'light' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
            </button>
            <Button variant="secondary" size="sm" onClick={() => onExitStandaloneAdmin?.()}>
              Retour maquette publique
            </Button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="proto-toolbar" aria-label="Barre de contrôle du prototype Myrte">
      <div className="proto-toolbar__inner">
        <div className="proto-toolbar__group">
          <div className="proto-toolbar__brand">
            <MyrteLogoMark size={22} />
            <span className="proto-toolbar__title">Myrte</span>
          </div>

          <nav className="proto-nav-links" aria-label="Mode de présentation">
            <button
              type="button"
              className={`proto-nav-link ${viewMode === 'landing' ? 'proto-nav-link--active' : ''}`.trim()}
              aria-current={viewMode === 'landing' ? 'page' : undefined}
              onClick={() => onChangeViewMode('landing')}
            >
              Vitrine
            </button>
            <button
              type="button"
              className={`proto-nav-link ${viewMode === 'app' ? 'proto-nav-link--active' : ''}`.trim()}
              aria-current={viewMode === 'app' ? 'page' : undefined}
              onClick={() => onChangeViewMode('app')}
            >
              Application
            </button>
          </nav>
        </div>

        {viewMode === 'app' ? (
          <div className="proto-toolbar__group proto-toolbar__group--center">
            <div
              className="proto-toolbar-toggle proto-desktop-only"
              role="group"
              aria-label="Simulateur d'écran"
            >
              <button
                type="button"
                className={`proto-toolbar-toggle__btn ${viewportMode === 'desktop' ? 'proto-toolbar-toggle__btn--active' : ''}`.trim()}
                aria-pressed={viewportMode === 'desktop'}
                onClick={() => onChangeViewportMode('desktop')}
              >
                <MonitorIcon size={14} />
                <span>PC</span>
              </button>
              <button
                type="button"
                className={`proto-toolbar-toggle__btn ${viewportMode === 'mobile' ? 'proto-toolbar-toggle__btn--active' : ''}`.trim()}
                aria-pressed={viewportMode === 'mobile'}
                onClick={() => onChangeViewportMode('mobile')}
              >
                <SmartphoneIcon size={14} />
                <span>Mobile</span>
              </button>
            </div>

            <select
              id="proto-persona-select"
              aria-label="Choisir un profil de démonstration"
              className="proto-select"
              value={persona}
              onChange={(e) => onChangePersona(e.target.value as PersonaId)}
            >
              {PUBLIC_PERSONAS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.shortLabel}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="proto-toolbar__group proto-toolbar__group--controls">
          <button
            type="button"
            className="proto-icon-btn proto-icon-btn--quiet"
            aria-label={theme === 'light' ? 'Activer le thème sombre' : 'Activer le thème clair'}
            title={theme === 'light' ? 'Thème sombre' : 'Thème clair'}
            onClick={onToggleTheme}
          >
            {theme === 'light' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
          </button>

          <Button
            variant={feedbackActive ? 'primary' : 'ghost'}
            size="sm"
            icon={<CrosshairIcon size={14} />}
            aria-pressed={feedbackActive}
            data-myrte-feedback-ui="true"
            onClick={onStartFeedback}
          >
            Bug / Idée
          </Button>
          <Button
            variant={surveyOpen ? 'primary' : 'ghost'}
            size="sm"
            icon={<MessageSquareIcon size={14} />}
            aria-pressed={surveyOpen}
            aria-label="Donner mon avis (3 min)"
            data-myrte-feedback-ui="true"
            onClick={onOpenSurvey}
          >
            Avis
          </Button>
        </div>
      </div>
    </header>
  );
}

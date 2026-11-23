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
  PERSONAS,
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
  onChangeViewMode: (next: ViewMode) => void;
  onChangeViewportMode: (next: ViewportMode) => void;
  onToggleTheme: () => void;
  onChangePersona: (next: PersonaId) => void;
  onStartFeedback: () => void;
  onOpenSurvey: () => void;
}

export function PrototypeToolbar({
  viewMode,
  viewportMode,
  theme,
  persona,
  feedbackActive,
  surveyOpen,
  onChangeViewMode,
  onChangeViewportMode,
  onToggleTheme,
  onChangePersona,
  onStartFeedback,
  onOpenSurvey,
}: PrototypeToolbarProps): JSX.Element {
  return (
    <header className="proto-toolbar" aria-label="Barre de contrôle du prototype Myrte">
      <div className="proto-toolbar__inner">
        <div className="proto-toolbar__group">
          <div className="proto-toolbar__brand">
            <MyrteLogoMark size={22} />
            <span className="proto-toolbar__title">Myrte</span>
          </div>

          <div className="proto-segment" role="group" aria-label="Mode de présentation">
            <button
              type="button"
              className={`proto-segment__btn ${viewMode === 'landing' ? 'proto-segment__btn--active' : ''}`.trim()}
              aria-pressed={viewMode === 'landing'}
              onClick={() => onChangeViewMode('landing')}
            >
              Vitrine
            </button>
            <button
              type="button"
              className={`proto-segment__btn ${viewMode === 'app' ? 'proto-segment__btn--active' : ''}`.trim()}
              aria-pressed={viewMode === 'app'}
              onClick={() => onChangeViewMode('app')}
            >
              Application
            </button>
          </div>
        </div>

        {viewMode === 'app' ? (
          <div className="proto-toolbar__group proto-toolbar__group--center">
            <div
              className="proto-segment proto-desktop-only"
              role="group"
              aria-label="Simulateur d'écran"
            >
              <button
                type="button"
                className={`proto-segment__btn ${viewportMode === 'desktop' ? 'proto-segment__btn--active' : ''}`.trim()}
                aria-pressed={viewportMode === 'desktop'}
                onClick={() => onChangeViewportMode('desktop')}
              >
                <MonitorIcon size={14} />
                <span>PC</span>
              </button>
              <button
                type="button"
                className={`proto-segment__btn ${viewportMode === 'mobile' ? 'proto-segment__btn--active' : ''}`.trim()}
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
              {PERSONAS.map((item) => (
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
            className="proto-icon-btn"
            aria-label={theme === 'light' ? 'Activer le thème sombre' : 'Activer le thème clair'}
            title={theme === 'light' ? 'Thème sombre' : 'Thème clair'}
            onClick={onToggleTheme}
          >
            {theme === 'light' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
          </button>

          <Button
            variant={feedbackActive ? 'primary' : 'secondary'}
            size="sm"
            icon={<CrosshairIcon size={14} />}
            aria-pressed={feedbackActive}
            data-myrte-feedback-ui="true"
            onClick={onStartFeedback}
          >
            Bug / Idée
          </Button>
          <Button
            variant={surveyOpen ? 'primary' : 'secondary'}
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

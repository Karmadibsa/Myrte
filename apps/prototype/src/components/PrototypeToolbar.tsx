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
            <MyrteLogoMark size={26} />
            <span className="proto-toolbar__title">Myrte</span>
            <span className="proto-toolbar__tag">Prototype V2</span>
          </div>

          <div className="proto-segment" role="group" aria-label="Mode de présentation">
            <button
              type="button"
              className={`proto-segment__btn ${viewMode === 'landing' ? 'proto-segment__btn--active' : ''}`.trim()}
              aria-pressed={viewMode === 'landing'}
              onClick={() => onChangeViewMode('landing')}
            >
              Site Vitrine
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

        <div className="proto-toolbar__group proto-toolbar__group--controls">
          {viewMode === 'app' ? (
            <>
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
                  <MonitorIcon size={15} />
                  <span>Vue PC</span>
                </button>
                <button
                  type="button"
                  className={`proto-segment__btn ${viewportMode === 'mobile' ? 'proto-segment__btn--active' : ''}`.trim()}
                  aria-pressed={viewportMode === 'mobile'}
                  onClick={() => onChangeViewportMode('mobile')}
                >
                  <SmartphoneIcon size={15} />
                  <span>Vue Mobile</span>
                </button>
              </div>

              <div className="proto-persona-wrap">
                <label htmlFor="proto-persona-select" className="proto-persona-label">
                  Profil :
                </label>
                <select
                  id="proto-persona-select"
                  className="proto-select"
                  value={persona}
                  onChange={(e) => onChangePersona(e.target.value as PersonaId)}
                >
                  {PERSONAS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : null}

          <Button
            variant="secondary"
            size="sm"
            icon={theme === 'light' ? <MoonIcon size={15} /> : <SunIcon size={15} />}
            aria-label={theme === 'light' ? 'Activer le thème sombre' : 'Activer le thème clair'}
            onClick={onToggleTheme}
          >
            {theme === 'light' ? 'Sombre' : 'Clair'}
          </Button>

          <Button
            variant={feedbackActive ? 'primary' : 'secondary'}
            size="sm"
            icon={<CrosshairIcon size={15} />}
            aria-pressed={feedbackActive}
            data-myrte-feedback-ui="true"
            onClick={onStartFeedback}
          >
            Bug ou idée ?
          </Button>
          <Button
            variant={surveyOpen ? 'primary' : 'secondary'}
            size="sm"
            icon={<MessageSquareIcon size={15} />}
            aria-pressed={surveyOpen}
            data-myrte-feedback-ui="true"
            onClick={onOpenSurvey}
          >
            Donner mon avis
          </Button>
        </div>
      </div>
    </header>
  );
}

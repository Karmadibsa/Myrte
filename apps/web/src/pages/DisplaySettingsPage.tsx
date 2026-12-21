import { setThemePreference, useThemePreference, type ThemePreference } from '../app/useWebTheme';

const OPTIONS: readonly { id: ThemePreference; label: string; hint: string }[] = [
  {
    id: 'system',
    label: 'Comme mon appareil',
    hint: 'Suit le réglage de votre téléphone ou ordinateur.',
  },
  { id: 'light', label: 'Clair', hint: 'Toujours clair.' },
  { id: 'dark', label: 'Sombre', hint: 'Toujours sombre.' },
];

export function DisplaySettingsPage() {
  const preference = useThemePreference();
  return (
    <section className="ak-page ak-settings" aria-labelledby="display-title">
      <header className="ak-head">
        <h1 id="display-title" className="h1">
          Affichage
        </h1>
        <p id="display-theme-label">Le thème de Myrte, gardé sur cet appareil.</p>
      </header>
      <div className="ak-themes" role="radiogroup" aria-labelledby="display-theme-label">
        {OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={preference === option.id}
            className="ak-theme"
            onClick={() => setThemePreference(option.id)}
          >
            <span className="ak-theme-view" data-theme-view={option.id} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              <strong>{option.label}</strong>
              <small>{option.hint}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

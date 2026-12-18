import { setThemePreference, useThemePreference, type ThemePreference } from '../app/useWebTheme';

const OPTIONS: readonly { id: ThemePreference; label: string; hint: string }[] = [
  {
    id: 'system',
    label: 'Comme mon appareil',
    hint: 'Clair le jour, sombre le soir si votre appareil le fait.',
  },
  { id: 'light', label: 'Clair', hint: 'Toujours clair.' },
  { id: 'dark', label: 'Sombre', hint: 'Toujours sombre.' },
];

export function DisplaySettingsPage() {
  const preference = useThemePreference();
  return (
    <section aria-labelledby="display-title">
      <h1 id="display-title">Affichage</h1>
      <p id="display-theme-label">
        <strong>Thème</strong> · gardé sur cet appareil.
      </p>
      <div className="q-choices" role="radiogroup" aria-labelledby="display-theme-label">
        {OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={preference === option.id}
            className="q-choice"
            onClick={() => setThemePreference(option.id)}
          >
            <span>
              <strong>{option.label}</strong>
              <br />
              <small>{option.hint}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

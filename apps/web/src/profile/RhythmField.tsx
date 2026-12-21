/** Nombre de séances par semaine (0 à 21), au clavier ou au pouce. Vide tant que rien n'est choisi. */
export function RhythmField({
  name,
  label,
  hint,
  what,
  value,
  onChange,
}: {
  name: string;
  label: string;
  hint: string;
  /** Mot court pour nommer les deux boutons : « minimum », « habituel ». */
  what: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const number = value === '' ? null : Number(value);
  const move = (by: 1 | -1) => onChange(String(Math.min(21, Math.max(0, (number ?? 0) + by))));
  return (
    <div className="ak-rhythm">
      <label htmlFor={`rhythm-${name}`}>{label}</label>
      <p className="ak-fine" id={`rhythm-${name}-hint`}>
        {hint}
      </p>
      <div className="ak-rhythm-row">
        <button
          type="button"
          className="ak-rhythm-btn"
          aria-label={`Une séance de moins (${what})`}
          disabled={number === null || number <= 0}
          onClick={() => move(-1)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M6 12h12" />
          </svg>
        </button>
        <input
          id={`rhythm-${name}`}
          name={name}
          type="number"
          inputMode="numeric"
          min={0}
          max={21}
          required
          placeholder="–"
          aria-describedby={`rhythm-${name}-hint`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="ak-rhythm-btn"
          aria-label={`Une séance de plus (${what})`}
          disabled={number !== null && number >= 21}
          onClick={() => move(1)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M6 12h12M12 6v12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

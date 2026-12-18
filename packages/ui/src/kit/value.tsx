import { useId, type CSSProperties, type JSX } from 'react';
import { AnimatedNumber } from './motion';

/* Famille « Valeurs » du kit calme : curseur, pas à pas, interrupteur. */

const decimals = (n: number): number => {
  const s = String(n);
  const i = s.indexOf('.');
  return i < 0 ? 0 : s.length - i - 1;
};

const frNumber = (n: number): string =>
  Number.isInteger(n) ? String(n) : String(n).replace('.', ',');

/** Curseur de réponse : creux et non rempli tant que `value` est null, pour ne suggérer aucune réponse. */
export function RangeSlider({
  min,
  max,
  step = 1,
  value,
  onChange,
  label,
  lowLabel,
  highLabel,
  format = String,
  marks,
  showValue = true,
  start,
  emptyHint = 'Fais glisser ou touche un chiffre',
}: {
  min: number;
  max: number;
  step?: number;
  value: number | null;
  onChange: (v: number) => void;
  label: string;
  lowLabel?: string;
  highLabel?: string;
  format?: (v: number) => string;
  /** Chiffres touchables sous la piste (défaut : oui quand il y a 11 valeurs ou moins). */
  marks?: boolean;
  showValue?: boolean;
  /** Position de la poignée avant toute réponse (défaut : milieu). */
  start?: number;
  emptyHint?: string;
}): JSX.Element {
  const count = Math.round((max - min) / step) + 1;
  const withMarks = marks ?? count <= 11;
  const middle = min + Math.round((max - min) / 2 / step) * step;
  const position = value ?? start ?? middle;
  const at = max === min ? 0 : (position - min) / (max - min);
  const empty = value === null;
  const keep = (input: HTMLInputElement): void => onChange(Number(input.value));
  const style = { '--k-at': empty ? 0 : at, '--k-pos': at } as CSSProperties;

  return (
    <div className="k-range" data-empty={empty} style={style}>
      {showValue ? (
        <div className="k-range-value" aria-hidden="true">
          {empty ? <small>{emptyHint}</small> : <AnimatedNumber value={value} format={format} />}
        </div>
      ) : null}
      <input
        className="k-range-input"
        type="range"
        min={min}
        max={max}
        step={step}
        value={position}
        aria-label={label}
        aria-valuetext={empty ? 'Pas encore de réponse' : format(value)}
        onChange={(event) => keep(event.currentTarget)}
        onPointerUp={(event) => keep(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            keep(event.currentTarget);
          }
        }}
      />
      {withMarks ? (
        <div className="k-range-marks" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => {
            const n = Math.round((min + i * step) * 1e6) / 1e6;
            return (
              <button
                key={n}
                type="button"
                tabIndex={-1}
                data-on={value === n}
                style={{ '--k-mark': count === 1 ? 0 : i / (count - 1) } as CSSProperties}
                onClick={() => onChange(n)}
              >
                {n}
              </button>
            );
          })}
        </div>
      ) : null}
      {lowLabel || highLabel ? (
        <p className="k-range-ends">
          <span>{lowLabel}</span>
          <span>{highLabel}</span>
        </p>
      ) : null}
    </div>
  );
}

/** Pas à pas : valeur à gauche, bloc − | + à droite, désactivé aux bornes. */
export function NumberStepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  unit,
  format = frNumber,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  label: string;
  unit?: string;
  format?: (v: number) => string;
}): JSX.Element {
  const places = Math.max(decimals(step), decimals(value));
  const move = (dir: 1 | -1): void => {
    const next = Number((value + dir * step).toFixed(places));
    onChange(Math.min(max, Math.max(min, next)));
  };
  return (
    <div className="k-step" role="group" aria-label={label}>
      <output className="k-step-value" aria-live="polite">
        <AnimatedNumber value={value} format={format} />
        {unit ? <span className="k-step-unit"> {unit}</span> : null}
      </output>
      <div className="k-step-pad">
        <button
          type="button"
          aria-label={`Diminuer ${label}`}
          disabled={value <= min}
          onClick={() => move(-1)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 12h12" />
          </svg>
        </button>
        <button
          type="button"
          aria-label={`Augmenter ${label}`}
          disabled={value >= max}
          onClick={() => move(1)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 12h12M12 6v12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** Ligne de réglage avec interrupteur à droite ; toute la ligne est cliquable. */
export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}): JSX.Element {
  const hintId = useId();
  return (
    <button
      type="button"
      role="switch"
      className="k-toggle"
      aria-checked={checked}
      aria-describedby={hint ? hintId : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span className="k-toggle-text">
        <span className="k-toggle-label">{label}</span>
        {hint ? (
          <span className="k-toggle-hint" id={hintId}>
            {hint}
          </span>
        ) : null}
      </span>
      <span className="k-toggle-track" aria-hidden="true" />
    </button>
  );
}

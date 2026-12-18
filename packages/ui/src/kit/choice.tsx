/* Famille « Choix » du kit : liste à choix unique, liste à choix multiples, contrôle segmenté.
   Styles dans choice.css (classes k-, scopées sous .mv). */
import { useRef, type CSSProperties, type JSX, type KeyboardEvent, type ReactNode } from 'react';

export type ChoiceOption<T extends string> = {
  id: T;
  label: string;
  hint?: string;
  icon?: ReactNode;
};

type GroupLabel = { label: string; labelledBy?: string };

const groupLabelProps = ({ label, labelledBy }: GroupLabel) =>
  labelledBy ? { 'aria-labelledby': labelledBy } : { 'aria-label': label };

/* Coche dessinée ici (trait arrondi, hérite de la couleur du texte). */
const Check = ({ size = 20 }: { size?: number }): JSX.Element => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M4.5 10.5l3.6 3.6 7.4-8" />
  </svg>
);

/* Navigation au clavier d'un groupe radio : flèches, Home, End ; retourne l'index cible ou null. */
function targetIndex(key: string, current: number, count: number): number | null {
  switch (key) {
    case 'ArrowDown':
    case 'ArrowRight':
      return (current + 1) % count;
    case 'ArrowUp':
    case 'ArrowLeft':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

/** Choix unique : liste groupée façon réglages (1 colonne) ou tuiles (2 colonnes), flèches et coche. */
export function OptionList<T extends string>({
  label,
  labelledBy,
  options,
  value,
  onChange,
  columns = 1,
}: GroupLabel & {
  options: readonly ChoiceOption<T>[];
  value: T | null;
  onChange: (id: T) => void;
  columns?: 1 | 2;
}): JSX.Element {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = options.findIndex((o) => o.id === value);
  const tabbable = selected >= 0 ? selected : 0;

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const next = targetIndex(e.key, index, options.length);
    if (next === null) return;
    e.preventDefault();
    const opt = options[next];
    if (!opt) return;
    refs.current[next]?.focus();
    onChange(opt.id);
  };

  return (
    <div
      className={`k-optlist${columns === 2 ? ' k-optlist--grid' : ''}`}
      role="radiogroup"
      {...groupLabelProps({ label, ...(labelledBy ? { labelledBy } : {}) })}
    >
      {options.map((o, i) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={i === tabbable ? 0 : -1}
            className="k-opt"
            onClick={() => onChange(o.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {o.icon ? <span className="k-opt-icon">{o.icon}</span> : null}
            <span className="k-opt-text">
              <span className="k-opt-label">{o.label}</span>
              {o.hint ? <span className="k-opt-hint">{o.hint}</span> : null}
            </span>
            <span className="k-opt-check" aria-hidden="true">
              {on ? <Check /> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Choix multiples : rond de sélection à gauche ; `exclusive` désélectionne les autres options. */
export function OptionChecklist<T extends string>({
  label,
  labelledBy,
  options,
  value,
  onChange,
  exclusive,
  columns = 1,
}: GroupLabel & {
  options: readonly ChoiceOption<T>[];
  value: T[];
  onChange: (next: T[]) => void;
  exclusive?: T;
  columns?: 1 | 2;
}): JSX.Element {
  const toggle = (id: T): void => {
    const has = value.includes(id);
    if (has) {
      onChange(value.filter((v) => v !== id));
    } else if (id === exclusive) {
      onChange([id]);
    } else {
      onChange([...value.filter((v) => v !== exclusive), id]);
    }
  };

  return (
    <div
      className={`k-optlist k-optlist--multi${columns === 2 ? ' k-optlist--grid' : ''}`}
      role="group"
      {...groupLabelProps({ label, ...(labelledBy ? { labelledBy } : {}) })}
    >
      {options.map((o) => {
        const on = value.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            className="k-opt"
            onClick={() => toggle(o.id)}
          >
            <span className="k-opt-dot" aria-hidden="true">
              {on ? <Check size={16} /> : null}
            </span>
            {o.icon ? <span className="k-opt-icon">{o.icon}</span> : null}
            <span className="k-opt-text">
              <span className="k-opt-label">{o.label}</span>
              {o.hint ? <span className="k-opt-hint">{o.hint}</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Contrôle segmenté (2 à 4 options) : pouce qui glisse sous le libellé choisi. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'm',
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  size?: 'm' | 's';
}): JSX.Element {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  );

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number): void => {
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % options.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp')
      next = (i - 1 + options.length) % options.length;
    if (next === null) return;
    e.preventDefault();
    const opt = options[next];
    if (!opt) return;
    refs.current[next]?.focus();
    onChange(opt.id);
  };

  return (
    <div
      className={`k-seg k-seg--${size}`}
      role="radiogroup"
      aria-label={label}
      style={{ '--k-n': options.length, '--k-i': index } as CSSProperties}
    >
      <span className="k-seg-thumb" aria-hidden="true" />
      {options.map((o, i) => (
        <button
          key={o.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          tabIndex={i === index ? 0 : -1}
          className="k-seg-opt"
          onClick={() => onChange(o.id)}
          onKeyDown={(e) => onKeyDown(e, i)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

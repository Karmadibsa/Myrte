/* Composants du design system « Myrte en mouvement ».
   Ils ne portent aucune donnée métier : l'application les remplit. Styles dans myrte.css. */
import {
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type JSX,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { motion, usePresence } from './motion';

/* ---------- Signes du myrte ---------- */

export type MyrteLogoAnim = 'none' | 'enter' | 'planb' | 'orbit';
export type MyrteLogoVariant = 'color' | 'tile' | 'mono';

/** Logo Myrte (5C · Le Duo de Baies : baie Plan A, baie Plan B et feuille). */
export function MyrteFlower({
  size = 32,
  title,
  anim = 'none',
  variant = 'color',
}: {
  size?: number;
  title?: string;
  anim?: MyrteLogoAnim;
  variant?: MyrteLogoVariant;
}): JSX.Element {
  const fillA =
    variant === 'tile' ? '#ffffff' : variant === 'mono' ? 'currentColor' : 'var(--logo-a, #5a3ce0)';
  const fillB =
    variant === 'tile' ? '#d5cbfd' : variant === 'mono' ? 'currentColor' : 'var(--logo-b, #7d62ff)';
  const fillLeaf =
    variant === 'tile'
      ? '#7ae0ae'
      : variant === 'mono'
        ? 'currentColor'
        : 'var(--logo-leaf, #1f7a52)';

  const mark = (
    <>
      <circle className="berry-a" cx="11.2" cy="20.4" r="6.3" fill={fillA} />
      <circle className="berry-b" cx="23.4" cy="16.8" r="3.9" fill={fillB} />
      <path
        className="leaf"
        d="M13.2 10.6 C14.0 6.4 17.6 4.4 22.8 5.2 C21.8 9.2 18.2 11.2 13.2 10.6 Z"
        fill={fillLeaf}
      />
    </>
  );

  return (
    <svg
      className="mv-logo"
      data-anim={anim !== 'none' ? anim : undefined}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {variant === 'tile' ? (
        <>
          <rect x="0" y="0" width="32" height="32" rx="8.5" fill="var(--now, #5a3ce0)" />
          <g transform="translate(3.2 3.2) scale(0.8)">{mark}</g>
        </>
      ) : (
        mark
      )}
    </svg>
  );
}

/** Baie de myrte : le signe du Plan B, partout dans l'application. */
export function BerryIcon({
  size = 22,
  className = 'ic berry',
}: {
  size?: number;
  className?: string;
}): JSX.Element {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7.5 3 C9.6 4.6 10.8 6.8 11.2 9.6 M11.2 9.6 C13 7.6 15.6 7 17.8 7.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="9.4" cy="15.6" r="5" fill="currentColor" />
      <circle cx="17.2" cy="13.2" r="3.6" fill="currentColor" opacity=".55" />
      <circle cx="7.8" cy="13.9" r="1.2" fill="#fff" opacity=".55" />
    </svg>
  );
}

/** Feuille de myrte : repères, « Comprendre ». */
export function LeafIcon({
  size = 22,
  className = 'ic',
}: {
  size?: number;
  className?: string;
}): JSX.Element {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 19 C5 10 10 4.5 19 4.5 C19 13.5 13.5 19 5 19 Z" />
      <path d="M5 19 L13 11" />
    </svg>
  );
}

function Stroke({
  size,
  className,
  children,
}: {
  size: number;
  className: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
type P = { size?: number; className?: string };
export const RunIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <circle cx="14.5" cy="4.5" r="2" />
    <path d="M9 20 l2.5-5 3 2.5 V21 M6 11.5 l3.5-3 4 .5 2.5 3.5 3 1" />
    <path d="M11.5 15 l1.5-6" />
  </Stroke>
);
export const BatteryLowIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <rect x="3" y="7" width="16" height="10" rx="2.5" />
    <path d="M22 11 v2 M6.5 10.5 v3" />
  </Stroke>
);
export const UndoIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <path d="M9 14 L4 9 l5-5" />
    <path d="M4 9 h10.5 a5.5 5.5 0 0 1 0 11 H11" />
  </Stroke>
);
export const ShiftIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <path d="M3.5 10 h17 M8 3 v4 M16 3 v4 M10 15 h5 m-2-2 2 2-2 2" />
  </Stroke>
);
export const CheckIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <path d="M4.5 12.5 l5 5 10-11" />
  </Stroke>
);
export const PlusMoreIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <path d="M4 17 l6-6 4 4 6-7" />
    <path d="M15 8 h5 v5" />
  </Stroke>
);
export const MoonRestIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <path d="M20 14.5 A8 8 0 1 1 9.5 4 a6.5 6.5 0 0 0 10.5 10.5 Z" />
  </Stroke>
);
export const XCircleIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9 9 l6 6 M15 9 l-6 6" />
  </Stroke>
);
export const HomeTodayIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5 V12 l3 2" />
  </Stroke>
);
export const CircleNavIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <circle cx="9" cy="8" r="3.2" />
    <circle cx="17" cy="9.5" r="2.5" />
    <path d="M3.5 19 c.8-3.4 3-5 5.5-5 s4.7 1.6 5.5 5" />
    <path d="M15.5 14.2 c2.4-.4 4.3 1 5 4" />
  </Stroke>
);
export const TargetNavIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r=".8" fill="currentColor" />
  </Stroke>
);
export const BarsNavIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <path d="M5 20 V13 M12 20 V8 M19 20 V4" />
  </Stroke>
);
export const ProfileNavIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <circle cx="12" cy="8.5" r="3.8" />
    <path d="M4.5 20 c1-3.8 4-5.6 7.5-5.6 s6.5 1.8 7.5 5.6" />
  </Stroke>
);
export const FlagTaskIcon = ({ size = 22, className = 'ic' }: P): JSX.Element => (
  <Stroke size={size} className={className}>
    <path d="M5 21 V4 M5 4 h11 l-2 4 2 4 H5" />
  </Stroke>
);

/* ---------- Pastille d'état ---------- */

export type MarkState =
  'done' | 'planb' | 'adapted' | 'rest' | 'cancelled' | 'now' | 'planned' | 'off';

export function StatusMark({ state, label }: { state: MarkState; label?: string }): JSX.Element {
  if (state === 'off') return <span className="mark st-off" aria-hidden="true" />;
  const icon =
    state === 'done' ? (
      <CheckIcon />
    ) : state === 'planb' ? (
      <BerryIcon size={17} />
    ) : state === 'adapted' ? (
      <SlidersMini />
    ) : state === 'rest' ? (
      <MoonRestIcon />
    ) : state === 'cancelled' ? (
      <XMini />
    ) : null;
  return (
    <span
      className={`mark st-${state}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {icon}
    </span>
  );
}
const SlidersMini = (): JSX.Element => (
  <Stroke size={16} className="ic">
    <path d="M4 7 h10 M18 7 h2 M4 17 h4 M12 17 h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </Stroke>
);
const XMini = (): JSX.Element => (
  <Stroke size={16} className="ic">
    <path d="M7 7 l10 10 M17 7 L7 17" />
  </Stroke>
);

/* ---------- Anneau ---------- */

export function Ring({
  value,
  max,
  size = 120,
  label,
}: {
  value: number;
  max: number;
  size?: number;
  label: string;
}): JSX.Element {
  const R = 50;
  const L = 2 * Math.PI * R;
  const k = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <svg
      className="ring"
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={label}
    >
      <circle className="bg" cx="60" cy="60" r={R} strokeWidth="10" />
      <circle
        className="fg"
        cx="60"
        cy="60"
        r={R}
        strokeWidth="10"
        strokeDasharray={`${(L * k).toFixed(1)} ${L.toFixed(1)}`}
      />
      <text x="60" y="71" textAnchor="middle">
        {value}/{max}
      </text>
    </svg>
  );
}

/* ---------- Contrôle segmenté (flèches clavier, indicateur glissant) ---------- */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className = '',
}: {
  value: T;
  options: readonly { id: T; label: string; icon?: ReactNode }[];
  onChange: (id: T) => void;
  label: string;
  className?: string;
}): JSX.Element {
  const at = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  );
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End')
      return;
    e.preventDefault();
    const n = options.length;
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? n - 1
          : (at + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
    const opt = options[next];
    if (!opt) return;
    onChange(opt.id);
    refs.current[next]?.focus();
  };
  return (
    <div
      className={`seg ${className}`}
      role="tablist"
      aria-label={label}
      style={{ ['--n' as string]: options.length, ['--at' as string]: at }}
    >
      <span className="thumb" aria-hidden="true" />
      {options.map((o, i) => (
        <button
          key={o.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          aria-selected={o.id === value}
          tabIndex={o.id === value ? 0 : -1}
          onClick={() => onChange(o.id)}
          onKeyDown={onKey}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Interrupteur ---------- */

export function Switch({
  checked,
  onChange,
  title,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  hint?: string;
  disabled?: boolean;
}): JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="switch"
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span className="txt">
        <b>{title}</b>
        {hint ? <small>{hint}</small> : null}
      </span>
      <span className="knob" aria-hidden="true" />
    </button>
  );
}

/* ---------- Choix en pastilles ---------- */

export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  label,
  multiple = false,
}: {
  options: readonly { id: T; label: string; icon?: ReactNode }[];
  value: T | T[] | null;
  onChange: (next: T | T[] | null) => void;
  label: string;
  multiple?: boolean;
}): JSX.Element {
  const isOn = (id: T): boolean => (Array.isArray(value) ? value.includes(id) : value === id);
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className="chip"
          aria-pressed={isOn(o.id)}
          onClick={() => {
            if (multiple) {
              const arr = Array.isArray(value) ? value : [];
              onChange(arr.includes(o.id) ? arr.filter((x) => x !== o.id) : [...arr, o.id]);
            } else onChange(value === o.id ? null : o.id);
          }}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Échelle de notes (1 à 5, 1 à 10, -5 à +5) ---------- */

export function ScalePicker({
  min,
  max,
  value,
  onChange,
  label,
  lowLabel,
  highLabel,
}: {
  min: number;
  max: number;
  value: number | null;
  onChange: (v: number) => void;
  label: string;
  lowLabel?: string;
  highLabel?: string;
}): JSX.Element {
  const id = useId();
  const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <div>
      <div className="scale" role="radiogroup" aria-labelledby={id}>
        <span id={id} className="sr">
          {label}
        </span>
        {nums.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n}${n === min && lowLabel ? ` · ${lowLabel}` : ''}${n === max && highLabel ? ` · ${highLabel}` : ''}`}
            onClick={() => onChange(n)}
          >
            {n > 0 && min < 0 ? `+${n}` : n}
          </button>
        ))}
      </div>
      {lowLabel || highLabel ? (
        <p className="scale-ends" aria-hidden="true">
          <span>{lowLabel}</span>
          <span>{highLabel}</span>
        </p>
      ) : null}
    </div>
  );
}

/* ---------- Curseur (une réponse sur une échelle) ---------- */

/** Starts empty on purpose: a default position would suggest an answer.
 * Drag, tap a number, or use the arrow keys (Enter keeps the current position). */
export function ScaleSlider({
  min,
  max,
  step = 1,
  start,
  value,
  onChange,
  label,
  lowLabel,
  highLabel,
  ticks = true,
  compact = false,
  format = String,
  emptyHint = 'Faites glisser ou touchez un chiffre',
}: {
  min: number;
  max: number;
  step?: number;
  /** Position of the handle before any answer (default: middle). */
  start?: number;
  value: number | null;
  onChange: (v: number) => void;
  label: string;
  lowLabel?: string;
  highLabel?: string;
  ticks?: boolean;
  /** Several sliders on one screen: no big figure when the numbers below show it. */
  compact?: boolean;
  format?: (v: number) => string;
  emptyHint?: string;
}): JSX.Element {
  const middle = min + Math.round((max - min) / 2 / step) * step;
  const position = value ?? start ?? middle;
  const ratio = (position - min) / (max - min);
  const keep = (input: HTMLInputElement): void => onChange(Number(input.value));
  return (
    <div
      className={compact ? 'sld is-compact' : 'sld'}
      data-empty={value === null}
      style={{ '--sld-at': value === null ? 0 : ratio } as CSSProperties}
    >
      {compact && ticks ? null : (
        <output className="sld-value" aria-hidden="true">
          {value === null ? <small>{emptyHint}</small> : format(value)}
        </output>
      )}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={position}
        aria-label={label}
        aria-valuetext={value === null ? 'Pas encore de réponse' : format(value)}
        onChange={(event) => keep(event.currentTarget)}
        onPointerUp={(event) => keep(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            keep(event.currentTarget);
          }
        }}
      />
      {ticks ? (
        <div className="sld-ticks" aria-hidden="true">
          {Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => {
            const n = min + i * step;
            return (
              <button
                key={n}
                type="button"
                tabIndex={-1}
                data-on={value === n}
                style={{ '--sld-tick': (n - min) / (max - min) } as CSSProperties}
                onClick={() => onChange(n)}
              >
                {n}
              </button>
            );
          })}
        </div>
      ) : null}
      {lowLabel || highLabel ? (
        <p className="scale-ends">
          <span>{lowLabel}</span>
          <span>{highLabel}</span>
        </p>
      ) : null}
    </div>
  );
}

/* ---------- Pas à pas ---------- */

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  unit,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit: string;
  label: string;
}): JSX.Element {
  const fmt = (n: number): string =>
    Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`Moins ${step} ${unit}`}
        onClick={() => onChange(Math.max(min, Math.round((value - step) * 10) / 10))}
      >
        <Stroke size={18} className="ic">
          <path d="M6 12 h12" />
        </Stroke>
      </button>
      <output aria-live="polite">
        {fmt(value)} <span className="small muted">{unit}</span>
      </output>
      <button
        type="button"
        aria-label={`Plus ${step} ${unit}`}
        onClick={() => onChange(Math.min(max, Math.round((value + step) * 10) / 10))}
      >
        <Stroke size={18} className="ic">
          <path d="M6 12 h12 M12 6 v12" />
        </Stroke>
      </button>
    </div>
  );
}

/* ---------- Tiroir : focus piégé, Échap, retour du focus ---------- */

export function Sheet({
  open,
  onClose,
  title,
  kicker,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  kicker?: string | undefined;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}): JSX.Element | null {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  /* Sortie animée : le tiroir reste monté le temps de redescendre (annulée si on le rouvre). */
  const { mounted, state } = usePresence(open, motion.dur.base);
  /* Focus piégé, Échap et retour du focus, branchés sur le tiroir lui-même. */
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement as HTMLElement | null;
    const node = ref.current;
    const first =
      node?.querySelector<HTMLElement>('[data-autofocus]') ??
      node?.querySelector<HTMLElement>('button, [href], input, select, textarea');
    first?.focus({ preventScroll: true });
    const onKey = (e: globalThis.KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !node) return;
      const items = [
        ...node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex="0"]',
        ),
      ];
      if (!items.length) return;
      const head = items[0]!;
      const tail = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === head) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && document.activeElement === tail) {
        e.preventDefault();
        head.focus();
      }
    };
    node?.addEventListener('keydown', onKey);
    return () => {
      node?.removeEventListener('keydown', onKey);
      prev?.focus?.({ preventScroll: true });
    };
  }, [open]);
  if (!mounted) return null;
  const host = typeof document !== 'undefined' ? document.getElementById('mv-sheet-host') : null;
  const ui = (
    <>
      <div className="scrim" data-state={state} onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        data-state={state}
        className={`sheet${wide ? ' wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="sh-head">
          <div>
            {kicker ? <p className="kick">{kicker}</p> : null}
            <h2 className="h2" id={titleId}>
              {title}
            </h2>
          </div>
          <button type="button" className="iconbtn" onClick={onClose} aria-label="Fermer">
            <Stroke size={21} className="ic">
              <path d="M6 6 l12 12 M18 6 L6 18" />
            </Stroke>
          </button>
        </div>
        <div className="sh-body">{children}</div>
        {footer ? <div className="sh-foot">{footer}</div> : null}
      </div>
    </>
  );
  /* Le tiroir s'ouvre dans l'hôte de l'écran (#mv-sheet-host) : jamais coincé dans une carte. */
  return host ? createPortal(ui, host) : ui;
}
